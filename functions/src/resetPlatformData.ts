import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'

const BATCH_LIMIT = 500

const COLLECTIONS_TO_WIPE = [
  'appointmentSessionLocations',
  'appointments',
  'assignments',
  'announcementReads',
  'messagingEligibility',
  'notifications',
  'parentStudentLinks',
  'parentVerificationApplications',
  'platformAnnouncements',
  'presence',
  'ratings',
  'studentSettings',
  'students',
  'tutorProfileReviews',
  'tutorReviewEligibility',
  'tutors',
  'userReports',
  'verificationApplications',
] as const

export interface ResetPlatformDataResult {
  adminUids: string[]
  firestore: Record<string, number>
  authDeleted: number
  authSkippedAdmins: number
  storageDeleted: number
  cloudinaryDeleted: number | null
  cloudinaryError: string | null
}

async function deleteQueryDocs(q: FirebaseFirestore.Query): Promise<number> {
  const snapshot = await q.get()
  if (snapshot.empty) return 0

  let batch = getFirestore().batch()
  let count = 0
  let deleted = 0
  const commits: Promise<FirebaseFirestore.WriteResult[]>[] = []

  for (const docSnap of snapshot.docs) {
    batch.delete(docSnap.ref)
    count += 1
    deleted += 1
    if (count >= BATCH_LIMIT) {
      commits.push(batch.commit())
      batch = getFirestore().batch()
      count = 0
    }
  }

  if (count > 0) {
    commits.push(batch.commit())
  }

  await Promise.all(commits)
  return deleted
}

async function deleteEntireCollection(collectionId: string): Promise<number> {
  const db = getFirestore()
  let total = 0

  while (true) {
    const snapshot = await db.collection(collectionId).limit(BATCH_LIMIT).get()
    if (snapshot.empty) break

    let batch = db.batch()
    snapshot.docs.forEach((docSnap) => batch.delete(docSnap.ref))
    await batch.commit()
    total += snapshot.size

    if (snapshot.size < BATCH_LIMIT) break
  }

  return total
}

async function deleteAllConversations(): Promise<number> {
  const db = getFirestore()
  let total = 0

  while (true) {
    const snapshot = await db.collection('conversations').limit(20).get()
    if (snapshot.empty) break

    for (const conversationDoc of snapshot.docs) {
      const messagesDeleted = await deleteQueryDocs(
        db.collection('conversations').doc(conversationDoc.id).collection('messages'),
      )
      await conversationDoc.ref.delete()
      total += messagesDeleted + 1
    }
  }

  return total
}

async function deleteNonAdminUsers(adminUids: Set<string>): Promise<number> {
  const db = getFirestore()
  const snapshot = await db.collection('users').get()
  let deleted = 0
  let batch = db.batch()
  let batchCount = 0
  const commits: Promise<FirebaseFirestore.WriteResult[]>[] = []

  for (const docSnap of snapshot.docs) {
    if (adminUids.has(docSnap.id)) continue
    batch.delete(docSnap.ref)
    batchCount += 1
    deleted += 1
    if (batchCount >= BATCH_LIMIT) {
      commits.push(batch.commit())
      batch = db.batch()
      batchCount = 0
    }
  }

  if (batchCount > 0) {
    commits.push(batch.commit())
  }

  await Promise.all(commits)
  return deleted
}

async function deleteFirebaseStorageSubmissions(): Promise<number> {
  const bucket = getStorage().bucket()
  const [files] = await bucket.getFiles({ prefix: 'submissions/' })
  if (files.length === 0) return 0

  await Promise.all(files.map((file) => file.delete().catch(() => undefined)))
  return files.length
}

async function deleteCloudinaryPrefix(prefix: string): Promise<number> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim()
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim()
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim()

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are required to wipe Cloudinary files.',
    )
  }

  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')
  const resourceTypes = ['image', 'raw', 'video'] as const
  let totalDeleted = 0

  for (const resourceType of resourceTypes) {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/resources/${resourceType}/upload?prefix=${encodeURIComponent(prefix.replace(/\/$/, ''))}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Basic ${auth}`,
        },
      },
    )

    if (!response.ok) {
      const text = await response.text()
      throw new Error(
        `Cloudinary delete failed for ${resourceType} (${response.status}): ${text.slice(0, 200)}`,
      )
    }

    const payload = (await response.json()) as { deleted?: Record<string, string> }
    totalDeleted += Object.keys(payload.deleted ?? {}).length
  }

  return totalDeleted
}

export async function listAdminUids(): Promise<string[]> {
  const db = getFirestore()
  const snapshot = await db.collection('users').where('role', '==', 'admin').get()
  return snapshot.docs.map((docSnap) => docSnap.id)
}

export async function resetPlatformData(options: {
  wipeCloudinary?: boolean
  cloudinaryPrefix?: string
  wipeFirebaseStorage?: boolean
}): Promise<ResetPlatformDataResult> {
  const adminUids = await listAdminUids()
  const adminUidSet = new Set(adminUids)

  if (adminUids.length === 0) {
    throw new Error('No admin users found in Firestore (users.role == "admin"). Aborting reset.')
  }

  const firestore: Record<string, number> = {}

  firestore.conversations = await deleteAllConversations()

  for (const collectionId of COLLECTIONS_TO_WIPE) {
    firestore[collectionId] = await deleteEntireCollection(collectionId)
  }

  firestore.users = await deleteNonAdminUsers(adminUidSet)

  const auth = getAuth()
  let authDeleted = 0
  let authSkippedAdmins = 0
  let pageToken: string | undefined

  do {
    const list = await auth.listUsers(1000, pageToken)
    for (const user of list.users) {
      if (adminUidSet.has(user.uid)) {
        authSkippedAdmins += 1
        continue
      }
      await auth.deleteUser(user.uid)
      authDeleted += 1
    }
    pageToken = list.pageToken
  } while (pageToken)

  let storageDeleted = 0
  if (options.wipeFirebaseStorage !== false) {
    try {
      storageDeleted = await deleteFirebaseStorageSubmissions()
    } catch {
      storageDeleted = 0
    }
  }

  let cloudinaryDeleted: number | null = null
  let cloudinaryError: string | null = null

  if (options.wipeCloudinary) {
    try {
      cloudinaryDeleted = await deleteCloudinaryPrefix(options.cloudinaryPrefix ?? 'tutorhire/')
    } catch (error) {
      cloudinaryError = error instanceof Error ? error.message : String(error)
    }
  }

  return {
    adminUids,
    firestore,
    authDeleted,
    authSkippedAdmins,
    storageDeleted,
    cloudinaryDeleted,
    cloudinaryError,
  }
}

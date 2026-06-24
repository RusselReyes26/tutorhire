import { doc, getDocs, collection, serverTimestamp, updateDoc } from 'firebase/firestore'
import { MAX_TUTOR_CREDENTIALS } from '@/constants/tutorProfile'
import { db } from './firebase'
import { getTutorProfile, mapTutorProfile } from './tutors'
import { uploadTutorCredentialFile, isUploadConfigured } from './storage'
import type { PendingCredentialReview, TutorCredential } from '@/types/tutorCredential'
import { canSubmitMoreCredentials } from '@/utils/tutorCredentials'
import { isTutorVerified } from '@/utils/verification'

async function persistCredentials(tutorId: string, credentials: TutorCredential[]): Promise<void> {
  const serialized = credentials.map((credential) => ({
    ...credential,
    rejectionReason: credential.rejectionReason ?? null,
    reviewedAt: credential.reviewedAt ?? null,
    reviewedBy: credential.reviewedBy ?? null,
    yearIssued: credential.yearIssued ?? null,
  }))
  await updateDoc(doc(db, 'tutors', tutorId), {
    credentials: serialized,
    updatedAt: serverTimestamp(),
  })
}

export async function submitTutorCredential(
  tutorId: string,
  input: {
    title: string
    issuingBody: string
    yearIssued: number | null
    file: File
  },
): Promise<TutorCredential> {
  const tutor = await getTutorProfile(tutorId)
  if (!tutor) throw new Error('Save your tutor profile before uploading credentials.')
  if (!isTutorVerified(tutor)) {
    throw new Error('Only verified tutors can upload public credentials.')
  }
  if (!canSubmitMoreCredentials(tutor.credentials)) {
    throw new Error(`You can have at most ${MAX_TUTOR_CREDENTIALS} credentials under review or approved.`)
  }
  if (!isUploadConfigured) {
    throw new Error('File upload is not configured. Add Cloudinary keys to your .env file.')
  }

  const uploaded = await uploadTutorCredentialFile(tutorId, input.file)
  const credential: TutorCredential = {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    issuingBody: input.issuingBody.trim(),
    yearIssued: input.yearIssued,
    fileUrl: uploaded.url,
    fileName: uploaded.fileName,
    mimeType: uploaded.mimeType,
    status: 'pending',
    rejectionReason: null,
    submittedAt: new Date().toISOString(),
    reviewedAt: null,
    reviewedBy: null,
  }

  await persistCredentials(tutorId, [...tutor.credentials, credential])
  return credential
}

export async function deleteTutorCredential(tutorId: string, credentialId: string): Promise<void> {
  const tutor = await getTutorProfile(tutorId)
  if (!tutor) throw new Error('Tutor profile not found.')
  const next = tutor.credentials.filter((c) => c.id !== credentialId)
  if (next.length === tutor.credentials.length) {
    throw new Error('Credential not found.')
  }
  await persistCredentials(tutorId, next)
}

export async function listPendingCredentialReviews(): Promise<PendingCredentialReview[]> {
  const snapshot = await getDocs(collection(db, 'tutors'))
  const pending: PendingCredentialReview[] = []

  for (const docSnap of snapshot.docs) {
    const tutor = mapTutorProfile(docSnap.data(), docSnap.id)
    for (const credential of tutor.credentials) {
      if (credential.status === 'pending') {
        pending.push({
          ...credential,
          tutorId: tutor.uid,
          tutorName: tutor.displayName,
          tutorEmail: tutor.email,
        })
      }
    }
  }

  return pending.sort(
    (a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime(),
  )
}

export async function approveTutorCredential(
  tutorId: string,
  credentialId: string,
  adminUid: string,
): Promise<void> {
  const tutor = await getTutorProfile(tutorId)
  if (!tutor) throw new Error('Tutor not found.')

  const credentials = tutor.credentials.map((c) =>
    c.id === credentialId
      ? {
          ...c,
          status: 'approved' as const,
          rejectionReason: null,
          reviewedAt: new Date().toISOString(),
          reviewedBy: adminUid,
        }
      : c,
  )

  if (!credentials.some((c) => c.id === credentialId)) {
    throw new Error('Credential not found.')
  }

  await persistCredentials(tutorId, credentials)
}

export async function rejectTutorCredential(
  tutorId: string,
  credentialId: string,
  adminUid: string,
  reason: string,
): Promise<void> {
  const trimmed = reason.trim()
  if (!trimmed) throw new Error('A rejection reason is required.')

  const tutor = await getTutorProfile(tutorId)
  if (!tutor) throw new Error('Tutor not found.')

  const credentials = tutor.credentials.map((c) =>
    c.id === credentialId
      ? {
          ...c,
          status: 'rejected' as const,
          rejectionReason: trimmed,
          reviewedAt: new Date().toISOString(),
          reviewedBy: adminUid,
        }
      : c,
  )

  if (!credentials.some((c) => c.id === credentialId)) {
    throw new Error('Credential not found.')
  }

  await persistCredentials(tutorId, credentials)
}

export async function countPendingCredentials(): Promise<number> {
  const items = await listPendingCredentialReviews()
  return items.length
}

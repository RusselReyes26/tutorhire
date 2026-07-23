import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore'
import type { AppUser } from '@/types'
import type { ParentStudentLink, ParentStudentLinkStatus } from '@/types/parentStudentLink'
import { isParentVerified } from '@/utils/parentVerification'
import { parentStudentLinkDocId } from '@/utils/parentStudentLink'
import { db } from './firebase'
import { getStudentProfile } from './students'
import { getUserProfile } from './users'

export interface LinkedStudent {
  uid: string
  displayName: string
  email: string
}

async function findStudentByEmail(email: string): Promise<AppUser | null> {
  const normalized = email.trim().toLowerCase()
  const snapshot = await getDocs(
    query(collection(db, 'users'), where('email', '==', normalized)),
  )

  const student = snapshot.docs
    .map((docSnap) => docSnap.data() as AppUser)
    .find((user) => user.role === 'student')

  return student ?? null
}

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapLink(id: string, data: Record<string, unknown>): ParentStudentLink {
  return {
    id,
    parentId: (data.parentId as string) ?? '',
    studentId: (data.studentId as string) ?? '',
    status: (data.status as ParentStudentLinkStatus) ?? 'pending',
    initiatedBy: 'parent',
    parentDisplayName: (data.parentDisplayName as string) ?? '',
    parentEmail: (data.parentEmail as string) ?? '',
    studentDisplayName: (data.studentDisplayName as string) ?? '',
    studentEmail: (data.studentEmail as string) ?? '',
    createdAt: toIsoString(data.createdAt),
    confirmedAt: data.confirmedAt ? toIsoString(data.confirmedAt) : null,
  }
}

function normalizeBirthdate(value: string): string {
  return value.trim()
}

function birthdatesMatch(expected: string, actual: string): boolean {
  return normalizeBirthdate(expected) === normalizeBirthdate(actual)
}

export async function getParentStudentLink(
  parentId: string,
  studentId: string,
): Promise<ParentStudentLink | null> {
  const snap = await getDoc(doc(db, 'parentStudentLinks', parentStudentLinkDocId(parentId, studentId)))
  if (!snap.exists()) return null
  return mapLink(snap.id, snap.data())
}

export async function getConfirmedLinksForParent(parentId: string): Promise<ParentStudentLink[]> {
  const snapshot = await getDocs(
    query(
      collection(db, 'parentStudentLinks'),
      where('parentId', '==', parentId),
      where('status', '==', 'confirmed'),
    ),
  )
  return snapshot.docs.map((docSnap) => mapLink(docSnap.id, docSnap.data()))
}

export async function getPendingLinksForParent(parentId: string): Promise<ParentStudentLink[]> {
  const snapshot = await getDocs(
    query(
      collection(db, 'parentStudentLinks'),
      where('parentId', '==', parentId),
      where('status', '==', 'pending'),
    ),
  )
  return snapshot.docs.map((docSnap) => mapLink(docSnap.id, docSnap.data()))
}

export async function getPendingLinksForStudent(studentId: string): Promise<ParentStudentLink[]> {
  const snapshot = await getDocs(
    query(
      collection(db, 'parentStudentLinks'),
      where('studentId', '==', studentId),
      where('status', '==', 'pending'),
    ),
  )
  return snapshot.docs
    .map((docSnap) => mapLink(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export async function getConfirmedLinksForStudent(studentId: string): Promise<ParentStudentLink[]> {
  const snapshot = await getDocs(
    query(
      collection(db, 'parentStudentLinks'),
      where('studentId', '==', studentId),
      where('status', '==', 'confirmed'),
    ),
  )
  return snapshot.docs.map((docSnap) => mapLink(docSnap.id, docSnap.data()))
}

export async function requestParentStudentLink(
  parentId: string,
  studentEmail: string,
  studentBirthdate: string,
): Promise<ParentStudentLink> {
  const parent = await getUserProfile(parentId)
  if (!parent || parent.role !== 'parent') {
    throw new Error('Only parent accounts can link students.')
  }

  if (!isParentVerified(parent)) {
    const status = parent.parentVerificationStatus ?? 'not_started'
    if (status === 'pending_review') {
      throw new Error(
        'Your parent ID verification is under review. You can link a child once approved.',
      )
    }
    if (status === 'rejected') {
      throw new Error(
        'Your parent verification was declined. Resubmit from Parent Verification before linking a child.',
      )
    }
    throw new Error(
      'Complete parent ID verification before linking a student account.',
    )
  }

  const student = await findStudentByEmail(studentEmail)
  if (!student) {
    throw new Error('No student account found with that email.')
  }

  if (student.uid === parentId) {
    throw new Error('You cannot link your own account as a student.')
  }

  const studentProfile = await getStudentProfile(student.uid)
  if (!studentProfile?.birthdate?.trim()) {
    throw new Error('This student must add their birthdate on their profile before a parent can link.')
  }

  if (!birthdatesMatch(studentBirthdate, studentProfile.birthdate)) {
    throw new Error('The birthdate does not match the student profile on file.')
  }

  const linkId = parentStudentLinkDocId(parentId, student.uid)
  const existing = await getDoc(doc(db, 'parentStudentLinks', linkId))
  if (existing.exists()) {
    const status = existing.data().status as ParentStudentLinkStatus
    if (status === 'confirmed') {
      throw new Error('This student is already linked to your account.')
    }
    if (status === 'pending') {
      throw new Error('A link request is already pending for this student.')
    }
  }

  const linkData = {
    parentId,
    studentId: student.uid,
    status: 'pending' as const,
    initiatedBy: 'parent' as const,
    parentDisplayName: parent.displayName,
    parentEmail: parent.email,
    studentDisplayName: student.displayName,
    studentEmail: student.email,
    createdAt: serverTimestamp(),
    confirmedAt: null,
  }

  await setDoc(doc(db, 'parentStudentLinks', linkId), linkData)

  return mapLink(linkId, {
    ...linkData,
    createdAt: new Date().toISOString(),
  })
}

export async function confirmParentStudentLink(studentId: string, parentId: string): Promise<void> {
  const linkId = parentStudentLinkDocId(parentId, studentId)
  const linkRef = doc(db, 'parentStudentLinks', linkId)
  const linkSnap = await getDoc(linkRef)

  if (!linkSnap.exists()) {
    throw new Error('Link request not found.')
  }

  const link = linkSnap.data()
  if (link.studentId !== studentId) {
    throw new Error('You cannot confirm this link request.')
  }
  if (link.status !== 'pending') {
    throw new Error('This link request is no longer pending.')
  }

  const batch = writeBatch(db)
  batch.update(linkRef, {
    status: 'confirmed',
    confirmedAt: serverTimestamp(),
  })
  batch.update(doc(db, 'users', parentId), {
    linkedStudentIds: arrayUnion(studentId),
  })
  batch.update(doc(db, 'users', studentId), {
    linkedParentIds: arrayUnion(parentId),
  })
  await batch.commit()
}

export async function rejectParentStudentLink(studentId: string, parentId: string): Promise<void> {
  const linkId = parentStudentLinkDocId(parentId, studentId)
  const linkRef = doc(db, 'parentStudentLinks', linkId)
  const linkSnap = await getDoc(linkRef)

  if (!linkSnap.exists()) {
    throw new Error('Link request not found.')
  }

  const link = linkSnap.data()
  if (link.studentId !== studentId) {
    throw new Error('You cannot reject this link request.')
  }
  if (link.status !== 'pending') {
    throw new Error('This link request is no longer pending.')
  }

  await updateDoc(linkRef, { status: 'rejected' })
}

export async function cancelParentStudentLink(parentId: string, studentId: string): Promise<void> {
  const linkId = parentStudentLinkDocId(parentId, studentId)
  const linkRef = doc(db, 'parentStudentLinks', linkId)
  const linkSnap = await getDoc(linkRef)

  if (!linkSnap.exists()) {
    throw new Error('Link request not found.')
  }

  const link = linkSnap.data()
  if (link.parentId !== parentId) {
    throw new Error('You cannot cancel this link request.')
  }
  if (link.status !== 'pending') {
    throw new Error('Only pending link requests can be cancelled.')
  }

  await updateDoc(linkRef, { status: 'rejected' })
}

export async function unlinkParentStudent(parentId: string, studentId: string): Promise<void> {
  const linkId = parentStudentLinkDocId(parentId, studentId)
  const linkRef = doc(db, 'parentStudentLinks', linkId)
  const linkSnap = await getDoc(linkRef)

  const batch = writeBatch(db)
  if (linkSnap.exists()) {
    batch.delete(linkRef)
  }
  batch.update(doc(db, 'users', parentId), {
    linkedStudentIds: arrayRemove(studentId),
  })
  batch.update(doc(db, 'users', studentId), {
    linkedParentIds: arrayRemove(parentId),
  })
  await batch.commit()
}

export async function isConfirmedParentOfStudent(
  parentId: string,
  studentId: string,
): Promise<boolean> {
  const link = await getParentStudentLink(parentId, studentId)
  return link?.status === 'confirmed'
}

export async function hasConfirmedParentLink(studentId: string): Promise<boolean> {
  const links = await getConfirmedLinksForStudent(studentId)
  return links.length > 0
}

export async function linkedStudentsFromConfirmedLinks(parentId: string): Promise<LinkedStudent[]> {
  const links = await getConfirmedLinksForParent(parentId)
  const students: LinkedStudent[] = []

  for (const link of links) {
    const profile = await getUserProfile(link.studentId)
    if (profile && profile.role === 'student') {
      students.push({
        uid: profile.uid,
        displayName: profile.displayName,
        email: profile.email,
      })
    }
  }

  return students.sort((a, b) => a.displayName.localeCompare(b.displayName))
}

import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from './firebase'
import { getUserProfile } from './users'
import type { AppUser } from '@/types'

export interface LinkedStudent {
  uid: string
  displayName: string
  email: string
}

export interface LinkedParent {
  uid: string
  displayName: string
  email: string
}

export async function getLinkedStudentIds(parentId: string): Promise<string[]> {
  const parent = await getUserProfile(parentId)
  return parent?.linkedStudentIds ?? []
}

export async function getLinkedStudents(parentId: string): Promise<LinkedStudent[]> {
  const ids = await getLinkedStudentIds(parentId)
  const students: LinkedStudent[] = []

  for (const uid of ids) {
    const profile = await getUserProfile(uid)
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

export async function findStudentByEmail(email: string): Promise<AppUser | null> {
  const normalized = email.trim().toLowerCase()
  const snapshot = await getDocs(
    query(collection(db, 'users'), where('email', '==', normalized)),
  )

  const student = snapshot.docs
    .map((docSnap) => docSnap.data() as AppUser)
    .find((user) => user.role === 'student')

  return student ?? null
}

export async function linkStudentByEmail(parentId: string, email: string): Promise<LinkedStudent> {
  const parent = await getUserProfile(parentId)
  if (!parent || parent.role !== 'parent') {
    throw new Error('Only parent accounts can link students.')
  }

  const student = await findStudentByEmail(email)
  if (!student) {
    throw new Error('No student account found with that email.')
  }

  if (student.uid === parentId) {
    throw new Error('You cannot link your own account as a student.')
  }

  const existing = parent.linkedStudentIds ?? []
  if (existing.includes(student.uid)) {
    throw new Error('This student is already linked to your account.')
  }

  await updateDoc(doc(db, 'users', parentId), {
    linkedStudentIds: arrayUnion(student.uid),
  })
  await updateDoc(doc(db, 'users', student.uid), {
    linkedParentIds: arrayUnion(parentId),
  })

  return {
    uid: student.uid,
    displayName: student.displayName,
    email: student.email,
  }
}

export async function unlinkStudent(parentId: string, studentId: string): Promise<void> {
  await updateDoc(doc(db, 'users', parentId), {
    linkedStudentIds: arrayRemove(studentId),
  })
  await updateDoc(doc(db, 'users', studentId), {
    linkedParentIds: arrayRemove(parentId),
  })
}

export async function getLinkedParentIds(studentId: string): Promise<string[]> {
  const student = await getUserProfile(studentId)
  return student?.linkedParentIds ?? []
}

export async function getLinkedParents(studentId: string): Promise<LinkedParent[]> {
  const ids = await getLinkedParentIds(studentId)
  const parents: LinkedParent[] = []

  for (const uid of ids) {
    const profile = await getUserProfile(uid)
    if (profile && profile.role === 'parent') {
      parents.push({
        uid: profile.uid,
        displayName: profile.displayName,
        email: profile.email,
      })
    }
  }

  return parents.sort((a, b) => a.displayName.localeCompare(b.displayName))
}

export async function hasLinkedParent(studentId: string): Promise<boolean> {
  const ids = await getLinkedParentIds(studentId)
  return ids.length > 0
}

export async function isStudentLinked(parentId: string, studentId: string): Promise<boolean> {
  const parentDoc = await getDoc(doc(db, 'users', parentId))
  if (!parentDoc.exists()) return false
  const ids = (parentDoc.data().linkedStudentIds as string[] | undefined) ?? []
  return ids.includes(studentId)
}

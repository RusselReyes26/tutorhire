import {
  collection,
  getDocs,
  query,
  where,
} from 'firebase/firestore'
import type { AppUser } from '@/types'
import { db } from './firebase'
import { getUserProfile } from './users'
import {
  hasConfirmedParentLink,
  isConfirmedParentOfStudent,
  linkedStudentsFromConfirmedLinks,
  requestParentStudentLink,
  unlinkParentStudent,
  getPendingLinksForParent,
  getConfirmedLinksForStudent,
} from './parentStudentLinks'
import type { ParentStudentRelationship } from '@/constants/parentStudentRelationship'
import type { ParentStudentLink } from '@/types/parentStudentLink'

export interface LinkedStudent {
  uid: string
  displayName: string
  email: string
  relationship: ParentStudentRelationship | null
}

export interface LinkedParent {
  uid: string
  displayName: string
  email: string
  relationship: ParentStudentRelationship | null
}

export type { ParentStudentLink }

export async function findStudentByEmail(email: string): Promise<AppUser | null> {
  const normalized = email.trim().toLowerCase()
  const snapshot = await getDocs(
    query(collection(db, 'users'), where('email', '==', normalized)),
  )

  for (const docSnap of snapshot.docs) {
    const user = { ...docSnap.data(), uid: docSnap.id } as AppUser
    if (user.role === 'student') return user
  }

  return null
}

export async function getLinkedStudentIds(parentId: string): Promise<string[]> {
  const students = await getLinkedStudents(parentId)
  return students.map((student) => student.uid)
}

export async function getLinkedStudents(parentId: string): Promise<LinkedStudent[]> {
  return linkedStudentsFromConfirmedLinks(parentId)
}

export { requestParentStudentLink, getPendingLinksForParent }

export async function linkStudentByEmail(
  parentId: string,
  email: string,
  studentBirthdate: string,
  relationship: ParentStudentRelationship,
): Promise<ParentStudentLink> {
  return requestParentStudentLink(parentId, email, studentBirthdate, relationship)
}

export async function unlinkStudent(parentId: string, studentId: string): Promise<void> {
  await unlinkParentStudent(parentId, studentId)
}

export async function getLinkedParentIds(studentId: string): Promise<string[]> {
  const student = await getUserProfile(studentId)
  return student?.linkedParentIds ?? []
}

export async function getLinkedParents(studentId: string): Promise<LinkedParent[]> {
  const links = await getConfirmedLinksForStudent(studentId)
  const parents: LinkedParent[] = []

  for (const link of links) {
    const profile = await getUserProfile(link.parentId)
    if (profile && profile.role === 'parent') {
      parents.push({
        uid: profile.uid,
        displayName: profile.displayName || link.parentDisplayName,
        email: profile.email || link.parentEmail,
        relationship: link.relationship,
      })
    } else {
      parents.push({
        uid: link.parentId,
        displayName: link.parentDisplayName,
        email: link.parentEmail,
        relationship: link.relationship,
      })
    }
  }

  return parents.sort((a, b) => a.displayName.localeCompare(b.displayName))
}

export async function hasLinkedParent(studentId: string): Promise<boolean> {
  return hasConfirmedParentLink(studentId)
}

export async function isStudentLinked(parentId: string, studentId: string): Promise<boolean> {
  return isConfirmedParentOfStudent(parentId, studentId)
}

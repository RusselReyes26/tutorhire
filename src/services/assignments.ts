import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import { getTutorAppointments } from './appointments'
import { getStudentProfileForTutor } from './studentPrivacy'
import { getUserProfile } from './users'
import type { Assignment, AssignmentStatus, CreateAssignmentInput } from '@/types/assignment'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

export function mapAssignment(id: string, data: Record<string, unknown>): Assignment {
  return {
    id,
    tutorId: (data.tutorId as string) ?? '',
    tutorName: (data.tutorName as string) ?? '',
    studentId: (data.studentId as string) ?? '',
    studentName: (data.studentName as string) ?? '',
    title: (data.title as string) ?? '',
    description: (data.description as string) ?? '',
    subject: (data.subject as string) ?? '',
    dueDate: toIsoString(data.dueDate),
    status: (data.status as AssignmentStatus) ?? 'assigned',
    submissionFileUrl: (data.submissionFileUrl as string | null) ?? null,
    submissionFileName: (data.submissionFileName as string | null) ?? null,
    submissionNotes: (data.submissionNotes as string | null) ?? null,
    submittedAt: data.submittedAt ? toIsoString(data.submittedAt) : null,
    grade: (data.grade as string | null) ?? null,
    feedback: (data.feedback as string | null) ?? null,
    points: typeof data.points === 'number' ? data.points : 100,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  }
}

export interface StudentOption {
  uid: string
  displayName: string
  grade?: string
  school?: string
}

export async function getTutorStudents(tutorId: string): Promise<StudentOption[]> {
  const appointments = await getTutorAppointments(tutorId)
  const studentIds = [
    ...new Set(
      appointments
        .filter((a) => a.status === 'confirmed' || a.status === 'completed')
        .map((a) => a.studentId),
    ),
  ]

  const students: StudentOption[] = []
  for (const uid of studentIds) {
    const profile = await getUserProfile(uid)
    if (!profile) continue

    const extended = await getStudentProfileForTutor(tutorId, uid).catch(() => null)
    students.push({
      uid: profile.uid,
      displayName: profile.displayName,
      grade: extended?.grade,
      school: extended?.school,
    })
  }

  return students.sort((a, b) => a.displayName.localeCompare(b.displayName))
}

export async function createAssignment(input: CreateAssignmentInput): Promise<string> {
  const docRef = await addDoc(collection(db, 'assignments'), {
    ...input,
    points: input.points ?? 100,
    dueDate: input.dueDate,
    status: 'assigned',
    submissionFileUrl: null,
    submissionFileName: null,
    submissionNotes: null,
    submittedAt: null,
    grade: null,
    feedback: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return docRef.id
}

export async function createAssignmentsForStudents(
  input: Omit<CreateAssignmentInput, 'studentId' | 'studentName'>,
  students: Pick<StudentOption, 'uid' | 'displayName'>[],
): Promise<string[]> {
  const ids: string[] = []
  for (const student of students) {
    const id = await createAssignment({
      ...input,
      studentId: student.uid,
      studentName: student.displayName,
    })
    ids.push(id)
  }
  return ids
}

export async function getAssignment(id: string): Promise<Assignment | null> {
  const snapshot = await getDoc(doc(db, 'assignments', id))
  if (!snapshot.exists()) return null
  return mapAssignment(snapshot.id, snapshot.data())
}

export async function getTutorAssignments(tutorId: string): Promise<Assignment[]> {
  const snapshot = await getDocs(
    query(collection(db, 'assignments'), where('tutorId', '==', tutorId)),
  )
  return snapshot.docs
    .map((docSnap) => mapAssignment(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export async function getStudentAssignments(studentId: string): Promise<Assignment[]> {
  const snapshot = await getDocs(
    query(collection(db, 'assignments'), where('studentId', '==', studentId)),
  )
  return snapshot.docs
    .map((docSnap) => mapAssignment(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
}

export async function getAssignmentsForStudents(studentIds: string[]): Promise<Assignment[]> {
  if (studentIds.length === 0) return []

  const uniqueIds = [...new Set(studentIds)].slice(0, 30)
  const snapshot = await getDocs(
    query(collection(db, 'assignments'), where('studentId', 'in', uniqueIds)),
  )
  return snapshot.docs
    .map((docSnap) => mapAssignment(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
}

export async function submitAssignment(
  assignmentId: string,
  fileUrl: string,
  fileName: string,
  notes?: string,
): Promise<void> {
  await updateDoc(doc(db, 'assignments', assignmentId), {
    submissionFileUrl: fileUrl,
    submissionFileName: fileName,
    submissionNotes: notes?.trim() || null,
    submittedAt: serverTimestamp(),
    status: 'submitted',
    updatedAt: serverTimestamp(),
  })
}

export async function gradeAssignment(
  assignmentId: string,
  grade: string,
  feedback: string,
): Promise<void> {
  await updateDoc(doc(db, 'assignments', assignmentId), {
    grade,
    feedback,
    status: 'graded',
    gradedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

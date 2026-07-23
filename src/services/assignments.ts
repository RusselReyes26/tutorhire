import {
  addDoc,
  collection,
  deleteDoc,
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
import type {
  Assignment,
  AssignmentStatus,
  CreateAssignmentInput,
  GradeAssignmentInput,
} from '@/types/assignment'
import { parseGradeDisplay } from '@/utils/assignmentDisplay'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function resolveScoreFields(data: Record<string, unknown>): {
  score: number | null
  maxScore: number | null
  grade: string | null
} {
  const points = typeof data.points === 'number' ? data.points : 100
  const rawGrade = (data.grade as string | null) ?? null
  let score = typeof data.score === 'number' ? data.score : null
  let maxScore = typeof data.maxScore === 'number' ? data.maxScore : null

  if (score === null || maxScore === null) {
    const parsed = parseGradeDisplay(rawGrade)
    if (score === null && parsed.score !== null) score = parsed.score
    if (maxScore === null && parsed.max !== null) maxScore = parsed.max
  }

  if (score !== null && maxScore === null) maxScore = points

  const grade =
    score !== null && maxScore !== null
      ? `${score}/${maxScore}`
      : rawGrade

  return { score, maxScore, grade }
}

export function mapAssignment(id: string, data: Record<string, unknown>): Assignment {
  const { score, maxScore, grade } = resolveScoreFields(data)
  const status = (data.status as AssignmentStatus) ?? 'assigned'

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
    status,
    materialFileUrl: (data.materialFileUrl as string | null) ?? null,
    materialFileName: (data.materialFileName as string | null) ?? null,
    submissionFileUrl: (data.submissionFileUrl as string | null) ?? null,
    submissionFileName: (data.submissionFileName as string | null) ?? null,
    submissionNotes: (data.submissionNotes as string | null) ?? null,
    submittedAt: data.submittedAt ? toIsoString(data.submittedAt) : null,
    score,
    maxScore,
    grade,
    feedback: (data.feedback as string | null) ?? null,
    points: typeof data.points === 'number' ? data.points : 100,
    gradedAt: data.gradedAt ? toIsoString(data.gradedAt) : null,
    returnedAt: data.returnedAt ? toIsoString(data.returnedAt) : null,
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
    tutorId: input.tutorId,
    tutorName: input.tutorName,
    studentId: input.studentId,
    studentName: input.studentName,
    title: input.title,
    description: input.description,
    subject: input.subject,
    dueDate: input.dueDate,
    points: input.points ?? 100,
    materialFileUrl: input.materialFileUrl ?? null,
    materialFileName: input.materialFileName ?? null,
    status: 'assigned',
    submissionFileUrl: null,
    submissionFileName: null,
    submissionNotes: null,
    submittedAt: null,
    score: null,
    maxScore: null,
    grade: null,
    feedback: null,
    gradedAt: null,
    returnedAt: null,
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

/** Admin-only: list every assignment on the platform. */
export async function listAllAssignmentsForAdmin(): Promise<Assignment[]> {
  const snapshot = await getDocs(collection(db, 'assignments'))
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
  fileUrl: string | null,
  fileName: string | null,
  notes?: string,
): Promise<void> {
  const trimmedNotes = notes?.trim() || null
  if (!fileUrl && !trimmedNotes) {
    throw new Error('Add notes or attach a file to submit.')
  }

  await updateDoc(doc(db, 'assignments', assignmentId), {
    submissionFileUrl: fileUrl,
    submissionFileName: fileName,
    submissionNotes: trimmedNotes,
    submittedAt: serverTimestamp(),
    status: 'submitted',
    updatedAt: serverTimestamp(),
  })
}

export async function gradeAssignment(
  assignmentId: string,
  input: GradeAssignmentInput,
): Promise<void> {
  const score = Number(input.score)
  const maxScore = Number(input.maxScore)

  if (!Number.isFinite(score) || score < 0) {
    throw new Error('Score must be a number of 0 or greater.')
  }
  if (!Number.isFinite(maxScore) || maxScore <= 0) {
    throw new Error('Max score must be a positive number.')
  }
  if (score > maxScore) {
    throw new Error('Score cannot be higher than the max points.')
  }

  await updateDoc(doc(db, 'assignments', assignmentId), {
    score,
    maxScore,
    grade: `${score}/${maxScore}`,
    feedback: input.feedback?.trim() || null,
    status: 'graded',
    gradedAt: serverTimestamp(),
    returnedAt: null,
    updatedAt: serverTimestamp(),
  })
}

export async function returnAssignment(
  assignmentId: string,
  feedback?: string,
): Promise<void> {
  await updateDoc(doc(db, 'assignments', assignmentId), {
    status: 'returned',
    score: null,
    maxScore: null,
    grade: null,
    feedback: feedback?.trim() || null,
    gradedAt: null,
    returnedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

/** Admin (or owning tutor): permanently remove an assignment. */
export async function deleteAssignment(assignmentId: string): Promise<void> {
  await deleteDoc(doc(db, 'assignments', assignmentId))
}

export type AssignmentStatus = 'assigned' | 'submitted' | 'graded' | 'returned'

export interface Assignment {
  id: string
  tutorId: string
  tutorName: string
  studentId: string
  studentName: string
  title: string
  description: string
  subject: string
  dueDate: string
  status: AssignmentStatus
  materialFileUrl: string | null
  materialFileName: string | null
  submissionFileUrl: string | null
  submissionFileName: string | null
  submissionNotes: string | null
  submittedAt: string | null
  /** Numeric score awarded by the tutor (preferred). */
  score: number | null
  /** Usually equals `points`; used with `score` for percent. */
  maxScore: number | null
  /** Display string, typically `${score}/${maxScore}` for legacy UIs. */
  grade: string | null
  feedback: string | null
  points: number
  gradedAt: string | null
  returnedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateAssignmentInput {
  tutorId: string
  tutorName: string
  studentId: string
  studentName: string
  title: string
  description: string
  subject: string
  dueDate: string
  points?: number
  materialFileUrl?: string | null
  materialFileName?: string | null
}

export interface GradeAssignmentInput {
  score: number
  maxScore: number
  feedback?: string
}

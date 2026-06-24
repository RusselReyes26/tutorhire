export type AssignmentStatus = 'assigned' | 'submitted' | 'graded'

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
  submissionFileUrl: string | null
  submissionFileName: string | null
  submissionNotes: string | null
  submittedAt: string | null
  grade: string | null
  feedback: string | null
  points: number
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
}

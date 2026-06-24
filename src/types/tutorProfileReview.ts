export interface TutorProfileReview {
  id: string
  tutorId: string
  tutorName: string
  studentId: string
  studentName: string
  studentGrade: string
  showStudentIdentity?: boolean
  rating: number
  comment: string
  createdAt: string
  updatedAt: string
}

export interface SubmitTutorProfileReviewInput {
  tutorId: string
  tutorName: string
  studentId: string
  studentName: string
  studentGrade: string
  rating: number
  comment?: string
}

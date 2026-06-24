export interface TutorRating {
  id: string
  appointmentId: string
  tutorId: string
  tutorName: string
  raterId: string
  raterName: string
  raterRole: 'student' | 'parent'
  rating: number
  comment: string
  createdAt: string
}

export interface SubmitRatingInput {
  appointmentId: string
  tutorId: string
  tutorName: string
  raterId: string
  raterName: string
  raterRole: 'student' | 'parent'
  rating: number
  comment?: string
}

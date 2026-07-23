export type ParentStudentLinkStatus = 'pending' | 'confirmed' | 'rejected'

export interface ParentStudentLink {
  id: string
  parentId: string
  studentId: string
  status: ParentStudentLinkStatus
  initiatedBy: 'parent'
  parentDisplayName: string
  parentEmail: string
  studentDisplayName: string
  studentEmail: string
  createdAt: string
  confirmedAt: string | null
}

import type { ParentStudentRelationship } from '@/constants/parentStudentRelationship'

export type ParentStudentLinkStatus = 'pending' | 'confirmed' | 'rejected'

export interface ParentStudentLink {
  id: string
  parentId: string
  studentId: string
  status: ParentStudentLinkStatus
  initiatedBy: 'parent'
  /** How the parent relates to the student (set when the request is sent). */
  relationship: ParentStudentRelationship | null
  parentDisplayName: string
  parentEmail: string
  studentDisplayName: string
  studentEmail: string
  createdAt: string
  confirmedAt: string | null
}

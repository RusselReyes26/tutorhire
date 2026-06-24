export type UserRole = 'student' | 'parent' | 'tutor' | 'admin'

export interface AppUser {
  uid: string
  email: string
  displayName: string
  role: UserRole
  createdAt: string
  /** UIDs of student accounts linked to this parent. */
  linkedStudentIds?: string[]
  /** UIDs of parent accounts linked to this student. */
  linkedParentIds?: string[]
}

export interface StudentNotificationPreferences {
  emailBooking: boolean
  emailMessage: boolean
  emailAssignment: boolean
  emailMarketing: boolean
  pushBooking: boolean
  pushMessage: boolean
  pushAssignment: boolean
  pushMarketing: boolean
  pushReminder: boolean
}

export interface StudentProfile {
  uid: string
  email: string
  firstName: string
  lastName: string
  phone: string
  address: string
  grade: string
  school: string
  gender: string
  birthdate: string
  /** Calendar year from birthdate; used by security rules for minor checks. */
  birthYear?: number | null
  bio: string
  avatarUrl: string | null
  location: string
  notificationPreferences: StudentNotificationPreferences
  /** True when birthdate is missing or the student is under 18. */
  requiresParentGuardian?: boolean
  createdAt: string
  updatedAt: string
}

export interface UpdateStudentProfileInput {
  firstName?: string
  lastName?: string
  phone?: string
  address?: string
  grade?: string
  school?: string
  gender?: string
  birthdate?: string
  bio?: string
  avatarUrl?: string | null
  location?: string
  notificationPreferences?: Partial<StudentNotificationPreferences>
}

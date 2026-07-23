import type { UserRole } from '@/types'

export const PAGE_TITLES: Record<string, string> = {
  '/student': 'Student Dashboard',
  '/student/appointments': 'My Appointments',
  '/student/assignments': 'Assignments',
  '/student/progress': 'My Progress',
  '/student/sessions': 'Sessions',
  '/student/profile': 'My Profile',
  '/student/settings': 'Settings',
  '/student/help': 'Help Center',
  '/parent': 'Parent Dashboard',
  '/parent/children': 'My Children',
  '/parent/appointments': 'My Appointments',
  '/parent/assignments': "Children's Assignments",
  '/parent/settings': 'Settings',
  '/parent/help': 'Help Center',
  '/tutor': 'Tutor Dashboard',
  '/tutor/profile': 'My Profile',
  '/tutor/verification': 'Get Verified',
  '/tutor/verification/terms': 'Verification Terms',
  '/tutor/appointments': 'My Appointments',
  '/tutor/assignments': 'Assignments',
  '/tutor/settings': 'Settings',
  '/tutor/help': 'Help Center',
  '/tutor/students': 'My Students',
  '/tutor/earnings': 'Earnings',
  '/tutor/sessions': 'Session History',
  '/admin': 'Admin Dashboard',
  '/tutors': 'Find Tutors',
  '/messages': 'Messages',
}

export function getPageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname]
  if (/\/assignments\/[^/]+$/.test(pathname)) return 'Assignment'
  if (/\/tutor\/students\/[^/]+$/.test(pathname)) return 'Student Profile'
  if (pathname.startsWith('/tutors/')) return 'Tutor Profile'
  if (pathname.startsWith('/messages/')) return 'Messages'
  if (pathname.startsWith('/session/')) return 'Video Session'
  return 'TutorHire'
}

export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  parent: 'Parent',
  tutor: 'Tutor',
  admin: 'Admin',
}

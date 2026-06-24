import type { ComponentType } from 'react'
import {
  IconBook,
  IconCalendar,
  IconChat,
  IconHome,
  IconSearch,
  IconShield,
  IconUser,
  IconUsers,
} from '@/components/ui/Icons'
import type { UserRole } from '@/types'

export interface NavLinkItem {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
}

export const NAV_LINKS: Record<UserRole, NavLinkItem[]> = {
  student: [
    { to: '/student', label: 'Dashboard', icon: IconHome },
    { to: '/tutors', label: 'Find Tutors', icon: IconSearch },
    { to: '/student/appointments', label: 'Appointments', icon: IconCalendar },
    { to: '/student/assignments', label: 'Assignments', icon: IconBook },
    { to: '/messages', label: 'Messages', icon: IconChat },
  ],
  parent: [
    { to: '/parent', label: 'Dashboard', icon: IconHome },
    { to: '/parent/children', label: 'My Children', icon: IconUsers },
    { to: '/tutors', label: 'Find Tutors', icon: IconSearch },
    { to: '/parent/appointments', label: 'Appointments', icon: IconCalendar },
    { to: '/parent/assignments', label: 'Assignments', icon: IconBook },
    { to: '/messages', label: 'Messages', icon: IconChat },
  ],
  tutor: [
    { to: '/tutor', label: 'Dashboard', icon: IconHome },
    { to: '/tutor/profile', label: 'My Profile', icon: IconUser },
    { to: '/tutor/verification', label: 'Get Verified', icon: IconShield },
    { to: '/tutor/appointments', label: 'Appointments', icon: IconCalendar },
    { to: '/tutor/assignments', label: 'Assignments', icon: IconBook },
    { to: '/messages', label: 'Messages', icon: IconChat },
  ],
  admin: [{ to: '/admin', label: 'Dashboard', icon: IconHome }],
}

export function isNavLinkActive(pathname: string, linkTo: string, role?: UserRole): boolean {
  if (pathname === linkTo) return true
  const dashboardPath = role ? `/${role}` : null
  if (linkTo === dashboardPath) return false
  if (linkTo === '/tutor/verification' && pathname.startsWith('/tutor/verification')) return true
  if (linkTo === '/student/help' || linkTo === '/tutor/help' || linkTo === '/parent/help') return false
  return pathname.startsWith(linkTo)
}

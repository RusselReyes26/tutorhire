import type { UserRole } from '@/types'

export function settingsPathForRole(role: UserRole): string {
  if (role === 'tutor') return '/tutor/settings'
  if (role === 'parent') return '/parent/settings'
  if (role === 'admin') return '/admin'
  return '/student/settings'
}

import type { AppUser, UserRole } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import {
  type AdminUserAccountStatus,
  getAdminUserAccountStatus,
} from '@/utils/adminUserAccountStatus'

export type AdminUserRoleFilter = 'all' | Exclude<UserRole, 'admin'>
export type AdminUserStatusFilter = 'all' | AdminUserAccountStatus
export type AdminUserTutorVerifiedFilter = 'all' | 'verified' | 'unverified'
export type AdminUserSort =
  | 'name_asc'
  | 'name_desc'
  | 'joined_newest'
  | 'joined_oldest'
  | 'login_newest'
  | 'login_oldest'

export const ADMIN_USER_ROLE_FILTERS: { value: AdminUserRoleFilter; label: string }[] = [
  { value: 'all', label: 'All roles' },
  { value: 'student', label: 'Students' },
  { value: 'parent', label: 'Parents' },
  { value: 'tutor', label: 'Tutors' },
]

export const ADMIN_USER_STATUS_FILTERS: { value: AdminUserStatusFilter; label: string }[] = [
  { value: 'all', label: 'All status' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'banned', label: 'Banned' },
]

export const ADMIN_USER_TUTOR_VERIFIED_FILTERS: {
  value: AdminUserTutorVerifiedFilter
  label: string
}[] = [
  { value: 'all', label: 'All tutors' },
  { value: 'verified', label: 'Verified' },
  { value: 'unverified', label: 'Not verified' },
]

export const ADMIN_USER_SORT_OPTIONS: { value: AdminUserSort; label: string }[] = [
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'name_desc', label: 'Name Z–A' },
  { value: 'joined_newest', label: 'Newest' },
  { value: 'joined_oldest', label: 'Oldest' },
  { value: 'login_newest', label: 'Recently active' },
  { value: 'login_oldest', label: 'Least active' },
]

export function parseAdminUserRoleFilter(value: string | null): AdminUserRoleFilter {
  if (value === 'student' || value === 'parent' || value === 'tutor') return value
  return 'all'
}

export function excludeAdminAccounts(users: AppUser[]): AppUser[] {
  return users.filter((user) => user.role !== 'admin')
}

export function parseAdminUserStatusFilter(value: string | null): AdminUserStatusFilter {
  if (value === 'active' || value === 'inactive' || value === 'suspended' || value === 'banned') return value
  return 'all'
}

export function parseAdminUserTutorVerifiedFilter(
  value: string | null,
): AdminUserTutorVerifiedFilter {
  if (value === 'verified' || value === 'unverified') return value
  return 'all'
}

export function parseAdminUserSort(value: string | null): AdminUserSort {
  const valid: AdminUserSort[] = [
    'name_asc',
    'name_desc',
    'joined_newest',
    'joined_oldest',
    'login_newest',
    'login_oldest',
  ]
  return valid.includes(value as AdminUserSort) ? (value as AdminUserSort) : 'name_asc'
}

function lastActivityMs(user: AppUser): number {
  const iso = user.lastLoginAt ?? user.createdAt
  const ms = new Date(iso).getTime()
  return Number.isNaN(ms) ? 0 : ms
}

function joinedMs(user: AppUser): number {
  const ms = new Date(user.createdAt).getTime()
  return Number.isNaN(ms) ? 0 : ms
}

export function sortAdminUsers(users: AppUser[], sort: AdminUserSort): AppUser[] {
  const sorted = [...users]
  sorted.sort((a, b) => {
    switch (sort) {
      case 'name_desc':
        return b.displayName.localeCompare(a.displayName) || a.email.localeCompare(b.email)
      case 'joined_newest':
        return joinedMs(b) - joinedMs(a)
      case 'joined_oldest':
        return joinedMs(a) - joinedMs(b)
      case 'login_newest':
        return lastActivityMs(b) - lastActivityMs(a)
      case 'login_oldest':
        return lastActivityMs(a) - lastActivityMs(b)
      case 'name_asc':
      default:
        return a.displayName.localeCompare(b.displayName) || a.email.localeCompare(b.email)
    }
  })
  return sorted
}

export function filterAdminUsers(
  users: AppUser[],
  input: {
    search?: string
    role?: AdminUserRoleFilter
    status?: AdminUserStatusFilter
    tutorVerified?: AdminUserTutorVerifiedFilter
    tutorById?: Map<string, TutorProfile>
  },
): AppUser[] {
  const search = input.search?.trim().toLowerCase() ?? ''
  const role = input.role ?? 'all'
  const status = input.status ?? 'all'
  const tutorVerified = input.tutorVerified ?? 'all'

  return excludeAdminAccounts(users).filter((user) => {
    if (search) {
      const haystack = `${user.displayName} ${user.email}`.toLowerCase()
      if (!haystack.includes(search)) return false
    }
    if (role !== 'all' && user.role !== role) return false
    if (status !== 'all') {
      const accountStatus = getAdminUserAccountStatus(user, input.tutorById?.get(user.uid))
      if (accountStatus !== status) return false
    }
    if (tutorVerified !== 'all') {
      if (user.role !== 'tutor') return false
      const tutor = input.tutorById?.get(user.uid)
      if (!tutor) return false
      if (tutorVerified === 'verified' && !tutor.verified) return false
      if (tutorVerified === 'unverified' && tutor.verified) return false
    }
    return true
  })
}

export function countAdminUsersByRole(users: AppUser[]): Record<AdminUserRoleFilter, number> {
  const platformUsers = excludeAdminAccounts(users)
  return {
    all: platformUsers.length,
    student: platformUsers.filter((u) => u.role === 'student').length,
    parent: platformUsers.filter((u) => u.role === 'parent').length,
    tutor: platformUsers.filter((u) => u.role === 'tutor').length,
  }
}

export function countAdminUsersByStatus(
  users: AppUser[],
  tutorById: Map<string, TutorProfile>,
): Record<AdminUserStatusFilter, number> {
  const counts: Record<AdminUserStatusFilter, number> = {
    all: excludeAdminAccounts(users).length,
    active: 0,
    inactive: 0,
    suspended: 0,
    banned: 0,
  }

  for (const user of excludeAdminAccounts(users)) {
    const status = getAdminUserAccountStatus(user, tutorById.get(user.uid))
    counts[status] += 1
  }

  return counts
}

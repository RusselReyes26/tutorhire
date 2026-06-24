import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import { getInitials } from '@/utils/studentUi'

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #f43f5e, #fb923c)',
  'linear-gradient(135deg, #06b6d4, #3b82f6)',
  'linear-gradient(135deg, #8b5cf6, #a78bfa)',
  'linear-gradient(135deg, #10b981, #06b6d4)',
  'linear-gradient(135deg, #f59e0b, #f43f5e)',
]

const AVATAR_SOFT: Record<string, { bg: string; color: string }> = {
  student: { bg: 'rgba(139,92,246,0.15)', color: '#8b5cf6' },
  parent: { bg: 'rgba(245,158,11,0.12)', color: '#d97706' },
  tutor: { bg: 'rgba(245,158,11,0.15)', color: '#f59e0b' },
  admin: { bg: 'rgba(244,63,94,0.12)', color: '#f43f5e' },
}

export function adminAvatarGradient(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length]
}

export function adminAvatarStyle(user: Pick<AppUser, 'displayName' | 'role' | 'uid'>) {
  const initials = getInitials(user.displayName)
  if (user.role === 'tutor' || user.role === 'admin') {
    return {
      initials,
      style: {
        background: adminAvatarGradient(user.uid),
        color: '#fff',
      },
    }
  }
  const soft = AVATAR_SOFT[user.role] ?? AVATAR_SOFT.student
  return {
    initials,
    style: {
      background: soft.bg,
      color: soft.color,
    },
  }
}

export function tutorAvatarStyle(tutor: Pick<TutorProfile, 'displayName' | 'uid'>) {
  return {
    initials: getInitials(tutor.displayName),
    style: {
      background: adminAvatarGradient(tutor.uid),
      color: '#fff',
    },
  }
}

export function formatAdminDate(iso: string | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatAdminTimeAgo(iso: string | undefined): string {
  if (!iso) return 'Recently'
  const ageMs = Date.now() - new Date(iso).getTime()
  if (ageMs < 0) return 'Just now'

  const minutes = Math.floor(ageMs / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`

  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

export function usersJoinedThisWeek(users: AppUser[]): number {
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  return users.filter((u) => u.createdAt && new Date(u.createdAt).getTime() >= weekAgo).length
}

export function roleIcon(role: AppUser['role']): string {
  if (role === 'tutor') return 'ph:graduation-cap'
  if (role === 'parent') return 'ph:person-arms-spread'
  if (role === 'admin') return 'ph:shield-star'
  return 'ph:student'
}

export function userStatusLabel(user: AppUser, tutor?: TutorProfile): { label: string; tone: 'verified' | 'active' | 'pending' } {
  if (user.role === 'tutor') {
    if (tutor?.verified) return { label: 'Verified', tone: 'verified' }
    if (tutor?.verificationStatus === 'pending_review') return { label: 'Pending', tone: 'pending' }
    return { label: 'Unverified', tone: 'pending' }
  }
  return { label: 'Active', tone: 'active' }
}

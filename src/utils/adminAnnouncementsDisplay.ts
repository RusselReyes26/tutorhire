import type { AnnouncementAudience, PlatformAnnouncement } from '@/types/platformAnnouncement'

export const ANNOUNCEMENT_BODY_MAX_LENGTH = 500
export const ANNOUNCEMENT_TITLE_MAX_LENGTH = 120

export interface AnnouncementAudienceStyle {
  label: string
  icon: string
  className: string
}

const AUDIENCE_STYLES: Record<AnnouncementAudience, AnnouncementAudienceStyle> = {
  all: { label: 'Everyone', icon: 'ph:users-three', className: 'admin-ann-audience-everyone' },
  student: { label: 'Students', icon: 'ph:graduation-cap', className: 'admin-ann-audience-students' },
  tutor: { label: 'Tutors', icon: 'ph:chalkboard-teacher', className: 'admin-ann-audience-tutors' },
  parent: { label: 'Parents', icon: 'ph:users', className: 'admin-ann-audience-parents' },
}

export function getAnnouncementAudienceStyle(audience: AnnouncementAudience): AnnouncementAudienceStyle {
  return AUDIENCE_STYLES[audience]
}

export function formatAnnouncementPostedAt(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function startOfLocalDay(date: Date): number {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function isAnnouncementPostedToday(createdAt: string, now = new Date()): boolean {
  const posted = new Date(createdAt)
  if (Number.isNaN(posted.getTime())) return false
  return startOfLocalDay(posted) === startOfLocalDay(now)
}

export function isAnnouncementPostedThisWeek(createdAt: string, now = new Date()): boolean {
  const posted = new Date(createdAt)
  if (Number.isNaN(posted.getTime())) return false
  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000
  return posted.getTime() >= weekAgo && posted.getTime() <= now.getTime()
}

export function buildAnnouncementStats(announcements: PlatformAnnouncement[]) {
  const now = new Date()
  return {
    total: announcements.length,
    today: announcements.filter((item) => isAnnouncementPostedToday(item.createdAt, now)).length,
    thisWeek: announcements.filter((item) => isAnnouncementPostedThisWeek(item.createdAt, now)).length,
  }
}

export function getCharCountClass(length: number, max: number): string {
  const ratio = length / max
  if (ratio >= 0.9) return 'admin-ann-char-count danger'
  if (ratio >= 0.7) return 'admin-ann-char-count warn'
  return 'admin-ann-char-count'
}

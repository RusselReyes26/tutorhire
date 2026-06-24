export const ANNOUNCEMENT_MAX_AGE_MS = 24 * 60 * 60 * 1000

export function isWithinAnnouncementWindow(createdAt: string): boolean {
  const ageMs = Date.now() - new Date(createdAt).getTime()
  return ageMs >= 0 && ageMs < ANNOUNCEMENT_MAX_AGE_MS
}

export function formatAnnouncementTimeAgo(createdAt: string): string {
  const ageMs = Date.now() - new Date(createdAt).getTime()
  if (ageMs < 0) return 'just now'

  const seconds = Math.floor(ageMs / 1000)
  if (seconds < 60) return seconds <= 1 ? 'just now' : `${seconds} sec ago`

  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`

  const hours = Math.floor(minutes / 60)
  return `${hours} hr ago`
}

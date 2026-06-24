export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

const AVATAR_STYLES = [
  { background: 'rgba(244,63,94,0.12)', color: '#f43f5e' },
  { background: 'rgba(16,185,129,0.12)', color: '#10b981' },
  { background: 'rgba(139,92,246,0.12)', color: '#8b5cf6' },
  { background: 'rgba(245,158,11,0.12)', color: '#f59e0b' },
  { background: 'rgba(6,182,212,0.12)', color: '#06b6d4' },
]

export function getAvatarStyle(seed: string): { background: string; color: string } {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_STYLES[Math.abs(hash) % AVATAR_STYLES.length]
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function formatSessionWhen(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const timeStr = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

  if (isSameDay(d, now)) return `Today, ${timeStr}`
  if (isSameDay(d, tomorrow)) return `Tomorrow, ${timeStr}`
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatMessageTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export function formatHeaderDate(): string {
  return new Date()
    .toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    .toUpperCase()
}

export function formatDueTag(dueDate: string): { label: string; bg: string; color: string } {
  const due = new Date(dueDate)
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  due.setHours(0, 0, 0, 0)
  const diffDays = Math.round((due.getTime() - now.getTime()) / 86_400_000)

  if (diffDays <= 0) return { label: diffDays < 0 ? 'Overdue' : 'Due Today', bg: 'rgba(244,63,94,0.1)', color: '#f43f5e' }
  if (diffDays === 1) return { label: 'Due Tomorrow', bg: 'rgba(245,158,11,0.1)', color: '#f59e0b' }
  if (diffDays <= 7) return { label: `Due in ${diffDays} days`, bg: 'rgba(245,158,11,0.1)', color: '#f59e0b' }
  return { label: `Due in ${diffDays} days`, bg: 'rgba(16,185,129,0.1)', color: '#10b981' }
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hrs = minutes / 60
  return hrs % 1 === 0 ? `${hrs} hr` : `${hrs.toFixed(1)} hrs`
}

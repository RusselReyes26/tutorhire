export function formatParticipantRole(role: string): string {
  if (role === 'tutor') return 'Tutor'
  if (role === 'parent') return 'Parent'
  if (role === 'student') return 'Student'
  if (!role) return 'User'
  return role.charAt(0).toUpperCase() + role.slice(1)
}

export function formatConvoPreviewTime(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  if (diff < 60_000) return 'Just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function formatMessageBubbleTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function formatMessageDateDivider(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const today = now.toDateString()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)

  if (d.toDateString() === today) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

export function messageDateKey(iso: string): string {
  return new Date(iso).toDateString()
}

export function isMessageReadByOther(message: { senderId: string; readBy: string[] }, senderId: string): boolean {
  return message.readBy.some((uid) => uid !== senderId)
}

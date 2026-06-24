const SESSION_MILESTONE = 50

export function formatCompletedSessionsLabel(count: number): string | null {
  if (count <= 0) return null
  if (count >= SESSION_MILESTONE) return `${SESSION_MILESTONE}+ sessions completed`
  return `${count} session${count === 1 ? '' : 's'} completed`
}

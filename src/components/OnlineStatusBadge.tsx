import { ONLINE_STATUS_LABEL, type OnlineStatus } from '@/utils/onlineStatus'

interface OnlineStatusBadgeProps {
  status: OnlineStatus
  showLabel?: boolean
  size?: 'sm' | 'md'
}

const DOT_COLORS: Record<OnlineStatus, string> = {
  online: 'bg-green-500',
  away: 'bg-amber-400',
  offline: 'bg-slate-300',
}

export function OnlineStatusBadge({
  status,
  showLabel = true,
  size = 'sm',
}: OnlineStatusBadgeProps) {
  const dotSize = size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5'
  const textSize = size === 'sm' ? 'text-xs' : 'text-sm'

  return (
    <span className={`inline-flex items-center gap-1.5 ${textSize} text-slate-500`}>
      <span
        className={`rounded-full ${dotSize} ${DOT_COLORS[status]}`}
        aria-hidden="true"
      />
      {showLabel && <span>{ONLINE_STATUS_LABEL[status]}</span>}
    </span>
  )
}

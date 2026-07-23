import { Icon } from '@iconify/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { SessionDisplayStatus } from '@/utils/sessionDisplay'

const STATUS_CONFIG: Record<
  SessionDisplayStatus,
  { className: string; icon: string; label: string; dot?: string }
> = {
  live: { className: 'sess-status-live', icon: 'ph:broadcast-fill', label: 'Live Now' },
  upcoming: {
    className: 'sess-status-upcoming',
    icon: 'ph:calendar',
    label: 'Upcoming',
    dot: '#06b6d4',
  },
  completed: {
    className: 'sess-status-completed',
    icon: 'ph:check-circle-fill',
    label: 'Completed',
    dot: '#8b5cf6',
  },
  cancelled: {
    className: 'sess-status-cancelled',
    icon: 'ph:x-circle',
    label: 'Cancelled',
    dot: '#f43f5e',
  },
  declined: {
    className: 'sess-status-declined',
    icon: 'ph:x-circle-fill',
    label: 'Declined',
    dot: '#f97316',
  },
  missed: {
    className: 'sess-status-missed',
    icon: 'ph:warning-fill',
    label: 'Missed',
    dot: '#71717a',
  },
}

export function SessionStatusBadge({ status }: { status: SessionDisplayStatus }) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span className={`sess-status-badge ${cfg.className}`}>
      {status === 'live' ? (
        <span className="sess-live-dot" />
      ) : (
        <span className="sess-status-dot" style={{ background: cfg.dot }} />
      )}
      <Icon icon={cfg.icon} width={11} />
      {cfg.label}
    </span>
  )
}

export function SessionModeTag({ mode }: { mode: 'Online' | 'Face-to-Face' }) {
  if (mode === 'Online') {
    return (
      <span className="sess-mode-online">
        <Icon icon="ph:video-camera" width={10} />
        Online
      </span>
    )
  }
  return (
    <span className="sess-mode-f2f">
      <Icon icon="ph:map-pin" width={10} />
      Face-to-Face
    </span>
  )
}

export function SessionJoinLink({
  sessionId,
  className = 'sess-action-btn join',
  children,
}: {
  sessionId: string
  className?: string
  children: ReactNode
}) {
  return (
    <Link
      to={`/session/${sessionId}?from=${encodeURIComponent('/student/sessions')}`}
      className={className}
    >
      {children}
    </Link>
  )
}

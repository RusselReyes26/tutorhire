import { Icon } from '@iconify/react'
import { useState, type CSSProperties, type MouseEvent } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'
import { requestSessionWithStudent } from '@/services/sessionRequests'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

interface RequestSessionButtonProps {
  studentId: string
  studentName: string
  className?: string
  style?: CSSProperties
  stopPropagation?: boolean
  /** Compact label for card actions */
  compact?: boolean
}

export function RequestSessionButton({
  studentId,
  studentName,
  className = 'btn-primary',
  style,
  stopPropagation = false,
  compact = false,
}: RequestSessionButtonProps) {
  const { profile } = useAuth()
  const showToast = useDashboardShellToast()
  const [busy, setBusy] = useState(false)

  async function handleClick(event: MouseEvent) {
    if (stopPropagation) event.stopPropagation()
    if (!profile || profile.role !== 'tutor' || busy) return

    setBusy(true)
    try {
      await requestSessionWithStudent({
        tutorId: profile.uid,
        tutorName: profile.displayName?.trim() || 'Your tutor',
        studentId,
        studentName: studentName.trim() || 'there',
      })
      showToast(
        `Session request sent to ${studentName.trim() || 'the student'}.`,
        'ph:paper-plane-tilt-fill',
      )
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      className={className}
      style={style}
      disabled={busy}
      onClick={(event) => void handleClick(event)}
      aria-busy={busy}
    >
      <Icon icon={busy ? 'ph:circle-notch' : 'ph:calendar-plus'} width={compact ? 12 : 13} />
      {busy ? 'Sending…' : compact ? 'Request session' : 'Request a session'}
    </button>
  )
}

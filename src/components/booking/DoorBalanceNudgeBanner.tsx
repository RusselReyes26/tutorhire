import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import type { Appointment } from '@/types/appointment'
import { formatAppointmentDate } from '@/utils/scheduling'

const DISMISS_KEY_PREFIX = 'tutorhire_balance_nudge_dismiss_'

function dismissKey(appointmentId: string): string {
  return `${DISMISS_KEY_PREFIX}${appointmentId}`
}

interface DoorBalanceNudgeBannerProps {
  appointment: Appointment
  appointmentsPath?: string
  onMarkReceived?: (appointmentId: string) => void
}

export function DoorBalanceNudgeBanner({
  appointment,
  appointmentsPath = '/tutor/appointments',
  onMarkReceived,
}: DoorBalanceNudgeBannerProps) {
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(dismissKey(appointment.id)) === '1')
    } catch {
      setDismissed(false)
    }
  }, [appointment.id])

  if (dismissed) return null

  function dismiss() {
    try {
      sessionStorage.setItem(dismissKey(appointment.id), '1')
    } catch {
      /* ignore */
    }
    setDismissed(true)
  }

  const when = formatAppointmentDate(appointment.scheduledAt)

  return (
    <div className="tutor-appt-confirm-banner tutor-appt-confirm-banner--warning" role="status">
      <div className="tutor-appt-confirm-icon">
        <Icon icon="ph:hand-coins" width={18} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 13 }}>
          Did you collect ₱{appointment.balanceDue.toLocaleString('en-PH')}?
        </div>
        <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>
          {appointment.subject} with {appointment.studentName} ({when}) ended. Mark the door
          balance if you received cash.
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {onMarkReceived ? (
          <button
            type="button"
            className="tutor-appt-btn-confirm"
            style={{ fontSize: 11, padding: '6px 12px' }}
            onClick={() => onMarkReceived(appointment.id)}
          >
            Balance received
          </button>
        ) : (
          <Link
            to={appointmentsPath}
            className="tutor-appt-btn-confirm"
            style={{ fontSize: 11, padding: '6px 12px', textDecoration: 'none' }}
          >
            Open appointments
          </Link>
        )}
        <button type="button" className="btn-ghost" style={{ fontSize: 11 }} onClick={dismiss}>
          Dismiss
        </button>
      </div>
    </div>
  )
}

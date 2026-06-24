import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { formatTutoringMode } from '@/constants/tutors'
import type { Appointment } from '@/types/appointment'
import { formatAppointmentDate } from '@/utils/scheduling'
import { isSessionEnded } from '@/utils/appointmentDisplay'
import {
  isSessionJoinWindow,
  supportsVideoSession,
} from '@/utils/sessionVideo'

interface TutorAppointmentDetailsModalProps {
  appointment: Appointment | null
  appointmentsPath: string
  open: boolean
  actionsEnabled?: boolean
  onClose: () => void
  onComplete?: (id: string) => void
}

export function TutorAppointmentDetailsModal({
  appointment,
  appointmentsPath,
  open,
  actionsEnabled = true,
  onClose,
  onComplete,
}: TutorAppointmentDetailsModalProps) {
  if (!appointment) return null

  const sessionEnded = isSessionEnded(appointment.scheduledAt, appointment.durationMinutes)
  const canJoin =
    supportsVideoSession(appointment) &&
    isSessionJoinWindow(appointment.scheduledAt, appointment.durationMinutes)
  const showMarkComplete =
    appointment.status === 'confirmed' && sessionEnded && actionsEnabled

  return (
    <div
      className={`tutor-appt-modal-backdrop${open ? ' open' : ''}`}
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="tutor-appt-modal-box" role="dialog" aria-modal="true" aria-label="Appointment details">
        <div className="tutor-appt-modal-head">
          <div>
            <div className="tutor-appt-modal-title">{appointment.subject}</div>
            <div className="tutor-appt-modal-subtitle">with {appointment.studentName}</div>
          </div>
          <button type="button" className="tutor-appt-modal-close" onClick={onClose} aria-label="Close">
            <Icon icon="ph:x" width={18} />
          </button>
        </div>

        <div className="tutor-appt-modal-meta">
          <span>
            <Icon icon="ph:calendar" width={12} />
            {formatAppointmentDate(appointment.scheduledAt)}
          </span>
          <span>
            <Icon icon="ph:timer" width={12} />
            {appointment.durationMinutes} min
          </span>
          <span>
            <Icon icon="ph:graduation-cap" width={12} />
            {formatTutoringMode(appointment.mode)}
          </span>
        </div>

        {appointment.notes && (
          <>
            <div className="tutor-appt-modal-section">Session notes</div>
            <p className="tutor-appt-modal-notes">{appointment.notes}</p>
          </>
        )}

        <div className="tutor-appt-modal-actions">
          {canJoin && (
            <Link
              to={`/session/${appointment.id}?from=${encodeURIComponent(appointmentsPath)}`}
              className="tutor-appt-btn-join"
              onClick={onClose}
            >
              <Icon icon="ph:video-camera-fill" width={14} />
              Join Session
            </Link>
          )}
          {showMarkComplete && (
            <button
              type="button"
              className="tutor-appt-btn-confirm"
              onClick={() => {
                onComplete?.(appointment.id)
                onClose()
              }}
            >
              <Icon icon="ph:check-circle" width={14} />
              Mark Completed
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

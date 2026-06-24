import { Icon } from '@iconify/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AppointmentStatusBadge } from '@/components/appointments/AppointmentStatusBadge'
import { AppointmentPaymentPanel } from '@/components/booking/AppointmentPaymentPanel'
import { ElevatedRateTutorSection } from '@/components/appointments/ElevatedRateTutorSection'
import { formatTutoringMode } from '@/constants/tutors'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import type { UserRole } from '@/types'
import {
  formatApptDateBlock,
  formatApptTime,
  getSessionLocationLabel,
} from '@/utils/appointmentDisplay'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import {
  isSessionJoinWindow,
  supportsVideoSession,
} from '@/utils/sessionVideo'

interface ElevatedAppointmentCardProps {
  appointment: Appointment
  role: UserRole
  appointmentsPath: string
  rescheduleSlots?: { value: string; label: string }[]
  tutor?: TutorProfile | null
  payerId?: string
  onPaymentUpdated?: () => void
  raterId?: string
  raterName?: string
  onCancel?: (id: string) => void
  onReschedule?: (id: string, scheduledAt: string) => void
  onReport?: () => void
}

export function ElevatedAppointmentCard({
  appointment,
  role,
  appointmentsPath,
  rescheduleSlots = [],
  tutor = null,
  payerId,
  onPaymentUpdated,
  raterId,
  raterName,
  onCancel,
  onReschedule,
  onReport,
}: ElevatedAppointmentCardProps) {
  const [cancelOpen, setCancelOpen] = useState(false)
  const [rescheduleOpen, setRescheduleOpen] = useState(false)
  const [newSlot, setNewSlot] = useState(rescheduleSlots[0]?.value ?? '')

  const dateBlock = formatApptDateBlock(appointment.scheduledAt)
  const isCancelled =
    appointment.status === 'cancelled' || appointment.status === 'declined'
  const isCompleted = appointment.status === 'completed'
  const isUpcoming = appointment.status === 'pending' || appointment.status === 'confirmed'
  const tutorParty =
    role === 'parent'
      ? `${appointment.tutorName} (for ${appointment.studentName})`
      : appointment.tutorName
  const avatarStyle = getAvatarStyle(appointment.tutorName)
  const canJoin =
    supportsVideoSession(appointment) &&
    isSessionJoinWindow(appointment.scheduledAt, appointment.durationMinutes)
  const showLearnerActions =
    (role === 'student' || role === 'parent') && isUpcoming && !isCancelled
  const locationLabel = getSessionLocationLabel(appointment)

  function handleConfirmReschedule() {
    if (!newSlot) return
    onReschedule?.(appointment.id, newSlot)
    setRescheduleOpen(false)
  }

  function handleConfirmCancel() {
    onCancel?.(appointment.id)
    setCancelOpen(false)
  }

  return (
    <>
      <article className={`appt-card${isCancelled ? ' is-cancelled' : ''}`}>
        <div className="appt-card-main">
          <div className="appt-date-block">
            <div className="appt-date-month">{dateBlock.month}</div>
            <div className="appt-date-day">{dateBlock.day}</div>
          </div>

          <div className="appt-card-body">
            <div className="appt-card-title-row">
              <span className="appt-card-subject">{appointment.subject}</span>
              <AppointmentStatusBadge status={appointment.status} />
            </div>

            <div className="appt-card-tutor-row">
              <div
                className="appt-tutor-avatar"
                style={{ background: avatarStyle.background, color: avatarStyle.color }}
              >
                {getInitials(appointment.tutorName)}
              </div>
              <span className="appt-card-tutor-text">
                with <span className="appt-card-tutor-name">{tutorParty}</span>
              </span>
            </div>

            <div className="appt-card-meta">
              <span className="appt-meta-item">
                <Icon icon="ph:clock" width={12} />
                {formatApptTime(appointment.scheduledAt)} · {appointment.durationMinutes} min
              </span>
              <span className="appt-meta-item">
                {appointment.mode === 'online' ? (
                  <Icon icon="ph:video-camera" width={12} style={{ color: '#06b6d4' }} />
                ) : appointment.mode === 'home' ? (
                  <Icon icon="ph:map-pin" width={12} style={{ color: '#f59e0b' }} />
                ) : (
                  <Icon icon="ph:arrows-left-right" width={12} style={{ color: '#8b5cf6' }} />
                )}
                {formatTutoringMode(appointment.mode)}
              </span>
              {locationLabel && (
                <span className="appt-meta-item">
                  <Icon icon="ph:map-pin" width={12} />
                  {locationLabel}
                </span>
              )}
            </div>

            {appointment.notes && (
              <div className="appt-notes">
                <Icon icon="ph:note" width={12} style={{ flexShrink: 0, marginTop: 1 }} />
                {appointment.notes}
              </div>
            )}

            {appointment.cancellationReason === 'payment_timeout' && (
              <div className="appt-payment-banner expired">
                Cancelled automatically — payment was not received within 24 hours.
              </div>
            )}

            {payerId && onPaymentUpdated && (
              <AppointmentPaymentPanel
                appointment={appointment}
                tutor={tutor}
                payerId={payerId}
                onUpdated={onPaymentUpdated}
                variant="elevated"
              />
            )}
          </div>

          <div className="appt-card-actions">
            {showLearnerActions && (
              <>
                {canJoin && (
                  <Link
                    to={`/session/${appointment.id}?from=${encodeURIComponent(appointmentsPath)}`}
                    className="appt-action-btn join"
                  >
                    <Icon icon="ph:video-camera-fill" width={14} />
                    Join
                  </Link>
                )}
                {rescheduleSlots.length > 0 && (
                  <button
                    type="button"
                    className="appt-action-btn"
                    onClick={() => {
                      setNewSlot(rescheduleSlots[0]?.value ?? '')
                      setRescheduleOpen(true)
                    }}
                  >
                    <Icon icon="ph:calendar-pencil" width={14} />
                    Reschedule
                  </button>
                )}
                <button
                  type="button"
                  className="appt-action-btn danger"
                  onClick={() => setCancelOpen(true)}
                >
                  <Icon icon="ph:x" width={14} />
                  Cancel
                </button>
                {onReport && (
                  <button type="button" className="appt-action-btn" onClick={onReport}>
                    <Icon icon="ph:flag" width={14} />
                    Report
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {isCompleted &&
          (role === 'student' || role === 'parent') &&
          raterId &&
          raterName && (
            <ElevatedRateTutorSection
              appointment={appointment}
              raterId={raterId}
              raterName={raterName}
              raterRole={role}
            />
          )}

        {isCancelled && (
          <div className="appt-card-footer">
            <div className="appt-cancelled-banner">
              <Icon icon="ph:info" width={14} />
              <span>
                {appointment.status === 'declined'
                  ? 'This session was declined by the tutor.'
                  : 'This session was cancelled.'}
              </span>
            </div>
          </div>
        )}
      </article>

      {cancelOpen && (
        <div
          className="appt-modal-backdrop"
          role="presentation"
          onClick={() => setCancelOpen(false)}
        >
          <div
            className="appt-modal-box"
            role="dialog"
            aria-labelledby={`cancel-title-${appointment.id}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: 'rgba(244,63,94,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon icon="ph:warning-fill" width={20} style={{ color: '#f43f5e' }} />
              </div>
              <div className="appt-modal-title" id={`cancel-title-${appointment.id}`}>
                Cancel Appointment
              </div>
            </div>
            <p className="appt-modal-desc">
              Are you sure you want to cancel{' '}
              <strong style={{ color: 'var(--text-secondary)' }}>
                {appointment.subject} with {appointment.tutorName}
              </strong>
              ? This action cannot be undone and your tutor will be notified.
            </p>
            <div className="appt-modal-actions">
              <button
                type="button"
                className="appt-modal-ghost-btn"
                onClick={() => setCancelOpen(false)}
              >
                Keep Appointment
              </button>
              <button
                type="button"
                className="appt-action-btn danger"
                style={{ fontWeight: 600 }}
                onClick={handleConfirmCancel}
              >
                <Icon icon="ph:x-circle" width={14} />
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {rescheduleOpen && (
        <div
          className="appt-modal-backdrop"
          role="presentation"
          onClick={() => setRescheduleOpen(false)}
        >
          <div
            className="appt-modal-box"
            role="dialog"
            aria-labelledby={`reschedule-title-${appointment.id}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: 'rgba(6,182,212,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon icon="ph:calendar-pencil" width={20} style={{ color: '#06b6d4' }} />
              </div>
              <div className="appt-modal-title" id={`reschedule-title-${appointment.id}`}>
                Reschedule Session
              </div>
            </div>
            <p className="appt-modal-desc">
              Pick a new time for{' '}
              <strong style={{ color: 'var(--text-secondary)' }}>
                {appointment.subject} with {appointment.tutorName}
              </strong>
              . Your tutor will need to confirm.
            </p>
            <label className="appt-modal-field-label" htmlFor={`slot-${appointment.id}`}>
              Available times
            </label>
            <select
              id={`slot-${appointment.id}`}
              className="appt-modal-select"
              value={newSlot}
              onChange={(e) => setNewSlot(e.target.value)}
            >
              {rescheduleSlots.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>
            <div className="appt-modal-actions">
              <button
                type="button"
                className="appt-modal-ghost-btn"
                onClick={() => setRescheduleOpen(false)}
              >
                Never Mind
              </button>
              <button type="button" className="appt-book-btn" onClick={handleConfirmReschedule}>
                <Icon icon="ph:calendar-check" width={14} />
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

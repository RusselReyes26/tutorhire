import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { formatTutoringMode } from '@/constants/tutors'
import type { Appointment } from '@/types/appointment'
import type { TutorRating } from '@/types/rating'
import {
  formatTutorApptTimeBlock,
  isSessionEnded,
} from '@/utils/appointmentDisplay'
import {
  canRevealHomeAddress,
  canTutorConfirmPayment,
  paymentStatusLabel,
  requiredPaymentLabel,
} from '@/utils/bookingPayment'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import {
  isSessionJoinWindow,
  isSessionStartingSoon,
  supportsVideoSession,
} from '@/utils/sessionVideo'

interface ElevatedTutorAppointmentCardProps {
  appointment: Appointment
  appointmentsPath: string
  rating?: TutorRating | null
  highlightToday?: boolean
  actionsEnabled?: boolean
  onConfirm?: (id: string) => void
  onDecline?: (id: string) => void
  onComplete?: (id: string) => void
  onDetails?: (appointment: Appointment) => void
  onMarkBalanceReceived?: (id: string) => void
  onReport?: () => void
}

function statusClass(status: Appointment['status']): string {
  if (status === 'pending') return 'tutor-appt-status--pending'
  if (status === 'confirmed') return 'tutor-appt-status--confirmed'
  if (status === 'completed') return 'tutor-appt-status--completed'
  return 'tutor-appt-status--cancelled'
}

function statusLabel(status: Appointment['status']): string {
  if (status === 'declined') return 'Declined'
  return status.charAt(0).toUpperCase() + status.slice(1)
}

function statusIcon(status: Appointment['status']): string {
  if (status === 'pending') return 'ph:clock'
  if (status === 'confirmed') return 'ph:check-circle-fill'
  if (status === 'completed') return 'ph:check'
  return 'ph:x-circle-fill'
}

function renderStars(rating: number) {
  const stars = []
  for (let i = 1; i <= 5; i++) {
    const filled = rating >= i
    const half = !filled && rating >= i - 0.5
    stars.push(
      <Icon
        key={i}
        icon={filled ? 'ph:star-fill' : half ? 'ph:star-half-fill' : 'ph:star'}
        className={filled || half ? 'tutor-appt-star filled' : 'tutor-appt-star'}
      />,
    )
  }
  return stars
}

export function ElevatedTutorAppointmentCard({
  appointment,
  appointmentsPath,
  rating,
  highlightToday = false,
  actionsEnabled = true,
  onConfirm,
  onDecline,
  onComplete,
  onDetails,
  onMarkBalanceReceived,
  onReport,
}: ElevatedTutorAppointmentCardProps) {
  const timeBlock = formatTutorApptTimeBlock(appointment.scheduledAt)
  const avatarStyle = getAvatarStyle(appointment.studentName)
  const isPending = appointment.status === 'pending'
  const isConfirmed = appointment.status === 'confirmed'
  const isCompleted = appointment.status === 'completed'
  const isCancelled =
    appointment.status === 'cancelled' || appointment.status === 'declined'
  const canJoin =
    supportsVideoSession(appointment) &&
    isSessionJoinWindow(appointment.scheduledAt, appointment.durationMinutes)
  const sessionEnded = isSessionEnded(appointment.scheduledAt, appointment.durationMinutes)
  const showMarkComplete = isConfirmed && sessionEnded && actionsEnabled
  const showJoin = isConfirmed && canJoin
  const showSoonBanner =
    highlightToday &&
    isConfirmed &&
    supportsVideoSession(appointment) &&
    !canJoin &&
    isSessionStartingSoon(appointment.scheduledAt)
  const awaitingPayment = isPending && appointment.paymentStatus === 'unpaid'
  const canConfirm = isPending && canTutorConfirmPayment(appointment)
  const showHomeAddress = canRevealHomeAddress(appointment) && appointment.sessionHomeAddress
  const showBalanceAction =
    isConfirmed &&
    appointment.mode === 'home' &&
    appointment.paymentStatus === 'balance_due' &&
    appointment.balanceDue > 0 &&
    actionsEnabled

  return (
    <article
      className={`tutor-appt-card${highlightToday ? ' today-highlight' : ''}${
        isCompleted || isCancelled ? ' completed' : ''
      }`}
      style={isCancelled ? { opacity: 0.5 } : undefined}
    >
      <div className="tutor-appt-inner">
        <div className={`tutor-appt-time-block${highlightToday ? ' is-today' : ''}`}>
          <div className="tutor-appt-time">{timeBlock.time}</div>
          <div className="tutor-appt-ampm">{timeBlock.ampm}</div>
          <div className="tutor-appt-duration">
            <Icon icon="ph:timer" width={11} />
            {appointment.durationMinutes} min
          </div>
        </div>

        <div className="tutor-appt-info">
          <div className="tutor-appt-student-row">
            <div
              className="tutor-appt-avatar"
              style={{
                background: avatarStyle.background,
                color: avatarStyle.color,
                opacity: isCompleted || isCancelled ? 0.7 : 1,
              }}
            >
              {getInitials(appointment.studentName)}
            </div>
            <div>
              <div
                className="tutor-appt-student-name"
                style={
                  isCompleted || isCancelled ? { color: 'var(--text-tertiary)' } : undefined
                }
              >
                {appointment.studentName}
              </div>
            </div>
            <span className={`tutor-appt-status ${statusClass(appointment.status)}`}>
              <Icon icon={statusIcon(appointment.status)} width={9} />
              {statusLabel(appointment.status)}
            </span>
          </div>

          <div className="tutor-appt-tags">
            <span className="tutor-appt-subject" style={{ opacity: isCompleted ? 0.7 : 1 }}>
              <Icon icon="ph:calculator" width={11} style={{ color: '#06b6d4' }} />
              {appointment.subject}
            </span>
            <span
              className={`tutor-appt-mode${appointment.mode === 'online' ? ' online' : appointment.mode === 'home' ? ' home' : ''}`}
              style={{ opacity: isCompleted ? 0.7 : 1 }}
            >
              <Icon
                icon={
                  appointment.mode === 'online'
                    ? 'ph:video-camera'
                    : appointment.mode === 'home'
                      ? 'ph:map-pin'
                      : 'ph:arrows-left-right'
                }
                width={11}
              />
              {formatTutoringMode(appointment.mode)}
            </span>
          </div>

          {appointment.notes && (
            <div className="tutor-appt-notes">
              <Icon icon="ph:note-pencil" width={11} />
              {appointment.notes}
            </div>
          )}

          {awaitingPayment && (
            <div className="tutor-appt-payment-wait">
              <Icon icon="ph:hourglass-medium" width={12} />
              Waiting for student payment — {requiredPaymentLabel(appointment)}
            </div>
          )}

          {isPending && appointment.paymentStatus !== 'unpaid' && (
            <div className="tutor-appt-payment-proof">
              <span>
                <Icon icon="ph:receipt" width={12} />
                {paymentStatusLabel(appointment.paymentStatus)}
                {appointment.paymentReference ? ` · Ref ${appointment.paymentReference}` : ''}
              </span>
              {appointment.paymentProofUrl && (
                <a
                  href={appointment.paymentProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tutor-appt-proof-link"
                >
                  View screenshot
                </a>
              )}
            </div>
          )}

          {showHomeAddress && (
            <div className="tutor-appt-home-address">
              <Icon icon="ph:map-pin-fill" width={12} />
              <span>
                <strong>Home address:</strong> {appointment.sessionHomeAddress}
              </span>
            </div>
          )}

          {showBalanceAction && (
            <div className="tutor-appt-balance-due">
              Balance due at door: ₱{appointment.balanceDue}
            </div>
          )}
        </div>

        <div
          className="tutor-appt-actions"
          style={isCancelled ? { opacity: 0.4, pointerEvents: 'none' } : undefined}
        >
          {isPending && actionsEnabled && (
            <>
              <button
                type="button"
                className="tutor-appt-btn-confirm"
                disabled={!canConfirm}
                title={
                  canConfirm
                    ? 'Confirm booking'
                    : 'Student must upload payment proof before you can confirm'
                }
                onClick={() => onConfirm?.(appointment.id)}
              >
                <Icon icon="ph:check" width={12} />
                Confirm
              </button>
              <button
                type="button"
                className="tutor-appt-btn-decline"
                onClick={() => onDecline?.(appointment.id)}
              >
                <Icon icon="ph:x" width={12} />
                Decline
              </button>
            </>
          )}

          {showBalanceAction && (
            <button
              type="button"
              className="tutor-appt-btn-confirm"
              onClick={() => onMarkBalanceReceived?.(appointment.id)}
            >
              <Icon icon="ph:hand-coins" width={12} />
              Balance received
            </button>
          )}

          {showJoin && (
            <Link
              to={`/session/${appointment.id}?from=${encodeURIComponent(appointmentsPath)}`}
              className="tutor-appt-btn-join pulse-glow"
            >
              <Icon icon="ph:video-camera-fill" width={13} />
              Join Session
            </Link>
          )}

          {showMarkComplete && (
            <button
              type="button"
              className="tutor-appt-btn-confirm"
              onClick={() => onComplete?.(appointment.id)}
            >
              <Icon icon="ph:check-circle" width={12} />
              Mark Completed
            </button>
          )}

          {isConfirmed && !showJoin && !showMarkComplete && (
            <button
              type="button"
              className="btn-ghost"
              style={{ fontSize: 11, padding: '8px 14px' }}
              onClick={() => onDetails?.(appointment)}
            >
              <Icon icon="ph:eye" width={12} />
              Details
            </button>
          )}

          {onReport && !isCompleted && !isCancelled && (
            <button
              type="button"
              className="btn-ghost"
              style={{ fontSize: 11, padding: '8px 14px' }}
              onClick={onReport}
            >
              <Icon icon="ph:flag" width={12} />
              Report
            </button>
          )}

          {(isCompleted || isCancelled) && (
            <span className={`tutor-appt-status ${statusClass(appointment.status)}`}>
              <Icon icon={statusIcon(appointment.status)} width={9} />
              {statusLabel(appointment.status)}
            </span>
          )}
        </div>
      </div>

      {showSoonBanner && (
        <div className="tutor-appt-soon-banner">
          <Icon icon="ph:info" width={13} style={{ color: '#06b6d4' }} />
          <span>
            Session starts soon. You&apos;ll be able to join 15 minutes before the scheduled time.
          </span>
        </div>
      )}

          {isCompleted && (
        <div className="tutor-appt-footer">
          <div className="tutor-appt-rating-row">
            <span className="tutor-appt-rating-label">Student rating:</span>
            {rating ? (
              <>
                <div className="tutor-appt-stars">{renderStars(rating.rating)}</div>
                <span className="tutor-appt-rating-value">{rating.rating.toFixed(1)}</span>
              </>
            ) : (
              <span className="tutor-appt-rating-label" style={{ fontStyle: 'italic' }}>
                Not rated yet
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {onReport && (
              <button
                type="button"
                className="btn-ghost"
                style={{ fontSize: 10, padding: '5px 10px' }}
                onClick={onReport}
              >
                <Icon icon="ph:flag" width={12} />
                Report
              </button>
            )}
            <button
              type="button"
              className="btn-ghost"
              style={{ fontSize: 10, padding: '5px 10px' }}
              onClick={() => onDetails?.(appointment)}
            >
              <Icon icon="ph:eye" width={12} />
              Details
            </button>
          </div>
        </div>
      )}
    </article>
  )
}

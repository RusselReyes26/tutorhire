import { Icon } from '@iconify/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AppointmentStatusBadge } from '@/components/appointments/AppointmentStatusBadge'
import { AppointmentPolicyLinks } from '@/components/appointments/AppointmentPolicyLinks'
import { ProfileNameLink } from '@/components/ProfileNameLink'
import { AppointmentPaymentModal } from '@/components/booking/AppointmentPaymentModal'
import { AppointmentPaymentPanel } from '@/components/booking/AppointmentPaymentPanel'
import { AppointmentRefundPanel } from '@/components/booking/AppointmentRefundPanel'
import { BookingPaySteps } from '@/components/booking/BookingPaySteps'
import { ElevatedRateTutorSection } from '@/components/appointments/ElevatedRateTutorSection'
import { formatTutoringMode } from '@/constants/tutors'
import { SESSION_CANCEL_REASON } from '@/constants/sessionOutcome'
import { STUDENT_CANCELLATION_NOTICE_HOURS } from '@/constants/studentNoShowPolicy'
import { STUDENT_NO_SHOW_POLICY_PATH } from '@/constants/platformPolicies'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import type { UserRole } from '@/types'
import {
  formatApptDateBlock,
  formatApptTime,
  getSessionLocationLabel,
} from '@/utils/appointmentDisplay'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import { supportsVideoSession, viewerCanJoinVideoSession } from '@/utils/sessionVideo'
import { shouldShowRefundPanel } from '@/utils/refundFlow'
import {
  parentChildWorkspacePath,
  tutorPublicProfilePath,
} from '@/utils/profilePaths'
import '@/styles/booking-payment.css'

interface ElevatedAppointmentCardProps {
  appointment: Appointment
  role: UserRole
  appointmentsPath: string
  rescheduleSlots?: { value: string; label: string }[]
  tutor?: TutorProfile | null
  payerId?: string
  onPaymentUpdated?: () => void
  onRefundUpdated?: () => void
  raterId?: string
  raterName?: string
  onCancel?: (id: string) => void
  onReschedule?: (id: string, scheduledAt: string) => void
  onReport?: () => void
  onMessage?: () => void
  messaging?: boolean
}

export function ElevatedAppointmentCard({
  appointment,
  role,
  appointmentsPath,
  rescheduleSlots = [],
  tutor = null,
  payerId,
  onPaymentUpdated,
  onRefundUpdated,
  raterId,
  raterName,
  onCancel,
  onReschedule,
  onReport,
  onMessage,
  messaging = false,
}: ElevatedAppointmentCardProps) {
  const [cancelOpen, setCancelOpen] = useState(false)
  const [rescheduleOpen, setRescheduleOpen] = useState(false)
  const [newSlot, setNewSlot] = useState(rescheduleSlots[0]?.value ?? '')
  const [paymentOpen, setPaymentOpen] = useState(false)

  const dateBlock = formatApptDateBlock(appointment.scheduledAt)
  const isCancelled =
    appointment.status === 'cancelled' || appointment.status === 'declined'
  const isCompleted = appointment.status === 'completed'
  const isUpcoming = appointment.status === 'pending' || appointment.status === 'confirmed'
  const avatarStyle = getAvatarStyle(appointment.tutorName)
  const canJoin = viewerCanJoinVideoSession(appointment, role)
  const showLearnerActions =
    (role === 'student' || role === 'parent') && isUpcoming && !isCancelled
  const locationLabel = getSessionLocationLabel(appointment)
  const showRefund =
    Boolean(payerId && onRefundUpdated) && shouldShowRefundPanel(appointment)
  const needsPayment =
    Boolean(payerId && onPaymentUpdated) &&
    appointment.status === 'pending' &&
    appointment.paymentStatus === 'unpaid'
  const showBookingSteps =
    (role === 'student' || role === 'parent') &&
    (appointment.status === 'pending' || appointment.status === 'confirmed')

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
      <article
        className={`appt-card${isCancelled ? ' is-cancelled' : ''}${
          showRefund ? ' has-active-refund' : ''
        }`}
      >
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
                with{' '}
                <ProfileNameLink
                  to={tutorPublicProfilePath(appointment.tutorId)}
                  className="appt-card-tutor-name"
                >
                  {appointment.tutorName}
                </ProfileNameLink>
                {role === 'parent' ? (
                  <>
                    {' '}
                    (for{' '}
                    <ProfileNameLink
                      to={parentChildWorkspacePath(appointment.studentId)}
                      className="appt-card-tutor-name"
                    >
                      {appointment.studentName}
                    </ProfileNameLink>
                    )
                  </>
                ) : null}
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
                {locationLabel ?? formatTutoringMode(appointment.mode)}
              </span>
            </div>

            {appointment.notes && (
              <div className="appt-notes">
                <Icon icon="ph:note" width={12} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{appointment.notes}</span>
              </div>
            )}

            {appointment.cancellationReason === SESSION_CANCEL_REASON.paymentTimeout && (
              <div className="appt-payment-banner expired">
                Cancelled automatically — payment was not received within 24 hours.
              </div>
            )}

            {appointment.cancellationReason === SESSION_CANCEL_REASON.studentNoShow && (
              <div className="appt-payment-banner expired">
                Marked as student no-show — the tutor may keep the deposit. Dispute via Report if this is
                incorrect.
              </div>
            )}

            {appointment.cancellationReason === SESSION_CANCEL_REASON.tutorCancelled && (
              <div className="appt-payment-banner">
                Tutor cancelled after the session window — deposit refund applies when payment was made.
              </div>
            )}
          </div>

          <div className="appt-card-actions">
            {showBookingSteps && (
              <div className="appt-card-booking-steps">
                <BookingPaySteps appointment={appointment} compact />
              </div>
            )}
            {showLearnerActions && (
              <>
                {needsPayment && (
                  <button
                    type="button"
                    className="appt-action-btn pay"
                    onClick={() => setPaymentOpen(true)}
                  >
                    <Icon icon="ph:paper-plane-tilt" width={14} />
                    Submit Payment Proof
                  </button>
                )}
                {onMessage && (
                  <button
                    type="button"
                    className="appt-action-btn"
                    onClick={onMessage}
                    disabled={messaging}
                  >
                    <Icon icon="ph:chat-circle-dots" width={14} />
                    {messaging ? 'Opening...' : 'Message'}
                  </button>
                )}
                {canJoin && (
                  <Link
                    to={`/session/${appointment.id}?from=${encodeURIComponent(appointmentsPath)}`}
                    className="appt-action-btn join"
                  >
                    <Icon icon="ph:video-camera-fill" width={14} />
                    Join
                  </Link>
                )}
                {role === 'parent' && supportsVideoSession(appointment) && isUpcoming && (
                  <span className="appt-card-meta" style={{ width: '100%' }}>
                    Your child joins the video room from their student account.
                  </span>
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
                    <Icon icon="ph:calendar-plus" width={14} />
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
            {!showLearnerActions && onMessage && (role === 'student' || role === 'parent') && (
              <button
                type="button"
                className="appt-action-btn"
                onClick={onMessage}
                disabled={messaging}
              >
                <Icon icon="ph:chat-circle-dots" width={14} />
                {messaging ? 'Opening...' : 'Message'}
              </button>
            )}
            {!showLearnerActions && onReport && (role === 'student' || role === 'parent') && (
              <button type="button" className="appt-action-btn" onClick={onReport}>
                <Icon icon="ph:flag" width={14} />
                Report
              </button>
            )}
          </div>
        </div>

        {payerId && onRefundUpdated && showRefund && (
          <div className="appt-card-refund">
            <AppointmentRefundPanel
              appointment={appointment}
              role={role}
              actorId={payerId}
              onUpdated={onRefundUpdated}
              variant="elevated"
              hidePolicySummary
            />
          </div>
        )}

        {payerId && onPaymentUpdated && !needsPayment && (
          <div className="appt-card-payment">
            <AppointmentPaymentPanel
              appointment={appointment}
              tutor={tutor}
              payerId={payerId}
              onUpdated={onPaymentUpdated}
              variant="elevated"
            />
          </div>
        )}

        <AppointmentPolicyLinks
          role={role}
          appointment={appointment}
          showSessionRules={isUpcoming && !isCancelled}
          showDepositRefund={showRefund}
        />

        {needsPayment && payerId && onPaymentUpdated && (
          <AppointmentPaymentModal
            open={paymentOpen}
            appointmentId={appointment.id}
            appointment={appointment}
            tutor={tutor ?? null}
            payerId={payerId}
            onClose={() => setPaymentOpen(false)}
            onSubmitted={onPaymentUpdated}
          />
        )}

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
            <p className="appt-cancel-policy-note">
              Cancelling with less than {STUDENT_CANCELLATION_NOTICE_HOURS} hours notice may affect
              refund eligibility and can count against you if done repeatedly.{' '}
              <Link to={STUDENT_NO_SHOW_POLICY_PATH} target="_blank" rel="noopener noreferrer">
                Cancellation &amp; no-show policy
              </Link>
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
                <Icon icon="ph:calendar-plus" width={20} style={{ color: '#06b6d4' }} />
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

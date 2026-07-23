import { Icon } from '@iconify/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  TutorSessionOutcomeModal,
  type TutorSessionOutcomeKind,
} from '@/components/appointments/TutorSessionOutcomeModal'
import { AppointmentRefundPanel } from '@/components/booking/AppointmentRefundPanel'
import { AppointmentPaymentStatusBar } from '@/components/booking/AppointmentPaymentStatusBar'
import { AppointmentPolicyLinks } from '@/components/appointments/AppointmentPolicyLinks'
import { BookingPaySteps } from '@/components/booking/BookingPaySteps'
import { BookingRefundSteps } from '@/components/booking/BookingRefundSteps'
import { sessionCancelReasonLabel } from '@/constants/sessionOutcome'
import { formatTutoringMode } from '@/constants/tutors'
import type { Appointment } from '@/types/appointment'
import type { TutorRating } from '@/types/rating'
import {
  formatApptDateBlock,
  formatApptTime,
  isSessionEnded,
} from '@/utils/appointmentDisplay'
import {
  canRevealSessionAddress,
  canTutorConfirmPayment,
  requiredPaymentLabel,
} from '@/utils/bookingPayment'
import { formatMeetingPlaceLabel, getAppointmentSessionAddress } from '@/utils/rosarioAddress'
import { tutorStudentWorkspacePath } from '@/utils/profilePaths'
import { shouldShowRefundPanel } from '@/utils/refundFlow'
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
  onStudentNoShow?: (id: string) => void
  onCancelWithRefund?: (id: string) => void
  onDetails?: (appointment: Appointment) => void
  onMarkBalanceReceived?: (id: string) => void
  onReport?: () => void
  onRefundUpdated?: () => void
}

function statusClass(status: Appointment['status']): string {
  if (status === 'pending') return 'tutor-appt-status--pending'
  if (status === 'confirmed') return 'tutor-appt-status--confirmed'
  if (status === 'completed') return 'tutor-appt-status--completed'
  return 'tutor-appt-status--cancelled'
}

function statusLabel(appointment: Appointment): string {
  if (appointment.status === 'declined') return 'Declined'
  if (appointment.status === 'cancelled') {
    return sessionCancelReasonLabel(appointment.cancellationReason) ?? 'Cancelled'
  }
  return appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)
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
  onStudentNoShow,
  onCancelWithRefund,
  onDetails,
  onMarkBalanceReceived,
  onReport,
  onRefundUpdated,
}: ElevatedTutorAppointmentCardProps) {
  const [outcomeKind, setOutcomeKind] = useState<TutorSessionOutcomeKind | null>(null)
  const dateBlock = formatApptDateBlock(appointment.scheduledAt)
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
  const awaitingPayment = isPending && appointment.paymentStatus === 'unpaid'
  const hasActiveRefundFlow =
    Boolean(appointment.refundStatus) && appointment.paymentStatus !== 'refunded'
  const showSessionOutcomes =
    isConfirmed && sessionEnded && actionsEnabled && !hasActiveRefundFlow
  const showJoin = isConfirmed && canJoin && !hasActiveRefundFlow
  const showSoonBanner =
    highlightToday &&
    isConfirmed &&
    supportsVideoSession(appointment) &&
    !canJoin &&
    isSessionStartingSoon(appointment.scheduledAt)
  /** Confirm/Decline belong to booking intake — not while a refund is already open. */
  const showPendingDecision = isPending && actionsEnabled && !hasActiveRefundFlow
  const canConfirm = showPendingDecision && canTutorConfirmPayment(appointment)
  const sessionAddress = getAppointmentSessionAddress(appointment)
  const showSessionAddress = canRevealSessionAddress(appointment) && sessionAddress
  const showBalanceAction =
    (isConfirmed || isCompleted) &&
    appointment.mode === 'home' &&
    appointment.paymentStatus === 'balance_due' &&
    appointment.balanceDue > 0 &&
    actionsEnabled &&
    !hasActiveRefundFlow
  const showRefundPolicy = shouldShowRefundPanel(appointment)
  const showRefundActions = Boolean(onRefundUpdated) && showRefundPolicy
  const showRefundSteps = showRefundPolicy && Boolean(appointment.refundStatus)
  const showBookingSteps =
    !showRefundSteps && (appointment.status === 'pending' || appointment.status === 'confirmed')
  /** Full payment strip — hide once refund is the main story (show under refund panel instead). */
  const showFullPaymentBar =
    awaitingPayment ||
    (appointment.paymentStatus !== 'unpaid' && !hasActiveRefundFlow)
  const showPaymentBarUnderRefund =
    hasActiveRefundFlow && appointment.paymentStatus !== 'unpaid'
  const showPolicyLinks =
    (!isCompleted && !isCancelled) || showRefundPolicy
  const showCornerActions =
    Boolean(onDetails && (isPending || isConfirmed || hasActiveRefundFlow)) ||
    Boolean(onReport && !isCompleted && (!isCancelled || hasActiveRefundFlow))
  const showAside =
    showRefundSteps ||
    showBookingSteps ||
    showCornerActions
  const muteCancelledCard = isCancelled && !showRefundPolicy
  const cancelReasonLabel = sessionCancelReasonLabel(appointment.cancellationReason)
  const hasPrimaryActions =
    showPendingDecision ||
    showBalanceAction ||
    showJoin ||
    showSessionOutcomes
  const showDetailsBlock =
    showBalanceAction ||
    Boolean(showSessionAddress) ||
    showFullPaymentBar ||
    showPaymentBarUnderRefund ||
    (Boolean(onRefundUpdated) && showRefundActions) ||
    showPolicyLinks

  const paymentPolicyLinks = showPolicyLinks ? (
    <AppointmentPolicyLinks
      role="tutor"
      appointment={appointment}
      showSessionRules={!isCompleted && !isCancelled}
      showDepositRefund={showRefundPolicy}
    />
  ) : null

  function handleOutcomeConfirm() {
    if (!outcomeKind) return
    const id = appointment.id
    setOutcomeKind(null)
    if (outcomeKind === 'complete') onComplete?.(id)
    else if (outcomeKind === 'student_no_show') onStudentNoShow?.(id)
    else onCancelWithRefund?.(id)
  }

  return (
    <>
    <article
      className={`tutor-appt-card${highlightToday ? ' today-highlight' : ''}${
        isCompleted || muteCancelledCard ? ' completed' : ''
      }`}
      style={muteCancelledCard ? { opacity: 0.5 } : undefined}
    >
      <div className="tutor-appt-inner">
        <div className={`tutor-appt-main-row${showAside ? ' has-aside' : ''}`}>
          <div className={`tutor-appt-date-block${highlightToday ? ' is-today' : ''}`}>
            <div className="tutor-appt-date-month">{dateBlock.month}</div>
            <div className="tutor-appt-date-day">{dateBlock.day}</div>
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
              <div className="tutor-appt-student-meta">
                <div className="tutor-appt-name-line">
                  <div
                    className="tutor-appt-student-name"
                    style={
                      isCompleted || isCancelled ? { color: 'var(--text-tertiary)' } : undefined
                    }
                  >
                    <Link
                      to={tutorStudentWorkspacePath(appointment.studentId)}
                      className="profile-name-link tutor-appt-student-name-link"
                    >
                      {appointment.studentName}
                    </Link>
                  </div>
                  <span className={`tutor-appt-status ${statusClass(appointment.status)}`}>
                    <Icon icon={statusIcon(appointment.status)} width={9} />
                    {statusLabel(appointment)}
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
                <div className="tutor-appt-meta">
                  <span className="tutor-appt-meta-item">
                    <Icon icon="ph:clock" width={12} />
                    {formatApptTime(appointment.scheduledAt)} · {appointment.durationMinutes} min
                  </span>
                </div>
                {appointment.notes && (
                  <div className="tutor-appt-notes">
                    <Icon icon="ph:note-pencil" width={11} />
                    <span>
                      <span className="tutor-appt-notes-label">Notes:</span> {appointment.notes}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {hasPrimaryActions && (
              <div
                className="tutor-appt-actions"
                style={isCancelled ? { opacity: 0.4, pointerEvents: 'none' } : undefined}
              >
                {showPendingDecision && (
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
                      <Icon icon="ph:check-bold" width={14} />
                      Confirm
                    </button>
                    <button
                      type="button"
                      className="tutor-appt-btn-decline"
                      onClick={() => onDecline?.(appointment.id)}
                    >
                      <Icon icon="ph:x-bold" width={14} />
                      Decline
                    </button>
                  </>
                )}

                {isPending && hasActiveRefundFlow && (
                  <div className="tutor-appt-refund-conflict">
                    <Icon icon="ph:info" width={13} />
                    <span>
                      A deposit refund is already open — Confirm/Decline are closed. See “Why this
                      refund” below, then submit proof.
                    </span>
                  </div>
                )}

                {showBalanceAction && (
                  <button
                    type="button"
                    className="tutor-appt-btn-confirm"
                    onClick={() => onMarkBalanceReceived?.(appointment.id)}
                  >
                    <Icon icon="ph:hand-coins" width={13} />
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

                {showSessionOutcomes && (
                  <>
                    <button
                      type="button"
                      className="tutor-appt-btn-confirm"
                      onClick={() => setOutcomeKind('complete')}
                    >
                      <Icon icon="ph:check-circle" width={13} />
                      Mark Completed
                    </button>
                    <button
                      type="button"
                      className="tutor-appt-btn-outcome"
                      onClick={() => setOutcomeKind('student_no_show')}
                    >
                      <Icon icon="ph:user-minus" width={13} />
                      Student no-show
                    </button>
                    <button
                      type="button"
                      className="tutor-appt-btn-decline"
                      onClick={() => setOutcomeKind('cancel_refund')}
                    >
                      <Icon icon="ph:arrow-counter-clockwise" width={13} />
                      Cancel &amp; refund
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {showAside && (
            <div className="tutor-appt-card-aside">
              {(showRefundSteps || showBookingSteps) && (
                <div className="tutor-appt-card-steps">
                  {showRefundSteps ? (
                    <BookingRefundSteps appointment={appointment} compact />
                  ) : (
                    <BookingPaySteps appointment={appointment} compact />
                  )}
                </div>
              )}
              {showCornerActions && (
                <div className="tutor-appt-actions-corner">
                  {onDetails && (isPending || isConfirmed || hasActiveRefundFlow) && (
                    <button
                      type="button"
                      className="btn-ghost tutor-appt-btn-ghost"
                      onClick={() => onDetails(appointment)}
                    >
                      <Icon icon="ph:eye" width={12} />
                      Details
                    </button>
                  )}
                  {onReport && (!isCompleted && (!isCancelled || hasActiveRefundFlow)) && (
                    <button
                      type="button"
                      className="btn-ghost tutor-appt-btn-ghost"
                      onClick={onReport}
                    >
                      <Icon icon="ph:flag" width={12} />
                      Report
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {showDetailsBlock && (
          <div className="tutor-appt-body">
            <div className="tutor-appt-details">
              {showBalanceAction && (
                <div className="tutor-appt-balance-due">
                  Balance due at door: ₱{appointment.balanceDue}
                </div>
              )}

              {showSessionAddress && (
                <div className="tutor-appt-home-address">
                  <Icon icon="ph:map-pin-fill" width={12} />
                  <span>
                    <strong>
                      {appointment.meetingPlace === 'tutor_home'
                        ? 'Tutor home address'
                        : 'Student home address'}
                      :
                    </strong>{' '}
                    {sessionAddress}
                    {appointment.meetingPlace && (
                      <> · {formatMeetingPlaceLabel(appointment.meetingPlace)}</>
                    )}
                  </span>
                </div>
              )}

              {onRefundUpdated && showRefundActions && (
                <div className="tutor-appt-card-refund">
                  <AppointmentRefundPanel
                    appointment={appointment}
                    role="tutor"
                    actorId={appointment.tutorId}
                    onUpdated={onRefundUpdated}
                    variant="tutor"
                    hidePolicySummary
                  />
                </div>
              )}

              {showFullPaymentBar ? (
                awaitingPayment ? (
                  <AppointmentPaymentStatusBar
                    appointment={appointment}
                    title={`Waiting for student payment — ${requiredPaymentLabel(appointment)}`}
                    showProofLink={false}
                  />
                ) : (
                  <AppointmentPaymentStatusBar appointment={appointment} />
                )
              ) : null}

              {showPaymentBarUnderRefund ? (
                <AppointmentPaymentStatusBar appointment={appointment} />
              ) : null}

              {paymentPolicyLinks ? (
                <div className="tutor-appt-policy-below">{paymentPolicyLinks}</div>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {showSoonBanner && (
        <div className="tutor-appt-soon-banner">
          <Icon icon="ph:info" width={13} style={{ color: '#06b6d4' }} />
          <span>
            Session starts soon. You&apos;ll be able to join 15 minutes before the scheduled time.
          </span>
        </div>
      )}

      {cancelReasonLabel && isCancelled && (
        <div className="tutor-appt-outcome-banner">
          <Icon icon="ph:info" width={13} />
          <span>{cancelReasonLabel}</span>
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

    <TutorSessionOutcomeModal
      open={Boolean(outcomeKind)}
      kind={outcomeKind}
      appointment={appointment}
      onClose={() => setOutcomeKind(null)}
      onConfirm={handleOutcomeConfirm}
    />
    </>
  )
}

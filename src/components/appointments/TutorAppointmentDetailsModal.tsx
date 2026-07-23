import { Icon } from '@iconify/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  TutorSessionOutcomeModal,
  type TutorSessionOutcomeKind,
} from '@/components/appointments/TutorSessionOutcomeModal'
import { AppointmentPaymentStatusBar } from '@/components/booking/AppointmentPaymentStatusBar'
import { AppointmentPolicyLinks } from '@/components/appointments/AppointmentPolicyLinks'
import { formatTutoringMode } from '@/constants/tutors'
import type { Appointment } from '@/types/appointment'
import { getSubjectColor } from '@/utils/assignmentDisplay'
import {
  formatApptTime,
  formatDateDivider,
  isSessionEnded,
} from '@/utils/appointmentDisplay'
import { tutorStudentWorkspacePath } from '@/utils/profilePaths'
import { shouldShowRefundPanel } from '@/utils/refundFlow'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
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
  onStudentNoShow?: (id: string) => void
  onCancelWithRefund?: (id: string) => void
}

function statusBannerCopy(appointment: Appointment): {
  title: string
  subtitle: string
  icon: string
  tone: 'success' | 'warning' | 'info' | 'danger' | 'muted'
} {
  if (appointment.status === 'confirmed') {
    return {
      title: 'Session Confirmed',
      subtitle: 'This booking is confirmed. Review the details and prepare for the session.',
      icon: 'ph:check-circle-fill',
      tone: 'success',
    }
  }
  if (appointment.status === 'pending') {
    return {
      title: 'Awaiting Confirmation',
      subtitle:
        appointment.paymentStatus === 'unpaid'
          ? 'Waiting for the student to submit payment proof.'
          : 'Payment received — confirm or decline this booking.',
      icon: 'ph:hourglass-medium',
      tone: 'warning',
    }
  }
  if (appointment.status === 'completed') {
    return {
      title: 'Session Completed',
      subtitle: 'This session has been marked complete.',
      icon: 'ph:check-circle-fill',
      tone: 'info',
    }
  }
  if (appointment.status === 'declined') {
    return {
      title: 'Booking Declined',
      subtitle: 'You declined this booking request.',
      icon: 'ph:x-circle-fill',
      tone: 'danger',
    }
  }
  return {
    title: 'Session Cancelled',
    subtitle: 'This session was cancelled.',
    icon: 'ph:x-circle-fill',
    tone: 'muted',
  }
}

function formatSessionTimeRange(scheduledAt: string, durationMinutes: number): string {
  const start = new Date(scheduledAt)
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000)
  return `${formatApptTime(scheduledAt)} — ${formatApptTime(end.toISOString())}`
}

function statusBadgeClass(status: Appointment['status']): string {
  if (status === 'pending') return 'tutor-appt-detail-badge--pending'
  if (status === 'confirmed') return 'tutor-appt-detail-badge--confirmed'
  if (status === 'completed') return 'tutor-appt-detail-badge--completed'
  return 'tutor-appt-detail-badge--cancelled'
}

function statusBadgeLabel(status: Appointment['status']): string {
  if (status === 'declined') return 'Declined'
  return status.charAt(0).toUpperCase() + status.slice(1)
}

export function TutorAppointmentDetailsModal({
  appointment,
  appointmentsPath,
  open,
  actionsEnabled = true,
  onClose,
  onComplete,
  onStudentNoShow,
  onCancelWithRefund,
}: TutorAppointmentDetailsModalProps) {
  const [outcomeKind, setOutcomeKind] = useState<TutorSessionOutcomeKind | null>(null)

  if (!appointment) return null

  const sessionEnded = isSessionEnded(appointment.scheduledAt, appointment.durationMinutes)
  const canJoin =
    supportsVideoSession(appointment) &&
    isSessionJoinWindow(appointment.scheduledAt, appointment.durationMinutes)
  const hasActiveRefundFlow =
    Boolean(appointment.refundStatus) && appointment.paymentStatus !== 'refunded'
  const showSessionOutcomes =
    appointment.status === 'confirmed' &&
    sessionEnded &&
    actionsEnabled &&
    !hasActiveRefundFlow
  const isUpcoming =
    appointment.status === 'pending' || appointment.status === 'confirmed'
  const banner = statusBannerCopy(appointment)
  const subjectColor = getSubjectColor(appointment.subject)
  const avatarStyle = getAvatarStyle(appointment.studentName)
  const feeDisplay =
    appointment.mode === 'home' && appointment.balanceDue > 0
      ? `₱${appointment.amountRequiredNow} deposit · ₱${appointment.sessionFee} total`
      : `₱${appointment.sessionFee}`

  function handleOutcomeConfirm() {
    if (!outcomeKind || !appointment) return
    const id = appointment.id
    const kind = outcomeKind
    setOutcomeKind(null)
    onClose()
    if (kind === 'complete') onComplete?.(id)
    else if (kind === 'student_no_show') onStudentNoShow?.(id)
    else onCancelWithRefund?.(id)
  }

  return (
    <>
      <div
        className={`tutor-appt-modal-backdrop${open ? ' open' : ''}`}
        role="presentation"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <div
          className="tutor-appt-modal-box tutor-appt-modal-box--detail"
          role="dialog"
          aria-modal="true"
          aria-label="Appointment details"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="tutor-appt-modal-head">
            <div>
              <div className="tutor-appt-modal-title">Appointment details</div>
              <div className="tutor-appt-modal-subtitle">
                Booking ID ·{' '}
                <span className="tutor-appt-detail-mono">{appointment.id.slice(0, 12)}</span>
              </div>
            </div>
            <button
              type="button"
              className="tutor-appt-modal-close"
              onClick={onClose}
              aria-label="Close"
            >
              <Icon icon="ph:x" width={18} />
            </button>
          </div>

          <div className={`tutor-appt-confirm-banner tutor-appt-confirm-banner--${banner.tone}`}>
            <div className="tutor-appt-confirm-icon">
              <Icon icon={banner.icon} width={28} />
            </div>
            <div>
              <h2 className="tutor-appt-confirm-title">{banner.title}</h2>
              <p className="tutor-appt-confirm-sub">{banner.subtitle}</p>
            </div>
          </div>

          <div className="tutor-appt-detail-layout">
            <div className="tutor-appt-detail-card">
              <div className="tutor-appt-detail-card-head">
                <div className="tutor-appt-detail-section-heading">
                  <Icon icon="ph:calendar-check" width={18} style={{ color: '#06b6d4' }} />
                  Session Details
                </div>
                <span className={`tutor-appt-detail-badge ${statusBadgeClass(appointment.status)}`}>
                  {statusBadgeLabel(appointment.status)}
                </span>
              </div>

              <div className="tutor-appt-detail-grid">
                <div className="tutor-appt-detail-cell">
                  <div
                    className="tutor-appt-detail-icon"
                    style={{ background: `${subjectColor.color}1a` }}
                  >
                    <Icon icon="ph:book-open" width={15} style={{ color: subjectColor.color }} />
                  </div>
                  <div>
                    <div className="tutor-appt-detail-label">Course</div>
                    <div className="tutor-appt-detail-value">
                      <span
                        className="tutor-appt-detail-dot"
                        style={{ background: subjectColor.dot }}
                      />
                      {appointment.subject}
                    </div>
                  </div>
                </div>

                <div className="tutor-appt-detail-cell">
                  <div
                    className="tutor-appt-detail-icon"
                    style={{
                      background:
                        appointment.mode === 'online'
                          ? 'rgba(6,182,212,.1)'
                          : 'rgba(245,158,11,.1)',
                    }}
                  >
                    <Icon
                      icon={appointment.mode === 'online' ? 'ph:video-camera' : 'ph:map-pin'}
                      width={15}
                      style={{
                        color: appointment.mode === 'online' ? '#06b6d4' : '#f59e0b',
                      }}
                    />
                  </div>
                  <div>
                    <div className="tutor-appt-detail-label">Mode</div>
                    <div className="tutor-appt-detail-value">
                      {formatTutoringMode(appointment.mode)}
                    </div>
                  </div>
                </div>

                <div className="tutor-appt-detail-cell">
                  <div
                    className="tutor-appt-detail-icon"
                    style={{ background: 'rgba(245,158,11,.1)' }}
                  >
                    <Icon icon="ph:calendar-blank" width={15} style={{ color: '#f59e0b' }} />
                  </div>
                  <div>
                    <div className="tutor-appt-detail-label">Date</div>
                    <div className="tutor-appt-detail-value">
                      {formatDateDivider(appointment.scheduledAt)}
                    </div>
                  </div>
                </div>

                <div className="tutor-appt-detail-cell">
                  <div
                    className="tutor-appt-detail-icon"
                    style={{ background: 'rgba(139,92,246,.1)' }}
                  >
                    <Icon icon="ph:clock" width={15} style={{ color: '#8b5cf6' }} />
                  </div>
                  <div>
                    <div className="tutor-appt-detail-label">Time</div>
                    <div className="tutor-appt-detail-value tutor-appt-detail-mono">
                      {formatSessionTimeRange(
                        appointment.scheduledAt,
                        appointment.durationMinutes,
                      )}
                    </div>
                  </div>
                </div>

                <div className="tutor-appt-detail-cell">
                  <div
                    className="tutor-appt-detail-icon"
                    style={{ background: 'rgba(244,63,94,.1)' }}
                  >
                    <Icon icon="ph:timer" width={15} style={{ color: '#f43f5e' }} />
                  </div>
                  <div>
                    <div className="tutor-appt-detail-label">Duration</div>
                    <div className="tutor-appt-detail-value">
                      {appointment.durationMinutes} minutes
                    </div>
                  </div>
                </div>

                <div className="tutor-appt-detail-cell">
                  <div
                    className="tutor-appt-detail-icon"
                    style={{ background: 'rgba(6,182,212,.1)' }}
                  >
                    <Icon
                      icon="ph:currency-circle-dollar"
                      width={15}
                      style={{ color: '#06b6d4' }}
                    />
                  </div>
                  <div>
                    <div className="tutor-appt-detail-label">Fee</div>
                    <div
                      className="tutor-appt-detail-value tutor-appt-detail-mono"
                      style={{ color: 'var(--success-text, #10b981)', fontWeight: 700 }}
                    >
                      {feeDisplay}
                    </div>
                  </div>
                </div>

                <div className="tutor-appt-detail-cell tutor-appt-detail-cell--full">
                  <AppointmentPaymentStatusBar appointment={appointment} />
                  <div className="tutor-appt-policy-below">
                    <AppointmentPolicyLinks
                      role="tutor"
                      appointment={appointment}
                      showSessionRules={
                        appointment.status === 'pending' || appointment.status === 'confirmed'
                      }
                      showDepositRefund={shouldShowRefundPanel(appointment)}
                    />
                  </div>
                </div>
              </div>

              {appointment.notes ? (
                <div className="tutor-appt-detail-notes">
                  <div className="tutor-appt-detail-label">Session notes</div>
                  <p>{appointment.notes}</p>
                </div>
              ) : null}
            </div>

            <div className="tutor-appt-detail-aside">
              <div className="tutor-appt-detail-student-card">
                <div
                  className="tutor-appt-detail-student-avatar"
                  style={{
                    background: avatarStyle.background,
                    color: avatarStyle.color,
                  }}
                >
                  {getInitials(appointment.studentName)}
                </div>
                <div className="tutor-appt-detail-student-name">
                  <Link
                    to={tutorStudentWorkspacePath(appointment.studentId)}
                    className="profile-name-link tutor-appt-student-name-link"
                    onClick={onClose}
                  >
                    {appointment.studentName}
                  </Link>
                </div>
                <div className="tutor-appt-detail-student-role">Student · {appointment.subject}</div>
                <div className="tutor-appt-detail-student-meta">
                  <div>
                    <div className="tutor-appt-detail-mono tutor-appt-detail-stat">
                      {appointment.durationMinutes}m
                    </div>
                    <div className="tutor-appt-detail-stat-label">Length</div>
                  </div>
                  <div className="tutor-appt-detail-student-divider" />
                  <div>
                    <div className="tutor-appt-detail-mono tutor-appt-detail-stat">
                      {formatTutoringMode(appointment.mode)}
                    </div>
                    <div className="tutor-appt-detail-stat-label">Mode</div>
                  </div>
                </div>
              </div>

              {showSessionOutcomes && (
                <div className="tutor-appt-detail-aside-actions">
                  <button
                    type="button"
                    className="tutor-appt-detail-action tutor-appt-detail-action--complete"
                    onClick={() => setOutcomeKind('complete')}
                  >
                    <span className="tutor-appt-detail-action-icon">
                      <Icon icon="ph:check-circle-fill" width={16} />
                    </span>
                    <span className="tutor-appt-detail-action-copy">
                      <span className="tutor-appt-detail-action-title">Mark Completed</span>
                      <span className="tutor-appt-detail-action-sub">Student attended</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="tutor-appt-detail-action tutor-appt-detail-action--noshow"
                    onClick={() => setOutcomeKind('student_no_show')}
                  >
                    <span className="tutor-appt-detail-action-icon">
                      <Icon icon="ph:user-minus-fill" width={16} />
                    </span>
                    <span className="tutor-appt-detail-action-copy">
                      <span className="tutor-appt-detail-action-title">Student no-show</span>
                      <span className="tutor-appt-detail-action-sub">Keep the deposit</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="tutor-appt-detail-action tutor-appt-detail-action--refund"
                    onClick={() => setOutcomeKind('cancel_refund')}
                  >
                    <span className="tutor-appt-detail-action-icon">
                      <Icon icon="ph:arrow-counter-clockwise" width={16} />
                    </span>
                    <span className="tutor-appt-detail-action-copy">
                      <span className="tutor-appt-detail-action-title">Cancel &amp; refund</span>
                      <span className="tutor-appt-detail-action-sub">Refund the deposit</span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {isUpcoming && appointment.mode === 'online' && (
            <div className="tutor-appt-detail-prep">
              <div className="tutor-appt-detail-section-heading">
                <Icon icon="ph:check-square" width={18} style={{ color: '#10b981' }} />
                Before Your Session
              </div>
              <p className="tutor-appt-detail-section-desc">
                Quick checks so the session starts smoothly.
              </p>
              <div className="tutor-appt-detail-prep-grid">
                <div className="tutor-appt-detail-prep-item">
                  <Icon icon="ph:wifi-high" width={22} style={{ color: '#06b6d4' }} />
                  <div className="tutor-appt-detail-prep-title">Stable Internet</div>
                  <div className="tutor-appt-detail-prep-sub">At least 5 Mbps</div>
                </div>
                <div className="tutor-appt-detail-prep-item">
                  <Icon icon="ph:microphone" width={22} style={{ color: '#10b981' }} />
                  <div className="tutor-appt-detail-prep-title">Working Mic</div>
                  <div className="tutor-appt-detail-prep-sub">Test before joining</div>
                </div>
                <div className="tutor-appt-detail-prep-item">
                  <Icon icon="ph:notebook" width={22} style={{ color: '#f59e0b' }} />
                  <div className="tutor-appt-detail-prep-title">Materials Ready</div>
                  <div className="tutor-appt-detail-prep-sub">Lesson plan & notes</div>
                </div>
              </div>
            </div>
          )}

          {canJoin && (
            <div className="tutor-appt-modal-actions tutor-appt-modal-actions--detail">
              <Link
                to={`/session/${appointment.id}?from=${encodeURIComponent(appointmentsPath)}`}
                className="tutor-appt-btn-join"
                onClick={onClose}
              >
                <Icon icon="ph:video-camera-fill" width={14} />
                Join Session
              </Link>
            </div>
          )}
        </div>
      </div>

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

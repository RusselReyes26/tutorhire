import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import type { Appointment } from '@/types/appointment'
import { ProfileNameLink } from '@/components/ProfileNameLink'
import {
  STUDENT_CANCELLATION_NOTICE_HOURS,
  STUDENT_NO_SHOW_LATE_MINUTES,
} from '@/constants/studentNoShowPolicy'
import {
  BOOKING_PAYMENT_TERMS_PATH,
  STUDENT_NO_SHOW_POLICY_PATH,
  TUTOR_REFUND_POLICY_PATH,
} from '@/constants/platformPolicies'
import { formatAppointmentDate } from '@/utils/scheduling'
import { formatTutoringMode } from '@/constants/tutors'
import {
  tutorPublicProfilePath,
  tutorStudentWorkspacePath,
} from '@/utils/profilePaths'
import {
  isDemoAnytimeSession,
  isSessionStartingSoon,
  minutesUntilSession,
  viewerCanJoinVideoSession,
} from '@/utils/sessionVideo'

interface SessionReminderBannerProps {
  appointment: Appointment
  appointmentsPath: string
  viewerRole: 'student' | 'parent' | 'tutor'
}

export function SessionReminderBanner({
  appointment,
  appointmentsPath,
  viewerRole,
}: SessionReminderBannerProps) {
  const minutes = minutesUntilSession(appointment.scheduledAt)
  const demoLive = isDemoAnytimeSession(appointment)
  if (!demoLive) {
    if (minutes > 24 * 60) return null
    if (minutes < -appointment.durationMinutes) return null
  }

  const canJoinVideo = viewerCanJoinVideoSession(appointment, viewerRole)
  const startingSoon = isSessionStartingSoon(appointment.scheduledAt, 24 * 60)
  const isHome = appointment.mode === 'home'

  const otherParty =
    viewerRole === 'tutor' ? appointment.studentName : appointment.tutorName
  const otherPartyPath =
    viewerRole === 'tutor'
      ? tutorStudentWorkspacePath(appointment.studentId)
      : tutorPublicProfilePath(appointment.tutorId)

  const policyHint =
    viewerRole === 'tutor'
      ? `If you cannot attend, cancel early and refund within 48 hours per the tutor refund policy.`
      : `Need to cancel? Give at least ${STUDENT_CANCELLATION_NOTICE_HOURS} hours notice when possible. Missing the session or arriving ${STUDENT_NO_SHOW_LATE_MINUTES}+ minutes late without notice may count as a no-show.`

  return (
    <div className="session-reminder-banner">
      <div className="session-reminder-banner__main">
        <div>
          <p className="session-reminder-banner__eyebrow">
            <Icon icon="ph:bell-ringing-fill" width={14} aria-hidden />
            {demoLive ? 'Live session' : 'Upcoming session'}
          </p>
          <h3 className="session-reminder-banner__title">
            {appointment.subject} with{' '}
            <ProfileNameLink to={otherPartyPath}>{otherParty}</ProfileNameLink>
          </h3>
          <p className="session-reminder-banner__meta">
            {formatAppointmentDate(appointment.scheduledAt)} · {formatTutoringMode(appointment.mode)}
          </p>
          <p className="session-reminder-banner__timing">
            {minutes <= 0
              ? 'Your session is starting now or in progress.'
              : startingSoon
                ? `Starts in about ${minutes} minute${minutes === 1 ? '' : 's'}.`
                : `Scheduled in about ${Math.round(minutes / 60)} hour${Math.round(minutes / 60) === 1 ? '' : 's'}.`}
          </p>
          <p className="session-reminder-banner__policy">{policyHint}</p>
          <p className="session-reminder-banner__policy-links">
            <Link to={STUDENT_NO_SHOW_POLICY_PATH} target="_blank" rel="noopener noreferrer">
              No-show policy
            </Link>
            <span aria-hidden>·</span>
            <Link
              to={viewerRole === 'tutor' ? TUTOR_REFUND_POLICY_PATH : BOOKING_PAYMENT_TERMS_PATH}
              target="_blank"
              rel="noopener noreferrer"
            >
              {viewerRole === 'tutor' ? 'Refund policy' : 'Payment terms'}
            </Link>
          </p>
        </div>
        <div className="session-reminder-banner__actions">
          {canJoinVideo ? (
            <Link
              to={`/session/${appointment.id}?from=${encodeURIComponent(appointmentsPath)}`}
              className="session-reminder-banner__btn session-reminder-banner__btn--primary"
            >
              Join video session
            </Link>
          ) : isHome ? (
            <span className="session-reminder-banner__btn session-reminder-banner__btn--muted">
              Home session — see Appointments for address
            </span>
          ) : viewerRole === 'parent' ? (
            <span className="session-reminder-banner__btn session-reminder-banner__btn--muted">
              Child joins from the student account
            </span>
          ) : (
            <span className="session-reminder-banner__btn session-reminder-banner__btn--muted">
              Join opens 15 min before start
            </span>
          )}
          <Link to={appointmentsPath} className="session-reminder-banner__btn session-reminder-banner__btn--secondary">
            View appointment
          </Link>
        </div>
      </div>
    </div>
  )
}

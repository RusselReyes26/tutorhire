import { Link } from 'react-router-dom'
import type { Appointment } from '@/types/appointment'
import { formatAppointmentDate } from '@/utils/scheduling'
import {
  isSessionJoinWindow,
  isSessionStartingSoon,
  supportsVideoSession,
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
  if (!supportsVideoSession(appointment)) return null
  if (!isSessionStartingSoon(appointment.scheduledAt, 24 * 60)) return null

  const minutes = Math.round(
    (new Date(appointment.scheduledAt).getTime() - Date.now()) / 60_000,
  )
  const canJoin = isSessionJoinWindow(appointment.scheduledAt, appointment.durationMinutes)

  const otherParty =
    viewerRole === 'tutor' ? appointment.studentName : appointment.tutorName

  return (
    <div className="mb-6 rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 to-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
            Session reminder
          </p>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">
            {appointment.subject} with {otherParty}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {formatAppointmentDate(appointment.scheduledAt)}
          </p>
          <p className="mt-2 text-sm text-brand-700">
            {minutes <= 0
              ? 'Your session is starting now.'
              : `Starts in about ${minutes} minute${minutes === 1 ? '' : 's'}.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canJoin ? (
            <Link
              to={`/session/${appointment.id}?from=${encodeURIComponent(appointmentsPath)}`}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Join video session
            </Link>
          ) : (
            <span className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-500">
              Join opens 15 min before start
            </span>
          )}
          <Link
            to={appointmentsPath}
            className="rounded-lg border border-brand-300 px-4 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50"
          >
            View details
          </Link>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { getAppointmentById } from '@/services/appointments'
import type { Appointment } from '@/types/appointment'
import { formatAppointmentDate, STATUS_LABELS } from '@/utils/scheduling'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import {
  buildJitsiRoomUrl,
  isSessionJoinWindow,
  supportsVideoSession,
} from '@/utils/sessionVideo'

function defaultBackPath(role: string): string {
  if (role === 'parent') return '/parent/appointments'
  if (role === 'tutor') return '/tutor/appointments'
  return '/student/appointments'
}

function canAccessAppointment(appointment: Appointment, uid: string, role: string): boolean {
  if (role === 'tutor') return appointment.tutorId === uid
  if (role === 'parent') return appointment.parentId === uid
  if (role === 'student') return appointment.studentId === uid
  return false
}

export function VideoSessionPage() {
  const { appointmentId } = useParams<{ appointmentId: string }>()
  const [searchParams] = useSearchParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [appointment, setAppointment] = useState<Appointment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const backPath = searchParams.get('from') ?? (profile ? defaultBackPath(profile.role) : '/')

  useEffect(() => {
    if (!appointmentId || !profile) return

    getAppointmentById(appointmentId)
      .then((data) => {
        if (!data) {
          setError('Session not found.')
          return
        }
        if (!canAccessAppointment(data, profile.uid, profile.role)) {
          setError('You do not have access to this session.')
          return
        }
        if (!supportsVideoSession(data)) {
          setError('This appointment is not available for video sessions.')
          return
        }
        setAppointment(data)
      })
      .catch((err) => setError(getFirebaseErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [appointmentId, profile])

  if (!profile) return null

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900">
        <LoadingSpinner label="Loading video session..." size="lg" />
      </div>
    )
  }

  if (error || !appointment) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-900 px-4 text-center">
        <p className="text-lg font-medium text-white">{error || 'Session unavailable'}</p>
        <Link to={backPath} className="mt-4 text-sm text-brand-300 hover:underline">
          ← Back to appointments
        </Link>
      </div>
    )
  }

  const joinOpen = isSessionJoinWindow(appointment.scheduledAt, appointment.durationMinutes)
  const videoUrl = buildJitsiRoomUrl(appointment.id, profile.displayName)

  const otherParty =
    profile.role === 'tutor' ? appointment.studentName : appointment.tutorName

  return (
    <div className="flex min-h-screen flex-col bg-slate-900 text-white">
      <header className="border-b border-slate-700 bg-slate-900/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-300">
              Live tutoring session
            </p>
            <h1 className="text-lg font-bold">
              {appointment.subject} · {otherParty}
            </h1>
            <p className="text-sm text-slate-400">{formatAppointmentDate(appointment.scheduledAt)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-green-500/20 px-3 py-1 text-xs font-medium text-green-300">
              {STATUS_LABELS[appointment.status]}
            </span>
            <button
              type="button"
              onClick={() => navigate(backPath)}
              className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              Leave session
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 p-4 lg:flex-row">
        <aside className="w-full shrink-0 space-y-4 lg:w-72">
          <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
            <h2 className="text-sm font-semibold text-slate-200">Session info</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-slate-500">Tutor</dt>
                <dd className="text-slate-200">{appointment.tutorName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Student</dt>
                <dd className="text-slate-200">{appointment.studentName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Duration</dt>
                <dd className="text-slate-200">{appointment.durationMinutes} minutes</dd>
              </div>
              <div>
                <dt className="text-slate-500">Mode</dt>
                <dd className="capitalize text-slate-200">{appointment.mode}</dd>
              </div>
            </dl>
            {appointment.notes && (
              <p className="mt-3 rounded-lg bg-slate-900/60 p-2 text-xs text-slate-400">
                {appointment.notes}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4 text-sm text-slate-400">
            <h2 className="font-semibold text-slate-200">Tips</h2>
            <ul className="mt-2 list-inside list-disc space-y-1 text-xs">
              <li>Allow camera and microphone when prompted.</li>
              <li>Use headphones to reduce echo.</li>
              <li>Both parties join the same room link.</li>
            </ul>
          </div>

          {!joinOpen && (
            <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
              Join window opens 15 minutes before the scheduled start time.
            </p>
          )}
        </aside>

        <main className="flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-2xl border border-slate-700 bg-black shadow-2xl lg:min-h-[560px]">
          {joinOpen ? (
            <iframe
              title={`Video session: ${appointment.subject}`}
              src={videoUrl}
              allow="camera; microphone; fullscreen; display-capture"
              className="h-full min-h-[420px] w-full flex-1 border-0 lg:min-h-[560px]"
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
              <div className="rounded-full bg-slate-800 p-6">
                <svg
                  className="h-12 w-12 text-slate-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-lg font-medium text-slate-200">Video room not open yet</p>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  You can join 15 minutes before {formatAppointmentDate(appointment.scheduledAt)}.
                </p>
              </div>
              <Link
                to={backPath}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Back to appointments
              </Link>
            </div>
          )}
        </main>
      </div>

      <footer className="border-t border-slate-800 px-4 py-2 text-center text-xs text-slate-500">
        Powered by Jitsi Meet · UI-only video integration for TutorHire capstone demo
      </footer>
    </div>
  )
}

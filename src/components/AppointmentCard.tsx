import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatTutoringMode } from '@/constants/tutors'
import type { Appointment } from '@/types/appointment'
import type { UserRole } from '@/types'
import {
  formatAppointmentDate,
  STATUS_COLORS,
  STATUS_LABELS,
} from '@/utils/scheduling'
import type { UiVariant } from '@/types/ui'
import { isElevatedVariant } from '@/types/ui'
import { supportsVideoSession, viewerCanJoinVideoSession } from '@/utils/sessionVideo'

interface AppointmentCardProps {
  appointment: Appointment
  role: UserRole
  appointmentsPath?: string
  rescheduleSlots?: { value: string; label: string }[]
  onConfirm?: (id: string) => void
  onDecline?: (id: string) => void
  onCancel?: (id: string) => void
  onComplete?: (id: string) => void
  onReschedule?: (id: string, scheduledAt: string) => void
  variant?: UiVariant
}

export function AppointmentCard({
  appointment,
  role,
  appointmentsPath,
  rescheduleSlots = [],
  onConfirm,
  onDecline,
  onCancel,
  onComplete,
  onReschedule,
  variant = 'default',
}: AppointmentCardProps) {
  const elevated = isElevatedVariant(variant)
  const [rescheduleOpen, setRescheduleOpen] = useState(false)
  const [newSlot, setNewSlot] = useState(rescheduleSlots[0]?.value ?? '')

  const otherParty =
    role === 'tutor'
      ? appointment.studentName
      : role === 'parent'
        ? `${appointment.tutorName} (for ${appointment.studentName})`
        : appointment.tutorName

  return (
    <div className={elevated ? 'glass-card p-5' : 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className={elevated ? 'font-semibold' : 'font-semibold text-slate-900'} style={elevated ? { color: 'var(--text-primary)' } : undefined}>
            {appointment.subject}
          </h3>
          <p className={elevated ? 'mt-1 text-sm' : 'mt-1 text-sm text-slate-600'} style={elevated ? { color: 'var(--text-secondary)' } : undefined}>
            with {otherParty} · {formatTutoringMode(appointment.mode)}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[appointment.status]}`}
        >
          {STATUS_LABELS[appointment.status]}
        </span>
      </div>

      <p className={elevated ? 'mt-3 text-sm' : 'mt-3 text-sm text-slate-700'} style={elevated ? { color: 'var(--text-primary)' } : undefined}>
        {formatAppointmentDate(appointment.scheduledAt)}
      </p>
      <p className={elevated ? 'text-sm' : 'text-sm text-slate-500'} style={elevated ? { color: 'var(--text-muted)' } : undefined}>
        {appointment.durationMinutes} minutes
      </p>

      {appointment.notes && (
        <p
          className={elevated ? 'mt-2 rounded-lg p-2 text-sm' : 'mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-600'}
          style={elevated ? { background: 'var(--surface-elevated)', color: 'var(--text-secondary)' } : undefined}
        >
          {appointment.notes}
        </p>
      )}

      {supportsVideoSession(appointment) && (
        <div className="mt-3 rounded-lg border border-brand-100 bg-brand-50/50 p-3">
          <p className="text-xs font-medium text-brand-800">Online video session</p>
          {viewerCanJoinVideoSession(appointment, role) ? (
            <Link
              to={`/session/${appointment.id}${
                appointmentsPath ? `?from=${encodeURIComponent(appointmentsPath)}` : ''
              }`}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
            >
              <span aria-hidden="true">📹</span>
              Join video session
            </Link>
          ) : role === 'parent' ? (
            <p className="mt-1 text-xs text-brand-700">
              Your child joins from their student account. You can still view the booking, pay, and message.
            </p>
          ) : (
            <p className="mt-1 text-xs text-brand-700">
              Join opens 15 minutes before the scheduled start time.
            </p>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {role === 'tutor' && appointment.status === 'pending' && (
          <>
            <button
              type="button"
              onClick={() => onConfirm?.(appointment.id)}
              className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => onDecline?.(appointment.id)}
              className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Decline
            </button>
          </>
        )}

        {role === 'tutor' && appointment.status === 'confirmed' && (
          <button
            type="button"
            onClick={() => onComplete?.(appointment.id)}
            className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
          >
            Mark completed
          </button>
        )}

        {(role === 'student' || role === 'parent') &&
          (appointment.status === 'pending' || appointment.status === 'confirmed') && (
            <>
              <button
                type="button"
                onClick={() => onCancel?.(appointment.id)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              {rescheduleSlots.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRescheduleOpen((open) => !open)}
                  className="rounded-lg border border-brand-300 px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
                >
                  Reschedule
                </button>
              )}
            </>
          )}
      </div>

      {rescheduleOpen && rescheduleSlots.length > 0 && (
        <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-slate-100 pt-4">
          <select
            value={newSlot}
            onChange={(e) => setNewSlot(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {rescheduleSlots.map((slot) => (
              <option key={slot.value} value={slot.value}>
                {slot.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              onReschedule?.(appointment.id, newSlot)
              setRescheduleOpen(false)
            }}
            className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Save new time
          </button>
        </div>
      )}
    </div>
  )
}

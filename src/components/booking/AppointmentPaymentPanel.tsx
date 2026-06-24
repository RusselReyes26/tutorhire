import { Icon } from '@iconify/react'
import { type FormEvent, useState } from 'react'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import { submitAppointmentPaymentProof } from '@/services/appointmentPayments'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import {
  formatPaymentDeadline,
  paymentStatusLabel,
  requiredPaymentLabel,
} from '@/utils/bookingPayment'
import type { AppointmentPaymentMethod } from '@/types/appointment'

interface AppointmentPaymentPanelProps {
  appointment: Appointment
  tutor: TutorProfile | null
  payerId: string
  onUpdated: () => void
  variant?: 'elevated' | 'default'
}

export function AppointmentPaymentPanel({
  appointment,
  tutor,
  payerId,
  onUpdated,
  variant = 'elevated',
}: AppointmentPaymentPanelProps) {
  const [method, setMethod] = useState<AppointmentPaymentMethod>('gcash')
  const [reference, setReference] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const isUnpaid = appointment.status === 'pending' && appointment.paymentStatus === 'unpaid'
  const elevated = variant === 'elevated'

  if (!isUnpaid) {
    if (appointment.paymentStatus === 'refunded') {
      return (
        <div className={elevated ? 'appt-payment-banner refunded' : 'rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800'}>
          Payment refunded by TutorHire admin.
        </div>
      )
    }

    if (appointment.paymentStatus !== 'unpaid') {
      return (
        <div className={elevated ? 'appt-payment-banner submitted' : 'rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700'}>
          <Icon icon="ph:receipt" width={14} style={{ marginRight: 6, verticalAlign: -2 }} />
          {paymentStatusLabel(appointment.paymentStatus)}
          {appointment.paymentReference ? ` · Ref ${appointment.paymentReference}` : ''}
        </div>
      )
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!file) {
      setError('Please upload your payment screenshot.')
      return
    }
    if (!reference.trim()) {
      setError('Please enter the GCash/Maya reference number.')
      return
    }

    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      await submitAppointmentPaymentProof({
        appointmentId: appointment.id,
        payerId,
        file,
        method,
        reference: reference.trim(),
      })
      setMessage('Payment proof submitted. Your tutor can now review and confirm.')
      onUpdated()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const payoutNumber =
    method === 'gcash' ? tutor?.paymentGcash?.trim() : tutor?.paymentMaya?.trim()

  return (
    <form onSubmit={handleSubmit} className={elevated ? 'appt-payment-panel' : 'rounded-xl border border-amber-200 bg-amber-50/80 p-4 space-y-3'}>
      <div>
        <p className={elevated ? 'appt-payment-title' : 'text-sm font-semibold text-amber-950'}>
          Payment required within 24 hours
        </p>
        <p className={elevated ? 'appt-payment-subtitle' : 'text-xs text-amber-900/80 mt-1'}>
          {requiredPaymentLabel(appointment)} · {formatPaymentDeadline(appointment.paymentDueAt)}
        </p>
      </div>

      {tutor && (
        <div className={elevated ? 'appt-payment-instructions' : 'text-xs text-slate-700 space-y-1'}>
          <p>
            Send payment to <strong>{tutor.displayName}</strong>
          </p>
          {payoutNumber ? (
            <p className="font-mono text-sm">{payoutNumber}</p>
          ) : (
            <p className="text-amber-800">
              This tutor has not added a {method === 'gcash' ? 'GCash' : 'Maya'} number yet. Message them before paying.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={elevated ? 'appt-payment-label' : 'text-xs font-medium text-slate-700'}>
            Payment method
          </label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as AppointmentPaymentMethod)}
            className={elevated ? 'appt-payment-input' : 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm'}
          >
            <option value="gcash">GCash</option>
            <option value="maya">Maya</option>
          </select>
        </div>
        <div>
          <label className={elevated ? 'appt-payment-label' : 'text-xs font-medium text-slate-700'}>
            Reference no.
          </label>
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="e.g. 1234567890"
            className={elevated ? 'appt-payment-input' : 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm'}
            required
          />
        </div>
      </div>

      <div>
        <label className={elevated ? 'appt-payment-label' : 'text-xs font-medium text-slate-700'}>
          Payment screenshot
        </label>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className={elevated ? 'appt-payment-file' : 'mt-1 block w-full text-sm'}
          required
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-green-600">{message}</p>}

      <button
        type="submit"
        disabled={submitting}
        className={elevated ? 'btn-primary appt-payment-submit' : 'w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60'}
      >
        {submitting ? 'Uploading...' : 'Submit payment proof'}
      </button>
    </form>
  )
}

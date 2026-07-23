import { Icon } from '@iconify/react'
import { type DragEvent, type FormEvent, useId, useRef, useState } from 'react'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import { BookingPaySteps } from '@/components/booking/BookingPaySteps'
import { AppointmentPaymentStatusBar } from '@/components/booking/AppointmentPaymentStatusBar'
import { submitAppointmentPaymentProof } from '@/services/appointmentPayments'
import { LegalPolicyModal } from '@/components/legal/LegalPolicyModal'
import { BOOKING_PAYMENT_DUE_HOURS } from '@/constants/bookingPayment'
import { usePaymentDeadlineTimer } from '@/hooks/usePaymentDeadlineTimer'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { requiredPaymentLabel } from '@/utils/bookingPayment'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import type { AppointmentPaymentMethod } from '@/types/appointment'
import '@/styles/booking-payment.css'

const PAYMENT_PROOF_MAX_BYTES = 5 * 1024 * 1024
const REFERENCE_MIN_LENGTH = 6

interface AppointmentPaymentPanelProps {
  appointment: Appointment
  tutor: TutorProfile | null
  payerId: string
  onUpdated: () => void
  variant?: 'elevated' | 'default'
  embeddedInModal?: boolean
}

function getPaymentAmountNote(appointment: Appointment): string {
  if (appointment.mode === 'online') {
    return 'Full payment required before session'
  }
  if (appointment.balanceDue > 0) {
    return `Deposit required now · ₱${appointment.balanceDue.toLocaleString('en-PH')} balance due at session`
  }
  return 'Deposit required before session'
}

function validatePaymentFile(file: File): string | null {
  if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
    return 'Please upload a PNG, JPG, or JPEG image.'
  }
  if (file.size > PAYMENT_PROOF_MAX_BYTES) {
    return 'Image must be 5 MB or smaller.'
  }
  return null
}

export function AppointmentPaymentPanel({
  appointment,
  tutor,
  payerId,
  onUpdated,
  variant = 'elevated',
  embeddedInModal = false,
}: AppointmentPaymentPanelProps) {
  const [method, setMethod] = useState<AppointmentPaymentMethod>('gcash')
  const [reference, setReference] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [termsOpen, setTermsOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fileInputId = useId()

  const elevated = variant === 'elevated'
  const isClosed =
    appointment.status === 'declined' ||
    appointment.status === 'cancelled' ||
    appointment.status === 'completed'
  const isUnpaid = appointment.status === 'pending' && appointment.paymentStatus === 'unpaid'
  const timer = usePaymentDeadlineTimer(appointment.paymentDueAt)

  if (!isUnpaid) {
    if (appointment.paymentStatus === 'refunded') {
      const viaStudent = Boolean(appointment.refundConfirmedBy)
      const viaAdmin = Boolean(appointment.refundMarkedBy)
      const title = viaStudent
        ? 'Deposit refund confirmed'
        : viaAdmin
          ? 'Refund marked complete by TutorHire admin'
          : 'Payment refunded'
      return (
        <AppointmentPaymentStatusBar
          appointment={appointment}
          title={title}
          className={elevated ? '' : 'appt-pay-status--legacy'}
        />
      )
    }

    if (isClosed && appointment.paymentStatus === 'unpaid') {
      return (
        <AppointmentPaymentStatusBar
          appointment={appointment}
          title={
            appointment.status === 'declined'
              ? 'No payment needed — this booking was declined'
              : appointment.status === 'cancelled'
                ? 'No payment needed — this booking was cancelled'
                : 'Payment is closed for this session'
          }
          showProofLink={false}
        />
      )
    }

    if (appointment.paymentStatus !== 'unpaid') {
      return (
        <AppointmentPaymentStatusBar
          appointment={appointment}
          note={
            appointment.status === 'declined' ? 'Booking was declined afterward' : undefined
          }
        />
      )
    }

    // Closed + unpaid already handled; any other non-pending unpaid state should not show the form.
    return null
  }

  const payoutNumber =
    method === 'gcash' ? tutor?.paymentGcash?.trim() : tutor?.paymentMaya?.trim()

  const canSubmit =
    reference.trim().length >= REFERENCE_MIN_LENGTH && file !== null && !submitting && !timer.isExpired

  function applyFile(next: File | null) {
    if (!next) {
      setFile(null)
      return
    }
    const validationError = validatePaymentFile(next)
    if (validationError) {
      setError(validationError)
      return
    }
    setError('')
    setFile(next)
  }

  function handleFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    applyFile(event.target.files?.[0] ?? null)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragOver(false)
    applyFile(event.dataTransfer.files[0] ?? null)
  }

  async function handleCopyNumber() {
    if (!payoutNumber) return
    try {
      await navigator.clipboard.writeText(payoutNumber)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy number. Select and copy it manually.')
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!file) {
      setError('Please upload your payment screenshot.')
      return
    }
    if (reference.trim().length < REFERENCE_MIN_LENGTH) {
      setError('Reference number must be at least 6 characters.')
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

  if (!elevated) {
    return (
      <form onSubmit={handleSubmit} className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 space-y-3">
        <p className="text-sm font-semibold text-amber-950">Payment required within {BOOKING_PAYMENT_DUE_HOURS} hours</p>
        <p className="text-xs text-amber-900/80">{requiredPaymentLabel(appointment)}</p>
        {tutor && payoutNumber && (
          <p className="text-xs text-slate-700">
            Send payment to <strong>{tutor.displayName}</strong> · <span className="font-mono">{payoutNumber}</span>
          </p>
        )}
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as AppointmentPaymentMethod)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="gcash">GCash</option>
          <option value="maya">Maya</option>
        </select>
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="Reference no. e.g. 1234567890"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          required
        />
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileInputChange}
          className="block w-full text-sm"
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-green-600">{message}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {submitting ? 'Uploading...' : 'Submit payment proof'}
        </button>
      </form>
    )
  }

  const avatarStyle = getAvatarStyle(tutor?.displayName ?? appointment.tutorName)
  const tutorSubject = tutor?.subjects?.[0] ?? appointment.subject

  return (
    <form
      onSubmit={handleSubmit}
      className={`booking-pay${embeddedInModal ? ' booking-pay--modal' : ''}`}
    >
      <BookingPaySteps appointment={appointment} />

      <div className="booking-pay-deadline">
        <div className="booking-pay-deadline-title">
          <Icon icon="ph:clock-fill" width={18} />
          Payment required within {BOOKING_PAYMENT_DUE_HOURS} hours
        </div>
        <div className={`booking-pay-timer${timer.isUrgent ? ' urgent' : ''}`}>
          <Icon icon="ph:timer" width={16} style={{ color: 'var(--danger-text)' }} />
          <span className="booking-pay-timer-digits">{timer.digits}</span>
          <span className="booking-pay-timer-suffix">{timer.isExpired ? 'expired' : 'remaining'}</span>
        </div>
      </div>

      <div className="booking-pay-layout">
        <div className="booking-pay-main">
          <div className="booking-pay-card">
            <div className="booking-pay-card-title">
              <Icon icon="ph:wallet" width={18} style={{ color: '#06b6d4' }} />
              Payment Method
            </div>
            <div className="booking-pay-method-grid">
              <button
                type="button"
                className={`booking-pay-method${method === 'gcash' ? ' selected' : ''}`}
                onClick={() => setMethod('gcash')}
              >
                <span className="booking-pay-method-check">
                  {method === 'gcash' && <Icon icon="ph:check" width={11} />}
                </span>
                <span className="booking-pay-method-icon" style={{ background: 'rgba(6,182,212,.1)' }}>
                  <Icon icon="ph:wallet" width={20} style={{ color: '#06b6d4' }} />
                </span>
                <span>
                  <div className="booking-pay-method-name">GCash</div>
                  <div className="booking-pay-method-hint">Recommended</div>
                </span>
              </button>
              <button
                type="button"
                className={`booking-pay-method${method === 'maya' ? ' selected' : ''}`}
                onClick={() => setMethod('maya')}
              >
                <span className="booking-pay-method-check">
                  {method === 'maya' && <Icon icon="ph:check" width={11} />}
                </span>
                <span className="booking-pay-method-icon" style={{ background: 'rgba(139,92,246,.1)' }}>
                  <Icon icon="ph:credit-card" width={20} style={{ color: '#8b5cf6' }} />
                </span>
                <span>
                  <div className="booking-pay-method-name">Maya</div>
                  <div className="booking-pay-method-hint">Formerly PayMaya</div>
                </span>
              </button>
            </div>
          </div>

          <div className="booking-pay-card">
            <div className="booking-pay-card-title">
              <Icon icon="ph:identification-card" width={18} style={{ color: '#f59e0b' }} />
              Reference Number
            </div>
            <p className="booking-pay-card-desc">
              Enter the reference number from your {method === 'gcash' ? 'GCash' : 'Maya'} transaction receipt.
            </p>
            <input
              type="text"
              className="booking-pay-input"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. 1234567890"
              maxLength={20}
              autoComplete="off"
            />
            <p className="booking-pay-hint">
              <Icon icon="ph:info" width={11} />
              Found in your transaction history or SMS confirmation
            </p>
          </div>

          <div className="booking-pay-card">
            <div className="booking-pay-card-title">
              <Icon icon="ph:camera" width={18} style={{ color: '#8b5cf6' }} />
              Payment Proof
            </div>
            <p className="booking-pay-card-desc">
              Upload a screenshot of your payment confirmation or receipt.
            </p>
            <div
              className={`booking-pay-upload${file ? ' has-file' : ''}${dragOver ? ' drag-over' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
            >
              {file ? (
                <>
                  <Icon icon="ph:file-img-fill" width={28} style={{ color: 'var(--success-text)' }} />
                  <div className="booking-pay-upload-title">{file.name}</div>
                  <div className="booking-pay-upload-meta">
                    {(file.size / 1024).toFixed(1)} KB · Click to change
                  </div>
                </>
              ) : (
                <>
                  <Icon icon="ph:cloud-arrow-up" width={32} style={{ color: 'var(--text-ghost)' }} />
                  <div className="booking-pay-upload-title">Click to upload or drag and drop</div>
                  <div className="booking-pay-upload-meta">PNG, JPG, or JPEG up to 5MB</div>
                </>
              )}
            </div>
            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              style={{ display: 'none' }}
              onChange={handleFileInputChange}
            />
          </div>

          {error && <p className="booking-pay-error">{error}</p>}
          {message && <p className="booking-pay-success">{message}</p>}

          <button type="submit" className="booking-pay-submit" disabled={!canSubmit}>
            <Icon icon="ph:paper-plane-tilt" width={17} />
            {submitting ? 'Uploading...' : 'Submit Payment Proof'}
          </button>
        </div>

        <aside className="booking-pay-sidebar">
          <div className="booking-pay-card booking-pay-amount-card">
            <div className="booking-pay-amount-accent" />
            <div className="booking-pay-amount-label">Amount due now</div>
            <div className="booking-pay-amount">
              <span className="booking-pay-amount-currency">₱</span>
              {appointment.amountRequiredNow.toLocaleString('en-PH')}
            </div>
            <div className="booking-pay-amount-note">{getPaymentAmountNote(appointment)}</div>
            {appointment.mode !== 'online' && appointment.balanceDue > 0 && (
              <div className="booking-pay-amount-note" style={{ marginTop: 4 }}>
                Session total: ₱{appointment.sessionFee.toLocaleString('en-PH')}
              </div>
            )}
          </div>

          {tutor && (
            <div className="booking-pay-card">
              <div className="booking-pay-card-title">
                <Icon icon="ph:user-circle" width={16} style={{ color: '#06b6d4' }} />
                Send Payment To
              </div>
              <div className="booking-pay-recipient-head">
                <div
                  className="booking-pay-recipient-avatar"
                  style={{ background: avatarStyle.background, color: avatarStyle.color }}
                >
                  {getInitials(tutor.displayName)}
                </div>
                <div>
                  <div className="booking-pay-recipient-name">{tutor.displayName}</div>
                  <div className="booking-pay-recipient-role">
                    Tutor · {tutorSubject}
                  </div>
                </div>
              </div>
              <div className="booking-pay-recipient-row">
                <span className="booking-pay-recipient-label">Number</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {payoutNumber ? (
                    <>
                      <span className="booking-pay-recipient-value">{payoutNumber}</span>
                      <button
                        type="button"
                        className={`booking-pay-copy${copied ? ' copied' : ''}`}
                        onClick={handleCopyNumber}
                      >
                        <Icon icon={copied ? 'ph:check' : 'ph:copy'} width={11} />
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </>
                  ) : (
                    <span className="booking-pay-recipient-value" style={{ fontFamily: 'inherit', fontSize: 12 }}>
                      Not set — message tutor first
                    </span>
                  )}
                </div>
              </div>
              <div className="booking-pay-recipient-row">
                <span className="booking-pay-recipient-label">Method</span>
                <span
                  className="booking-pay-recipient-value"
                  style={{ color: '#06b6d4', fontFamily: 'inherit', fontWeight: 600 }}
                >
                  {method === 'gcash' ? 'GCash' : 'Maya'}
                </span>
              </div>
              <div className="booking-pay-recipient-row" style={{ paddingBottom: 0 }}>
                <span className="booking-pay-recipient-label">Amount</span>
                <span className="booking-pay-recipient-value">
                  ₱{appointment.amountRequiredNow.toLocaleString('en-PH')}
                </span>
              </div>
            </div>
          )}

          <div className="booking-pay-box warn">
            <Icon icon="ph:warning-fill" width={18} style={{ color: 'var(--warning-text)', flexShrink: 0 }} />
            <p className="booking-pay-box-text">
              <strong>{BOOKING_PAYMENT_DUE_HOURS}-hour deadline.</strong> If payment proof is not submitted
              within {BOOKING_PAYMENT_DUE_HOURS} hours, your booking will be automatically cancelled.
            </p>
          </div>

          <div className="booking-pay-box info">
            <Icon icon="ph:shield-check-fill" width={18} style={{ color: 'var(--info-text)', flexShrink: 0 }} />
            <p className="booking-pay-box-text">
              Funds go <strong>directly to the tutor</strong>. TutorHire does not hold or process payments.
            </p>
          </div>

          <div className="booking-pay-box info">
            <Icon icon="ph:arrow-counter-clockwise-fill" width={18} style={{ color: 'var(--info-text)', flexShrink: 0 }} />
            <p className="booking-pay-box-text">
              <strong>Refund policy:</strong> If the tutor does not appear for the session, you can request a
              refund through the app by submitting evidence.
            </p>
          </div>

          <button type="button" className="booking-pay-terms-link" onClick={() => setTermsOpen(true)}>
            <Icon icon="ph:scroll" width={13} />
            Read full booking &amp; payment terms
          </button>
        </aside>
      </div>

      <LegalPolicyModal kind={termsOpen ? 'booking-payment' : null} onClose={() => setTermsOpen(false)} />
    </form>
  )
}

import { Icon } from '@iconify/react'
import { type ChangeEvent, type DragEvent, type FormEvent, useId, useRef, useState } from 'react'
import { BookingRefundSteps } from '@/components/booking/BookingRefundSteps'
import { LegalPolicyModal } from '@/components/legal/LegalPolicyModal'
import { REFUND_PROOF_DEADLINE_HOURS } from '@/constants/bookingPayment'
import { usePaymentDeadlineTimer } from '@/hooks/usePaymentDeadlineTimer'
import { submitAppointmentRefundProof } from '@/services/appointmentPayments'
import type { Appointment, AppointmentPaymentMethod } from '@/types/appointment'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { refundAmountLabel } from '@/utils/refundFlow'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import '@/styles/booking-payment.css'

const PROOF_MAX_BYTES = 5 * 1024 * 1024
const REFERENCE_MIN_LENGTH = 6

interface AppointmentRefundProofPanelProps {
  appointment: Appointment
  tutorId: string
  onUpdated: () => void
  onClose?: () => void
}

function validateProofFile(file: File): string | null {
  if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
    return 'Please upload a PNG, JPG, or JPEG image.'
  }
  if (file.size > PROOF_MAX_BYTES) {
    return 'Image must be 5 MB or smaller.'
  }
  return null
}

export function AppointmentRefundProofPanel({
  appointment,
  tutorId,
  onUpdated,
  onClose,
}: AppointmentRefundProofPanelProps) {
  const [method, setMethod] = useState<AppointmentPaymentMethod>(
    appointment.paymentMethod ?? 'gcash',
  )
  const [reference, setReference] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [policyOpen, setPolicyOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fileInputId = useId()

  const deadlineIso = appointment.refundDeadlineAt ?? new Date().toISOString()
  const timer = usePaymentDeadlineTimer(deadlineIso)
  const amount = appointment.amountRequiredNow
  const avatarStyle = getAvatarStyle(appointment.studentName)
  const canSubmit =
    !submitting && Boolean(file) && reference.trim().length >= REFERENCE_MIN_LENGTH

  function assignFile(next: File | null) {
    if (!next) {
      setFile(null)
      return
    }
    const validationError = validateProofFile(next)
    if (validationError) {
      setError(validationError)
      setFile(null)
      return
    }
    setError('')
    setFile(next)
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    assignFile(event.target.files?.[0] ?? null)
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragOver(false)
    assignFile(event.dataTransfer.files?.[0] ?? null)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!file) {
      setError('Upload a screenshot of the refund you sent.')
      return
    }
    if (reference.trim().length < REFERENCE_MIN_LENGTH) {
      setError('Enter the GCash/Maya reference number.')
      return
    }

    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      await submitAppointmentRefundProof({
        appointmentId: appointment.id,
        tutorId,
        file,
        method,
        reference: reference.trim(),
      })
      setMessage('Refund proof submitted. Waiting for the student to confirm.')
      setFile(null)
      setReference('')
      onUpdated()
      onClose?.()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="booking-pay booking-pay--modal">
      <BookingRefundSteps appointment={appointment} />

      <div className="booking-pay-deadline">
        <div className="booking-pay-deadline-title">
          <Icon icon="ph:clock-fill" width={18} />
          Refund proof due within {REFUND_PROOF_DEADLINE_HOURS} hours
        </div>
        <div className={`booking-pay-timer${timer.isUrgent ? ' urgent' : ''}`}>
          <Icon icon="ph:timer" width={16} style={{ color: 'var(--danger-text)' }} />
          <span className="booking-pay-timer-digits">{timer.digits}</span>
          <span className="booking-pay-timer-suffix">
            {timer.isExpired ? 'expired' : 'remaining'}
          </span>
        </div>
      </div>

      <div className="booking-pay-layout">
        <div className="booking-pay-main">
          <div className="booking-pay-card">
            <div className="booking-pay-card-title">
              <Icon icon="ph:wallet" width={18} style={{ color: '#06b6d4' }} />
              Refund Method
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
                <span
                  className="booking-pay-method-icon"
                  style={{ background: 'rgba(139,92,246,.1)' }}
                >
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
              Enter the reference number from your {method === 'gcash' ? 'GCash' : 'Maya'} refund
              receipt.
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
              Refund Proof
            </div>
            <p className="booking-pay-card-desc">
              Upload a screenshot of the refund you sent to the student.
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
            {submitting ? 'Uploading...' : 'Submit Refund Proof'}
          </button>
        </div>

        <aside className="booking-pay-sidebar">
          <div className="booking-pay-card booking-pay-amount-card">
            <div className="booking-pay-amount-accent" />
            <div className="booking-pay-amount-label">Amount to refund</div>
            <div className="booking-pay-amount">
              <span className="booking-pay-amount-currency">₱</span>
              {amount.toLocaleString('en-PH')}
            </div>
            <div className="booking-pay-amount-note">
              Send {refundAmountLabel(appointment)} back to the student
            </div>
          </div>

          <div className="booking-pay-card">
            <div className="booking-pay-card-title">
              <Icon icon="ph:user-circle" width={16} style={{ color: '#06b6d4' }} />
              Send Refund To
            </div>
            <div className="booking-pay-recipient-head">
              <div
                className="booking-pay-recipient-avatar"
                style={{ background: avatarStyle.background, color: avatarStyle.color }}
              >
                {getInitials(appointment.studentName)}
              </div>
              <div>
                <div className="booking-pay-recipient-name">{appointment.studentName}</div>
                <div className="booking-pay-recipient-role">Student · {appointment.subject}</div>
              </div>
            </div>
            <div className="booking-pay-recipient-row">
              <span className="booking-pay-recipient-label">Account</span>
              <span
                className="booking-pay-recipient-value"
                style={{ fontFamily: 'inherit', fontSize: 12 }}
              >
                Same {method === 'gcash' ? 'GCash' : 'Maya'} they paid with
              </span>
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
                ₱{amount.toLocaleString('en-PH')}
              </span>
            </div>
          </div>

          <div className="booking-pay-box warn">
            <Icon icon="ph:warning-fill" width={18} style={{ color: 'var(--warning-text)', flexShrink: 0 }} />
            <p className="booking-pay-box-text">
              <strong>{REFUND_PROOF_DEADLINE_HOURS}-hour deadline.</strong> Upload proof before time
              runs out or admin may escalate this case.
            </p>
          </div>

          <div className="booking-pay-box info">
            <Icon icon="ph:shield-check-fill" width={18} style={{ color: 'var(--info-text)', flexShrink: 0 }} />
            <p className="booking-pay-box-text">
              Refunds go <strong>directly to the student</strong>. TutorHire does not hold or process
              payments.
            </p>
          </div>

          <button type="button" className="booking-pay-terms-link" onClick={() => setPolicyOpen(true)}>
            <Icon icon="ph:scroll" width={13} />
            Read full tutor refund policy
          </button>
        </aside>
      </div>

      <LegalPolicyModal kind={policyOpen ? 'tutor-refund' : null} onClose={() => setPolicyOpen(false)} />
    </form>
  )
}

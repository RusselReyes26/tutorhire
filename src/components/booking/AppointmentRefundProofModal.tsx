import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AppointmentRefundProofPanel } from '@/components/booking/AppointmentRefundProofPanel'
import { usePortalShellTheme } from '@/hooks/usePortalShellTheme'
import type { Appointment } from '@/types/appointment'
import '@/styles/booking-payment.css'

interface AppointmentRefundProofModalProps {
  open: boolean
  appointment: Appointment
  tutorId: string
  onClose: () => void
  onSubmitted: () => void
}

function readActiveShellClass(): string {
  if (document.querySelector('.student-shell')) return 'student-shell'
  if (document.querySelector('.parent-shell')) return 'parent-shell'
  if (document.querySelector('.tutor-shell')) return 'tutor-shell'
  return 'tutor-shell'
}

export function AppointmentRefundProofModal({
  open,
  appointment,
  tutorId,
  onClose,
  onSubmitted,
}: AppointmentRefundProofModalProps) {
  const theme = usePortalShellTheme(open)
  const [shellClass, setShellClass] = useState('tutor-shell')

  useEffect(() => {
    if (open) setShellClass(readActiveShellClass())
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className={`booking-payment-modal-backdrop ${shellClass}`}
      data-theme={theme}
      role="presentation"
      onClick={onClose}
    >
      <div
        className="booking-payment-modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-refund-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="booking-payment-modal-header">
          <h2 id="booking-refund-modal-title" className="booking-payment-modal-title">
            Submit refund proof
          </h2>
          <button
            type="button"
            className="booking-payment-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            <Icon icon="ph:x" width={18} />
          </button>
        </div>

        <AppointmentRefundProofPanel
          appointment={appointment}
          tutorId={tutorId}
          onUpdated={onSubmitted}
          onClose={onClose}
        />
      </div>
    </div>,
    document.body,
  )
}

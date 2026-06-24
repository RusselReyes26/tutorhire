import { Icon } from '@iconify/react'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  listRefundableAppointmentsForAdmin,
  markAppointmentRefunded,
} from '@/services/appointmentPayments'
import type { Appointment } from '@/types/appointment'
import { paymentStatusLabel } from '@/utils/bookingPayment'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

export function AdminBookingRefundsPanel() {
  const { profile } = useAuth()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refundingId, setRefundingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setAppointments(await listRefundableAppointmentsForAdmin())
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleRefund(appointment: Appointment) {
    if (!profile) return
    const ok = window.confirm(
      `Mark deposit refund for ${appointment.studentName} → ${appointment.tutorName}? Use this for tutor no-show cases.`,
    )
    if (!ok) return

    setRefundingId(appointment.id)
    try {
      await markAppointmentRefunded(appointment.id, profile.uid)
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setRefundingId(null)
    }
  }

  const refundable = appointments.filter((a) => a.paymentStatus !== 'refunded')

  return (
    <div className="glass-card" style={{ padding: 22, marginTop: 20 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon icon="ph:hand-coins" style={{ color: '#f59e0b', fontSize: 18 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
              Booking deposit refunds
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
              Tutor no-show — mark refund after verifying GCash/Maya return
            </div>
          </div>
        </div>
        <button type="button" className="btn-ghost" onClick={load} disabled={loading}>
          <Icon icon="ph:arrows-clockwise" width={14} />
          Refresh
        </button>
      </div>

      {error && (
        <p style={{ fontSize: 12, color: 'var(--danger-text)', marginBottom: 12 }}>{error}</p>
      )}

      {loading && (
        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Loading paid bookings...</p>
      )}

      {!loading && refundable.length === 0 && (
        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          No paid bookings awaiting refund action.
        </p>
      )}

      {!loading && refundable.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {refundable.slice(0, 8).map((appointment) => (
            <div
              key={appointment.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '12px 14px',
                borderRadius: 10,
                border: '1px solid var(--border-subtle)',
                background: 'var(--bg-hover)',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {appointment.studentName} · {appointment.subject}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                  {appointment.tutorName} · {paymentStatusLabel(appointment.paymentStatus)} · ₱
                  {appointment.amountRequiredNow}
                </div>
              </div>
              <button
                type="button"
                className="btn-primary"
                style={{ fontSize: 11, padding: '6px 12px' }}
                disabled={refundingId === appointment.id}
                onClick={() => handleRefund(appointment)}
              >
                {refundingId === appointment.id ? 'Saving...' : 'Mark refunded'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

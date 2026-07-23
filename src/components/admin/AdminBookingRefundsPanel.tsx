import { Icon } from '@iconify/react'
import { useCallback, useEffect, useState } from 'react'
import { AdminApplySuspensionModal } from '@/components/admin/AdminApplySuspensionModal'
import { ProofPreviewButton } from '@/components/media/ProofPreviewButton'
import { useAuth } from '@/context/AuthContext'
import {
  dismissAppointmentRefundEscalation,
  listAdminRefundEscalations,
  markAppointmentRefunded,
} from '@/services/appointmentPayments'
import { getTutorProfile } from '@/services/tutors'
import { getUserProfile } from '@/services/users'
import type { AppUser } from '@/types'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import { paymentStatusLabel } from '@/utils/bookingPayment'
import { refundAmountLabel, refundStatusLabel } from '@/utils/refundFlow'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/admin-reports.css'
import '@/styles/reports.css'

type ConfirmAction = 'refund' | 'dismiss'

export function AdminBookingRefundsPanel() {
  const { profile } = useAuth()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actingId, setActingId] = useState<string | null>(null)
  const [confirmTarget, setConfirmTarget] = useState<Appointment | null>(null)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>('refund')
  const [suspendUser, setSuspendUser] = useState<AppUser | null>(null)
  const [suspendTutor, setSuspendTutor] = useState<TutorProfile | undefined>(undefined)
  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null)

  const showToast = useCallback((message: string, icon = 'ph:check-circle') => {
    setToast({ message, icon })
    window.setTimeout(() => setToast(null), 3200)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setAppointments(await listAdminRefundEscalations())
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  function openConfirm(appointment: Appointment, action: ConfirmAction) {
    setConfirmAction(action)
    setConfirmTarget(appointment)
  }

  function closeConfirmModal() {
    if (actingId) return
    setConfirmTarget(null)
  }

  async function confirmActionSubmit() {
    if (!profile || !confirmTarget) return

    setActingId(confirmTarget.id)
    setError('')
    try {
      if (confirmAction === 'refund') {
        await markAppointmentRefunded(confirmTarget.id, profile.uid)
        showToast('Refund marked complete.', 'ph:check-circle')
      } else {
        await dismissAppointmentRefundEscalation(confirmTarget.id, profile.uid)
        showToast('Refund dispute dismissed.', 'ph:x-circle')
      }
      setConfirmTarget(null)
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActingId(null)
    }
  }

  async function openSuspendTutor(appointment: Appointment) {
    setError('')
    setActingId(appointment.id)
    try {
      const [user, tutor] = await Promise.all([
        getUserProfile(appointment.tutorId),
        getTutorProfile(appointment.tutorId),
      ])
      if (!user) throw new Error('Tutor account not found.')
      setSuspendUser(user)
      setSuspendTutor(tutor ?? undefined)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActingId(null)
    }
  }

  const acting = actingId !== null

  return (
    <>
      <div className="admin-reports-refunds-card">
        <div className="admin-reports-queue-toolbar">
          <div className="admin-reports-queue-toolbar-title">
            <Icon icon="ph:shield-warning" style={{ color: '#f43f5e' }} />
            Refund escalations
            <span className="admin-reports-queue-count">{appointments.length}</span>
          </div>
          <button type="button" className="btn-ghost" onClick={() => void load()} disabled={loading}>
            <Icon icon="ph:arrows-clockwise" width={14} />
            Refresh
          </button>
        </div>

        <div className="admin-reports-refunds-body">
          <p className="admin-reports-refunds-intro">
            Overdue or disputed booking refunds only — routine refunds are confirmed by students in
            Appointments. Use Mark refunded when money was returned, Dismiss dispute when no refund is
            owed, or Suspend tutor for non-compliance.
          </p>

          {error && <p className="admin-reports-error">{error}</p>}
          {toast && (
            <p className="admin-reports-refunds-toast">
              <Icon icon={toast.icon} width={14} />
              {toast.message}
            </p>
          )}

          {loading && (
            <p className="admin-reports-refunds-empty">Loading escalations...</p>
          )}

          {!loading && appointments.length === 0 && (
            <p className="admin-reports-refunds-empty">
              No overdue or disputed refunds. Tutors and students are handling refunds in the app.
            </p>
          )}

          {!loading && appointments.length > 0 && (
            <div className="admin-reports-refunds-list">
              {appointments.slice(0, 12).map((appointment) => (
                <div key={appointment.id} className="admin-reports-refunds-row">
                  <div className="admin-reports-refunds-row-main">
                    <div className="admin-reports-refunds-row-title">
                      {appointment.studentName} · {appointment.subject}
                    </div>
                    <div className="admin-reports-refunds-row-meta">
                      Tutor: {appointment.tutorName} ·{' '}
                      {appointment.refundStatus ? refundStatusLabel(appointment.refundStatus) : '—'} ·{' '}
                      {refundAmountLabel(appointment)} · {paymentStatusLabel(appointment.paymentStatus)}
                    </div>
                    {appointment.refundDisputeNote && (
                      <div className="admin-reports-refunds-row-note">
                        Student note: {appointment.refundDisputeNote}
                      </div>
                    )}
                    {appointment.refundProofUrl && (
                      <ProofPreviewButton
                        url={appointment.refundProofUrl}
                        className="admin-reports-refunds-proof"
                        label="View tutor refund proof"
                        alt="Tutor refund proof"
                        icon="ph:receipt"
                      />
                    )}
                  </div>
                  <div className="admin-reports-refunds-actions">
                    <button
                      type="button"
                      className="admin-reports-btn-dismiss"
                      disabled={acting}
                      onClick={() => openConfirm(appointment, 'dismiss')}
                    >
                      Dismiss dispute
                    </button>
                    <button
                      type="button"
                      className="admin-reports-btn-resolve"
                      disabled={acting}
                      onClick={() => openConfirm(appointment, 'refund')}
                    >
                      Mark refunded
                    </button>
                    <button
                      type="button"
                      className="admin-reports-btn-dismiss danger"
                      disabled={acting}
                      onClick={() => void openSuspendTutor(appointment)}
                    >
                      Suspend tutor
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        className={`admin-reports-modal-overlay${confirmTarget ? ' open' : ''}`}
        role="presentation"
        onClick={closeConfirmModal}
      >
        {confirmTarget && (
          <div
            className="admin-reports-modal"
            role="dialog"
            aria-labelledby="refund-confirm-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-reports-modal-header">
              <h3 id="refund-confirm-title">
                {confirmAction === 'refund'
                  ? 'Admin: mark refund complete'
                  : 'Admin: dismiss refund dispute'}
              </h3>
              <button
                type="button"
                className="report-modal-close"
                onClick={closeConfirmModal}
                disabled={acting}
                aria-label="Close"
              >
                <Icon icon="ph:x" width={16} />
              </button>
            </div>

            <div className="admin-reports-modal-body">
              <div className="admin-refund-confirm-summary">
                <span className="admin-refund-confirm-icon" aria-hidden>
                  <Icon
                    icon={confirmAction === 'refund' ? 'ph:check-circle' : 'ph:x-circle'}
                    width={22}
                    style={{ color: confirmAction === 'refund' ? '#10b981' : '#f43f5e' }}
                  />
                </span>
                <div>
                  <div className="admin-refund-confirm-student">
                    {confirmTarget.studentName}
                    <span className="admin-refund-confirm-arrow">→</span>
                    {confirmTarget.tutorName}
                  </div>
                  <div className="admin-refund-confirm-meta">
                    {confirmTarget.refundStatus && refundStatusLabel(confirmTarget.refundStatus)} ·{' '}
                    {refundAmountLabel(confirmTarget)}
                  </div>
                </div>
              </div>

              <div className="admin-refund-confirm-notice">
                <Icon icon="ph:warning-circle" width={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <p>
                  {confirmAction === 'refund'
                    ? 'Use this when you have verified compensation was sent. Payment is marked refunded and the case leaves the escalation queue.'
                    : 'Use this when no refund is owed (valid proof, student error, or case closed without payment change). Payment stays as-is and the case leaves the queue. Students cannot re-request on this booking.'}
                </p>
              </div>
            </div>

            <div className="admin-reports-modal-footer">
              <button
                type="button"
                className="admin-reports-btn-dismiss"
                onClick={closeConfirmModal}
                disabled={acting}
              >
                Cancel
              </button>
              <button
                type="button"
                className={
                  confirmAction === 'refund'
                    ? 'admin-reports-btn-resolve admin-refund-confirm-submit'
                    : 'admin-reports-btn-dismiss danger admin-refund-confirm-submit'
                }
                onClick={() => void confirmActionSubmit()}
                disabled={acting}
              >
                {acting
                  ? 'Saving…'
                  : confirmAction === 'refund'
                    ? 'Confirm refund'
                    : 'Dismiss dispute'}
              </button>
            </div>
          </div>
        )}
      </div>

      {suspendUser && (
        <AdminApplySuspensionModal
          user={suspendUser}
          tutor={suspendTutor}
          onClose={() => {
            setSuspendUser(null)
            setSuspendTutor(undefined)
          }}
          onApplied={() => {
            showToast(`${suspendUser.displayName} suspended.`, 'ph:prohibit')
            void load()
          }}
          showToast={showToast}
        />
      )}
    </>
  )
}

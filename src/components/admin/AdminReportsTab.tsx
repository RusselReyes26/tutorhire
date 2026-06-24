import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { shellClasses } from '@/types/ui'
import { listOpenReportsForAdmin, updateUserReportStatus } from '@/services/userReports'
import { getCredentialFileViewUrl } from '@/services/storage'
import { PLATFORM_SUPPORT_USER_ID } from '@/constants/supportTickets'
import type { UserReport } from '@/types/userReport'
import { REPORT_CATEGORY_LABELS, REPORT_STATUS_LABELS } from '@/types/userReport'
import { isSupportTicket, reportSubjectLabel } from '@/utils/reportDisplay'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/reports.css'

function contextLabel(report: UserReport): string {
  if (report.contextType === 'support') return 'Help Center ticket'
  if (report.contextType === 'conversation' && report.conversationId) {
    return `Conversation · ${report.conversationId}`
  }
  if (report.contextType === 'appointment' && report.appointmentId) {
    return `Appointment · ${report.appointmentId}`
  }
  return 'Profile'
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', gap: 12, fontSize: 13 }}>
      <dt style={{ width: 120, flexShrink: 0, color: 'var(--text-faint)' }}>{label}</dt>
      <dd style={{ color: 'var(--text-secondary)', wordBreak: 'break-word' }}>{value}</dd>
    </div>
  )
}

interface AdminReportsTabProps {
  onQueueChanged?: () => void
}

export function AdminReportsTab({ onQueueChanged }: AdminReportsTabProps) {
  const { profile } = useAuth()
  const shell = shellClasses('admin')
  const [reports, setReports] = useState<UserReport[]>([])
  const [selected, setSelected] = useState<UserReport | null>(null)
  const [adminNote, setAdminNote] = useState('')
  const [unverifyTutor, setUnverifyTutor] = useState(false)
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await listOpenReportsForAdmin()
      setReports(data)
      if (selected && !data.some((item) => item.id === selected.id)) {
        setSelected(null)
      }
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    setAdminNote(selected?.adminNote ?? '')
    setUnverifyTutor(false)
  }, [selected])

  async function handleAction(status: UserReport['status']) {
    if (!profile || !selected) return
    setActing(true)
    setError('')
    try {
      await updateUserReportStatus(selected, profile.uid, {
        status,
        adminNote,
        unverifyTutor:
          unverifyTutor &&
          selected.reportedUserRole === 'tutor' &&
          !isSupportTicket(selected),
      })
      setMessage(
        status === 'in_review'
          ? 'Report marked in review.'
          : status === 'resolved'
            ? 'Report resolved and reporter notified.'
            : 'Report dismissed and reporter notified.',
      )
      setSelected(null)
      setAdminNote('')
      setUnverifyTutor(false)
      await load()
      onQueueChanged?.()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  return (
    <section>
      <AdminPageHeader
        badge="Admin Control Panel"
        title="Reports"
        subtitle="User reports and moderation queue"
      />

      {message && (
        <p className="mt-2 text-sm" style={{ color: '#10b981' }}>
          {message}
        </p>
      )}
      {error && (
        <p className="mt-2 text-sm" style={{ color: '#f43f5e' }}>
          {error}
        </p>
      )}

      {loading ? (
        <LoadingSpinner label="Loading reports..." />
      ) : reports.length === 0 ? (
        <div className="section-card admin-placeholder-panel mt-4">
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No open reports in the queue.</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <ul className="space-y-3">
            {reports.map((report) => (
              <li key={report.id}>
                <button
                  type="button"
                  onClick={() => setSelected(report)}
                  className={`section-card w-full p-4 text-left transition${selected?.id === report.id ? ' ring-1 ring-cyan-500/40' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {reportSubjectLabel(report)}
                      </p>
                      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                        Reported by {report.reporterName} ({report.reporterRole})
                      </p>
                    </div>
                    <span className={`admin-report-status ${report.status}`}>
                      {REPORT_STATUS_LABELS[report.status]}
                    </span>
                  </div>
                  <p className="mt-2 text-xs" style={{ color: 'var(--text-faint)' }}>
                    {REPORT_CATEGORY_LABELS[report.category]} · {contextLabel(report)}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-ghost)' }}>
                    {new Date(report.createdAt).toLocaleString('en-PH')}
                  </p>
                </button>
              </li>
            ))}
          </ul>

          {selected && (
            <div className={shell.panel}>
              <h4 className="admin-detail-section-title">Report details</h4>
              <dl className="mt-4 space-y-2">
                <Row
                  label={isSupportTicket(selected) ? 'Ticket type' : 'Reported user'}
                  value={
                    isSupportTicket(selected)
                      ? REPORT_CATEGORY_LABELS[selected.category]
                      : `${selected.reportedUserName} (${selected.reportedUserRole})`
                  }
                />
                <Row label="Reporter" value={`${selected.reporterName} (${selected.reporterRole})`} />
                <Row label="Category" value={REPORT_CATEGORY_LABELS[selected.category]} />
                <Row label="Context" value={contextLabel(selected)} />
                <Row label="Status" value={REPORT_STATUS_LABELS[selected.status]} />
              </dl>

              <p className="mt-4 text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {selected.description}
              </p>

              {selected.attachmentUrl && (
                <div className="mt-4">
                  <a
                    href={getCredentialFileViewUrl(
                      selected.attachmentUrl,
                      selected.attachmentMimeType ?? 'application/octet-stream',
                      selected.attachmentFileName,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm"
                    style={{ color: '#06b6d4' }}
                  >
                    <Icon icon="ph:paperclip" style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    View attachment{selected.attachmentFileName ? `: ${selected.attachmentFileName}` : ''}
                  </a>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {!isSupportTicket(selected) && (
                  <>
                    <Link
                      to={`/admin?tab=users&search=${encodeURIComponent(selected.reportedUserName)}`}
                      className="btn-ghost"
                    >
                      <Icon icon="ph:user" width={14} />
                      View in Users
                    </Link>
                    {selected.reportedUserRole === 'tutor' && (
                      <Link to={`/tutors/${selected.reportedUserId}`} className="btn-ghost" target="_blank">
                        <Icon icon="ph:user-circle" width={14} />
                        Public profile
                      </Link>
                    )}
                  </>
                )}
                {isSupportTicket(selected) && (
                  <Link
                    to={`/admin?tab=users&search=${encodeURIComponent(selected.reporterName)}`}
                    className="btn-ghost"
                  >
                    <Icon icon="ph:user" width={14} />
                    View reporter
                  </Link>
                )}
              </div>

              <div className="mt-6 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                <label className={shell.label}>Internal note</label>
                <textarea
                  rows={3}
                  value={adminNote}
                  onChange={(event) => setAdminNote(event.target.value)}
                  placeholder="Notes for admin records (not shown to reporter)..."
                  className={shell.textarea}
                />

                {selected.reportedUserRole === 'tutor' &&
                  !isSupportTicket(selected) &&
                  selected.reportedUserId !== PLATFORM_SUPPORT_USER_ID &&
                  selected.status !== 'resolved' && (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      marginTop: 12,
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={unverifyTutor}
                      onChange={(event) => setUnverifyTutor(event.target.checked)}
                    />
                    Unverify tutor when resolving
                  </label>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {selected.status === 'pending' && (
                    <button
                      type="button"
                      disabled={acting}
                      onClick={() => void handleAction('in_review')}
                      className="btn-ghost"
                    >
                      Mark in review
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => void handleAction('resolved')}
                    className="btn-primary"
                    style={{ background: '#16a34a' }}
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => void handleAction('dismissed')}
                    className="rounded-lg border border-red-400/40 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-60"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

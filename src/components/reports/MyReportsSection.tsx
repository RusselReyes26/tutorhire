import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { SettingsSection } from '@/components/settings/SettingParts'
import { listReportsByReporter } from '@/services/userReports'
import type { UserReport } from '@/types/userReport'
import { REPORT_CATEGORY_LABELS, REPORT_STATUS_LABELS } from '@/types/userReport'
import { reportSubjectLabel, isSupportTicket } from '@/utils/reportDisplay'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/reports.css'

interface MyReportsSectionProps {
  reporterId: string
}

export function MyReportsSection({ reporterId }: MyReportsSectionProps) {
  const [reports, setReports] = useState<UserReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void listReportsByReporter(reporterId)
      .then((data) => {
        if (!cancelled) setReports(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getFirebaseErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reporterId])

  return (
    <SettingsSection title="Safety" icon="ph:shield-warning" iconColor="#f43f5e">
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>My reports</div>
        <p style={{ fontSize: 12, color: 'var(--text-faint)', lineHeight: 1.5 }}>
          Track reports you submitted. Admin notes are not shown here — you will be notified when a report is resolved.
        </p>
      </div>

      {loading && <LoadingSpinner label="Loading reports..." size="sm" />}
      {error && <p style={{ fontSize: 12, color: 'var(--danger-text, #f43f5e)' }}>{error}</p>}

      {!loading && !error && reports.length === 0 && (
        <div style={{ textAlign: 'center', padding: '20px 12px', fontSize: 12, color: 'var(--text-faint)' }}>
          <Icon icon="ph:flag" style={{ fontSize: 28, display: 'block', margin: '0 auto 8px', opacity: 0.5 }} />
          No reports submitted yet.
        </div>
      )}

      {!loading && reports.length > 0 && (
        <div className="my-reports-list">
          {reports.map((report) => (
            <div key={report.id} className="my-report-item">
              <div className="my-report-item-header">
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                    {reportSubjectLabel(report)}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                    {isSupportTicket(report) ? 'Support ticket' : REPORT_CATEGORY_LABELS[report.category]}
                    {' · '}
                    {new Date(report.createdAt).toLocaleDateString('en-PH', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </div>
                </div>
                <span className={`my-report-status ${report.status}`}>{REPORT_STATUS_LABELS[report.status]}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>{report.description}</p>
            </div>
          ))}
        </div>
      )}
    </SettingsSection>
  )
}

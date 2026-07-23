import type { UserReport } from '@/types/userReport'
import {
  parseReporterAdminNote,
  reporterOutcomeSectionLabel,
} from '@/utils/reportDisplay'

interface ReporterOutcomeBoxProps {
  report: UserReport
}

export function ReporterOutcomeBox({ report }: ReporterOutcomeBoxProps) {
  if (!report.adminNote?.trim()) return null

  const { action, message, details } = parseReporterAdminNote(report.adminNote)
  const sectionLabel = reporterOutcomeSectionLabel(report.status)

  return (
    <div className={`my-report-outcome ${report.status}`}>
      <p className="my-report-outcome-section">{sectionLabel}</p>

      {action && <p className="my-report-outcome-action">{action}</p>}

      {message && <p className="my-report-outcome-message">{message}</p>}

      {!action && !message && (
        <p className="my-report-outcome-message">{report.adminNote}</p>
      )}

      {details.length > 0 && (
        <ul className="my-report-outcome-details">
          {details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}

      {report.reviewedAt && (
        <p className="my-report-outcome-meta">
          Reviewed{' '}
          {new Date(report.reviewedAt).toLocaleDateString('en-PH', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </p>
      )}
    </div>
  )
}

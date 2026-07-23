import type { UserReport } from '@/types/userReport'
import { REPORT_CATEGORY_LABELS } from '@/types/userReport'

export function isSupportTicket(report: UserReport): boolean {
  return report.contextType === 'support'
}

export function reportSubjectLabel(report: UserReport): string {
  return REPORT_CATEGORY_LABELS[report.category] ?? report.category
}

export function reportTargetLine(report: UserReport): string {
  if (isSupportTicket(report)) return report.reporterName
  return report.reportedUserName
}

export function hasReporterOutcome(report: UserReport): boolean {
  return (
    (report.status === 'resolved' || report.status === 'dismissed') &&
    Boolean(report.adminNote?.trim())
  )
}

export interface ParsedReporterOutcome {
  action?: string
  message?: string
  details: string[]
}

/** Split stored adminNote into a title (action) and body (message) for reporter UI. */
export function parseReporterAdminNote(note: string): ParsedReporterOutcome {
  let remaining = note.trim()
  let action: string | undefined
  const details: string[] = []

  const actionMatch = remaining.match(/^Action:\s*(.+?)\.\s*/i)
  if (actionMatch) {
    action = actionMatch[1].trim()
    remaining = remaining.slice(actionMatch[0].length).trim()
  }

  const detailPatterns = [
    /^Tutor verification removed\.\s*/i,
    /^Tutor suspended:\s*.+?\.\s*/i,
    /^Student booking ban:\s*.+?\.\s*/i,
    /^Dismissed without additional notes\.\s*/i,
  ]

  let changed = true
  while (changed) {
    changed = false
    for (const pattern of detailPatterns) {
      const match = remaining.match(pattern)
      if (match) {
        details.push(match[0].trim())
        remaining = remaining.slice(match[0].length).trim()
        changed = true
        break
      }
    }
  }

  const message = remaining || undefined
  return { action, message, details }
}

export function reporterOutcomeSectionLabel(status: UserReport['status']): string {
  return status === 'dismissed' ? 'Case closed' : 'Resolution update'
}

import type { UserReport } from '@/types/userReport'
import { REPORT_CATEGORY_LABELS } from '@/types/userReport'

export function isSupportTicket(report: UserReport): boolean {
  return report.contextType === 'support'
}

export function reportSubjectLabel(report: UserReport): string {
  if (isSupportTicket(report)) {
    return REPORT_CATEGORY_LABELS[report.category]
  }
  return report.reportedUserName
}

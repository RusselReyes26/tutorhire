import type { ReportCategory, UserReport, UserReportStatus } from '@/types/userReport'
import { REPORT_CATEGORY_LABELS } from '@/types/userReport'

export type ReportSeverity = 'critical' | 'high' | 'medium' | 'low'

export type ReportStatusFilter =
  | 'all'
  | 'pending'
  | 'in_review'
  | 'history'
  | 'resolved'
  | 'dismissed'

export const REPORT_STATUS_FILTER_OPTIONS: { value: ReportStatusFilter; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_review', label: 'In review' },
  { value: 'history', label: 'History' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
]

export const REPORT_SEVERITY_FILTER_OPTIONS: { value: ReportSeverity | 'all'; label: string }[] = [
  { value: 'all', label: 'All Severity' },
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

export const ADMIN_REPORT_CATEGORY_ORDER: ReportCategory[] = [
  'harassment',
  'fraud',
  'false_credentials',
  'misinformation',
  'no_show',
  'spam',
  'account_deletion',
  'payment_issue',
  'platform_issue',
  'other',
]

export const RESOLVE_ACTION_OPTIONS = [
  { value: 'warning', label: 'Issued Warning' },
  { value: 'suspension', label: 'Temporary suspension' },
  { value: 'content_removed', label: 'Content Removed' },
  { value: 'profile_updated', label: 'Profile Updated' },
  { value: 'other', label: 'Other' },
] as const

export type ResolveActionValue = (typeof RESOLVE_ACTION_OPTIONS)[number]['value']

const SEVERITY_BY_CATEGORY: Record<ReportCategory, ReportSeverity> = {
  harassment: 'high',
  fraud: 'critical',
  false_credentials: 'high',
  misinformation: 'medium',
  no_show: 'medium',
  spam: 'low',
  account_deletion: 'medium',
  payment_issue: 'medium',
  platform_issue: 'low',
  other: 'low',
}

const CATEGORY_ICON: Record<ReportCategory, string> = {
  harassment: 'ph:flag-banner',
  fraud: 'ph:warning-circle',
  false_credentials: 'ph:seal-warning',
  misinformation: 'ph:megaphone-simple',
  no_show: 'ph:clock-countdown',
  spam: 'ph:speaker-high',
  account_deletion: 'ph:user-minus',
  payment_issue: 'ph:wallet',
  platform_issue: 'ph:gear-six',
  other: 'ph:dots-three-circle',
}

const CATEGORY_COLOR: Record<ReportCategory, string> = {
  harassment: '#f59e0b',
  fraud: '#f43f5e',
  false_credentials: '#f43f5e',
  misinformation: '#f59e0b',
  no_show: '#06b6d4',
  spam: '#8b5cf6',
  account_deletion: '#06b6d4',
  payment_issue: '#f59e0b',
  platform_issue: '#71717a',
  other: '#71717a',
}

const SEVERITY_COLOR: Record<ReportSeverity, string> = {
  critical: '#f43f5e',
  high: '#f59e0b',
  medium: '#06b6d4',
  low: '#71717a',
}

const REPORTER_ICON: Record<string, string> = {
  parent: 'ph:users-three',
  student: 'ph:graduation-cap',
  tutor: 'ph:chalkboard-teacher',
  admin: 'ph:shield-check',
}

const REPORTER_COLOR: Record<string, string> = {
  parent: '#06b6d4',
  student: '#8b5cf6',
  tutor: '#10b981',
  admin: '#f59e0b',
}

export function deriveReportSeverity(category: ReportCategory): ReportSeverity {
  return SEVERITY_BY_CATEGORY[category] ?? 'low'
}

export function getReportSeverityColor(severity: ReportSeverity): string {
  return SEVERITY_COLOR[severity]
}

export function getReportCategoryIcon(category: ReportCategory): string {
  return CATEGORY_ICON[category] ?? 'ph:flag'
}

export function getReportCategoryColor(category: ReportCategory): string {
  return CATEGORY_COLOR[category] ?? '#71717a'
}

export function getReporterIcon(role: string): string {
  return REPORTER_ICON[role] ?? 'ph:flag'
}

export function getReporterColor(role: string): string {
  return REPORTER_COLOR[role] ?? '#71717a'
}

export function getReportCategoryShortLabel(category: ReportCategory): string {
  const full = REPORT_CATEGORY_LABELS[category] ?? category
  if (full.length <= 18) return full
  const short: Partial<Record<ReportCategory, string>> = {
    harassment: 'Harassment',
    false_credentials: 'False credentials',
    account_deletion: 'Account deletion',
    payment_issue: 'Payment issue',
    platform_issue: 'Platform issue',
  }
  return short[category] ?? full.split(' / ')[0] ?? full
}

export function matchesReportStatusFilter(
  status: UserReportStatus,
  filter: ReportStatusFilter,
): boolean {
  if (filter === 'all') return true
  if (filter === 'history') return status === 'resolved' || status === 'dismissed'
  return status === filter
}

export interface AdminReportFilters {
  search: string
  category: ReportCategory | 'all'
  severity: ReportSeverity | 'all'
  status: ReportStatusFilter
}

export function filterAdminReports(reports: UserReport[], filters: AdminReportFilters): UserReport[] {
  const search = filters.search.trim().toLowerCase()

  return reports.filter((report) => {
    if (filters.category !== 'all' && report.category !== filters.category) return false
    if (
      filters.severity !== 'all' &&
      deriveReportSeverity(report.category) !== filters.severity
    ) {
      return false
    }
    if (!matchesReportStatusFilter(report.status, filters.status)) return false

    if (search) {
      const haystack = [
        report.id,
        report.description,
        report.reporterName,
        report.reportedUserName,
        REPORT_CATEGORY_LABELS[report.category],
        report.conversationId ?? '',
        report.appointmentId ?? '',
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(search)) return false
    }

    return true
  })
}

export interface AdminReportStats {
  total: number
  open: number
  critical: number
  resolved: number
  handled: number
  avgResolutionLabel: string
}

export function buildAdminReportStats(reports: UserReport[]): AdminReportStats {
  const open = reports.filter((r) => r.status === 'pending' || r.status === 'in_review').length
  const resolved = reports.filter((r) => r.status === 'resolved').length
  const dismissed = reports.filter((r) => r.status === 'dismissed').length
  const critical = reports.filter((r) => deriveReportSeverity(r.category) === 'critical').length

  const resolutionDurations = reports
    .filter((r) => (r.status === 'resolved' || r.status === 'dismissed') && r.reviewedAt)
    .map((r) => new Date(r.reviewedAt!).getTime() - new Date(r.createdAt).getTime())
    .filter((ms) => ms >= 0)

  let avgResolutionLabel = '—'
  if (resolutionDurations.length > 0) {
    const avgMs =
      resolutionDurations.reduce((sum, ms) => sum + ms, 0) / resolutionDurations.length
    const hours = avgMs / (1000 * 60 * 60)
    if (hours < 1) {
      avgResolutionLabel = `${Math.max(1, Math.round(avgMs / (1000 * 60)))} min`
    } else if (hours < 48) {
      avgResolutionLabel = `${hours.toFixed(1)} hrs`
    } else {
      avgResolutionLabel = `${(hours / 24).toFixed(1)} days`
    }
  }

  return {
    total: reports.length,
    open,
    critical,
    resolved,
    handled: resolved + dismissed,
    avgResolutionLabel,
  }
}

export interface ReportTrendPoint {
  label: string
  count: number
}

export function buildReportTrendPoints(reports: UserReport[], days = 14): ReportTrendPoint[] {
  const points: ReportTrendPoint[] = []
  const now = new Date()
  now.setHours(0, 0, 0, 0)

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const day = new Date(now)
    day.setDate(now.getDate() - offset)
    const next = new Date(day)
    next.setDate(day.getDate() + 1)

    const count = reports.filter((report) => {
      const created = new Date(report.createdAt)
      return created >= day && created < next
    }).length

    points.push({
      label: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      count,
    })
  }

  return points
}

export interface ReportTypeBreakdownItem {
  category: ReportCategory
  count: number
  percent: number
}

export function buildReportTypeBreakdown(reports: UserReport[]): ReportTypeBreakdownItem[] {
  if (reports.length === 0) return []

  const counts = new Map<ReportCategory, number>()
  for (const report of reports) {
    counts.set(report.category, (counts.get(report.category) ?? 0) + 1)
  }

  return ADMIN_REPORT_CATEGORY_ORDER.filter((category) => (counts.get(category) ?? 0) > 0).map(
    (category) => {
      const count = counts.get(category) ?? 0
      return {
        category,
        count,
        percent: Math.round((count / reports.length) * 100),
      }
    },
  )
}

export function composeResolveAdminNote(
  actionLabel: string,
  notes: string,
  unverified: boolean,
): string {
  const parts = [`Action: ${actionLabel}.`]
  if (unverified) parts.push('Tutor verification removed.')
  const trimmed = notes.trim()
  if (trimmed) parts.push(trimmed)
  return parts.join(' ')
}

export function formatReportTimestamp(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

import { Icon } from '@iconify/react'
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type Chart,
} from 'chart.js'
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminBookingRefundsPanel } from '@/components/admin/AdminBookingRefundsPanel'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { useAdminShell } from '@/context/AdminShellContext'
import { PLATFORM_SUPPORT_USER_ID } from '@/constants/supportTickets'
import {
  countResolvedNoShowReportsAgainstUser,
  listAllReportsForAdmin,
  updateUserReportStatus,
  willAutoSuspendForNoShowReportThreshold,
} from '@/services/userReports'
import { NO_SHOW_AUTO_SUSPEND_AFTER_RESOLVED_REPORTS } from '@/constants/adminInternalRules'
import { getCredentialFileViewUrl } from '@/services/storage'
import { getUserProfile } from '@/services/users'
import type { ReportCategory, UserReport } from '@/types/userReport'
import { REPORT_CATEGORY_LABELS, REPORT_STATUS_LABELS } from '@/types/userReport'
import {
  ADMIN_REPORT_CATEGORY_ORDER,
  RESOLVE_ACTION_OPTIONS,
  REPORT_SEVERITY_FILTER_OPTIONS,
  REPORT_STATUS_FILTER_OPTIONS,
  buildAdminReportStats,
  buildReportTrendPoints,
  buildReportTypeBreakdown,
  composeResolveAdminNote,
  deriveReportSeverity,
  filterAdminReports,
  formatReportTimestamp,
  getReportCategoryColor,
  getReportCategoryIcon,
  getReportCategoryShortLabel,
  getReporterColor,
  getReporterIcon,
  getReportSeverityColor,
  type ReportSeverity,
  type ReportStatusFilter,
  type ReportTypeBreakdownItem,
  type ResolveActionValue,
} from '@/utils/adminReportsDisplay'
import { isSupportTicket, reportSubjectLabel, reportTargetLine } from '@/utils/reportDisplay'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { getTutorProfile } from '@/services/tutors'
import { describeNoShowSuspensionForOffense } from '@/utils/noShowSuspension'
import { describeParentSuspensionForOffense } from '@/utils/accountDiscipline'
import { describeStudentNoShowSuspensionForOffense } from '@/utils/studentSuspension'
import { AdminSuspensionPolicyNote } from '@/components/admin/AdminSuspensionPolicyNote'
import '@/styles/admin-reports.css'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  LineController,
  Filler,
  Tooltip,
  Legend,
)

function getChartTheme() {
  const shell = document.querySelector('.admin-shell')
  const s = getComputedStyle(shell ?? document.documentElement)
  const text = s.getPropertyValue('--text-primary').trim()
  return {
    textMuted: s.getPropertyValue('--text-muted').trim(),
    textFaint: s.getPropertyValue('--text-faint').trim(),
    border: s.getPropertyValue('--border-subtle').trim(),
    isDark: text === '#ffffff' || text === 'rgb(255, 255, 255)',
  }
}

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

function isNoShowTutorReport(report: UserReport): boolean {
  return (
    report.category === 'no_show' &&
    report.reportedUserRole === 'tutor' &&
    !isSupportTicket(report) &&
    report.reportedUserId !== PLATFORM_SUPPORT_USER_ID
  )
}

function isNoShowStudentReport(report: UserReport): boolean {
  return (
    report.category === 'no_show' &&
    report.reportedUserRole === 'student' &&
    !isSupportTicket(report) &&
    report.reportedUserId !== PLATFORM_SUPPORT_USER_ID
  )
}

function isNoShowSuspendableReport(report: UserReport): boolean {
  return isNoShowTutorReport(report) || isNoShowStudentReport(report)
}

const SEVERE_REPORT_CATEGORIES: ReportCategory[] = ['harassment', 'fraud', 'false_credentials']

function isReportSuspendable(report: UserReport): boolean {
  if (isSupportTicket(report)) return false
  if (report.reportedUserId === PLATFORM_SUPPORT_USER_ID) return false
  return (
    report.reportedUserRole === 'tutor' ||
    report.reportedUserRole === 'student' ||
    report.reportedUserRole === 'parent'
  )
}

function defaultResolveActionForReport(report: UserReport): ResolveActionValue {
  if (isNoShowSuspendableReport(report)) return 'suspension'
  if (SEVERE_REPORT_CATEGORIES.includes(report.category)) return 'suspension'
  return 'warning'
}

interface ReportEmails {
  reporter?: string
  target?: string
}

interface AdminReportsTabProps {
  onQueueChanged?: () => void
}

const TYPE_BREAKDOWN_PREVIEW = 5

export function AdminReportsTab({ onQueueChanged }: AdminReportsTabProps) {
  const { profile } = useAuth()
  const { theme, showToast } = useAdminShell()
  const [reports, setReports] = useState<UserReport[]>([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<ReportCategory | 'all'>('all')
  const [severityFilter, setSeverityFilter] = useState<ReportSeverity | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [emailCache, setEmailCache] = useState<Record<string, ReportEmails>>({})

  const [resolveReport, setResolveReport] = useState<UserReport | null>(null)
  const [resolveAction, setResolveAction] = useState<ResolveActionValue>('warning')
  const [resolveNotes, setResolveNotes] = useState('')
  const [resolveUnverify, setResolveUnverify] = useState(false)
  const [suspensionPreview, setSuspensionPreview] = useState('')
  const [resolvedNoShowCount, setResolvedNoShowCount] = useState<number | null>(null)

  const [dismissReport, setDismissReport] = useState<UserReport | null>(null)
  const [dismissReason, setDismissReason] = useState('')

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
  const [typeBreakdownOpen, setTypeBreakdownOpen] = useState(false)

  const trendChartRef = useRef<Chart<'line'> | null>(null)
  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await listAllReportsForAdmin()
      setReports(data)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filteredReports = useMemo(
    () =>
      filterAdminReports(reports, {
        search,
        category: categoryFilter,
        severity: severityFilter,
        status: statusFilter,
      }),
    [reports, search, categoryFilter, severityFilter, statusFilter],
  )

  const stats = useMemo(() => buildAdminReportStats(reports), [reports])
  const trendPoints = useMemo(() => buildReportTrendPoints(reports), [reports])
  const typeBreakdown = useMemo(() => buildReportTypeBreakdown(reports), [reports])
  const previewTypeBreakdown = useMemo(
    () => typeBreakdown.slice(0, TYPE_BREAKDOWN_PREVIEW),
    [typeBreakdown],
  )
  const hasMoreTypes = typeBreakdown.length > TYPE_BREAKDOWN_PREVIEW

  useEffect(() => {
    if (!expandedId) return
    const report = reports.find((item) => item.id === expandedId)
    if (!report || emailCache[report.id]) return

    let cancelled = false
    void (async () => {
      const [reporter, target] = await Promise.all([
        getUserProfile(report.reporterId),
        report.reportedUserId === PLATFORM_SUPPORT_USER_ID
          ? Promise.resolve(null)
          : getUserProfile(report.reportedUserId),
      ])
      if (cancelled) return
      setEmailCache((current) => ({
        ...current,
        [report.id]: {
          reporter: reporter?.email,
          target: target?.email,
        },
      }))
    })()

    return () => {
      cancelled = true
    }
  }, [expandedId, reports, emailCache])

  useEffect(() => {
    const canvas = trendCanvasRef.current
    if (!canvas || reports.length === 0) return

    trendChartRef.current?.destroy()
    const tc = getChartTheme()

    const maxTrend = Math.max(...trendPoints.map((point) => point.count), 0)

    trendChartRef.current = new ChartJS(canvas, {
      type: 'line',
      data: {
        labels: trendPoints.map((point) => point.label),
        datasets: [
          {
            label: 'Reports',
            data: trendPoints.map((point) => point.count),
            borderColor: '#06b6d4',
            backgroundColor: 'rgba(6, 182, 212, 0.08)',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#06b6d4',
            pointHoverBorderColor: '#fff',
            pointHoverBorderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: tc.isDark ? 'rgba(9,9,11,.95)' : '#0f172a',
            titleColor: '#fff',
            bodyColor: '#a1a1aa',
            borderColor: 'rgba(255,255,255,.1)',
            borderWidth: 1,
            cornerRadius: 8,
            padding: 10,
            displayColors: false,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tc.textFaint, font: { size: 10 } },
            border: { display: false },
          },
          y: {
            grid: { color: tc.border, drawTicks: false },
            ticks: {
              color: tc.textFaint,
              font: { size: 10 },
              stepSize: 1,
              precision: 0,
              maxTicksLimit: 5,
            },
            border: { display: false },
            beginAtZero: true,
            suggestedMax: Math.max(maxTrend + 1, 3),
          },
        },
        interaction: { intersect: false, mode: 'index' },
      },
    })

    return () => {
      trendChartRef.current?.destroy()
      trendChartRef.current = null
    }
  }, [reports.length, trendPoints, theme])

  function toggleExpanded(id: string) {
    setExpandedId((current) => (current === id ? null : id))
  }

  async function handleMarkInReview(report: UserReport, event: MouseEvent) {
    event.stopPropagation()
    if (!profile || acting) return
    setActing(true)
    setError('')
    try {
      await updateUserReportStatus(report, profile.uid, { status: 'in_review' })
      showToast(`${report.id.slice(0, 8)} marked in review`, 'ph:clock')
      await load()
      onQueueChanged?.()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  function openResolveModal(report: UserReport, event: MouseEvent) {
    event.stopPropagation()
    setResolveReport(report)
    setResolveAction(defaultResolveActionForReport(report))
    setResolveNotes('')
    setResolveUnverify(false)
    setSuspensionPreview('')
    setResolvedNoShowCount(null)
  }

  useEffect(() => {
    if (
      !resolveReport ||
      resolveReport.category !== 'no_show' ||
      !isReportSuspendable(resolveReport)
    ) {
      setResolvedNoShowCount(null)
      return
    }

    let cancelled = false
    void countResolvedNoShowReportsAgainstUser(
      resolveReport.reportedUserId,
      resolveReport.id,
    ).then((count) => {
      if (!cancelled) setResolvedNoShowCount(count)
    })

    return () => {
      cancelled = true
    }
  }, [resolveReport])

  const willAutoSuspendNoShow =
    resolvedNoShowCount !== null &&
    willAutoSuspendForNoShowReportThreshold(resolvedNoShowCount)

  useEffect(() => {
    const needsPreview =
      resolveReport &&
      isReportSuspendable(resolveReport) &&
      (resolveAction === 'suspension' || willAutoSuspendNoShow)

    if (!needsPreview || !resolveReport) {
      setSuspensionPreview('')
      return
    }

    let cancelled = false
    void (async () => {
      if (resolveReport.reportedUserRole === 'tutor') {
        const tutor = await getTutorProfile(resolveReport.reportedUserId)
        if (cancelled) return
        const nextOffense = (tutor?.noShowSuspensionCount ?? 0) + 1
        setSuspensionPreview(describeNoShowSuspensionForOffense(nextOffense, 'tutor'))
        return
      }

      if (resolveReport.reportedUserRole === 'parent') {
        const user = await getUserProfile(resolveReport.reportedUserId)
        if (cancelled) return
        const nextOffense = (user?.noShowSuspensionCount ?? 0) + 1
        setSuspensionPreview(describeParentSuspensionForOffense(nextOffense))
        return
      }

      const user = await getUserProfile(resolveReport.reportedUserId)
      if (cancelled) return
      const nextOffense = (user?.noShowSuspensionCount ?? 0) + 1
      setSuspensionPreview(describeStudentNoShowSuspensionForOffense(nextOffense))
    })()

    return () => {
      cancelled = true
    }
  }, [resolveReport, resolveAction, willAutoSuspendNoShow])

  function openDismissModal(report: UserReport, event: MouseEvent) {
    event.stopPropagation()
    setDismissReport(report)
    setDismissReason('')
  }

  async function confirmResolve() {
    if (!profile || !resolveReport || acting) return
    const actionLabel =
      RESOLVE_ACTION_OPTIONS.find((option) => option.value === resolveAction)?.label ?? 'Other'
    const adminNote = composeResolveAdminNote(actionLabel, resolveNotes, resolveUnverify)

    setActing(true)
    setError('')
    try {
      await updateUserReportStatus(resolveReport, profile.uid, {
        status: 'resolved',
        adminNote,
        unverifyTutor:
          resolveUnverify &&
          resolveReport.reportedUserRole === 'tutor' &&
          !isSupportTicket(resolveReport) &&
          resolveReport.reportedUserId !== PLATFORM_SUPPORT_USER_ID,
        suspendReportedUser:
          resolveAction === 'suspension' && isReportSuspendable(resolveReport),
      })
      const suspendedManually =
        resolveAction === 'suspension' && isReportSuspendable(resolveReport)
      showToast(
        suspendedManually
          ? `Report resolved and ${resolveReport.reportedUserName} was suspended`
          : willAutoSuspendNoShow
            ? `Report resolved — ${resolveReport.reportedUserName} auto-suspended (internal no-show rule)`
            : 'Report resolved and reporter notified',
        'ph:check-circle-fill',
      )
      setResolveReport(null)
      setExpandedId(null)
      await load()
      onQueueChanged?.()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  async function confirmDismiss() {
    if (!profile || !dismissReport || acting) return
    setActing(true)
    setError('')
    try {
      await updateUserReportStatus(dismissReport, profile.uid, {
        status: 'dismissed',
        adminNote: dismissReason.trim() || 'Dismissed without additional notes.',
      })
      showToast('Report dismissed and reporter notified', 'ph:x-circle')
      setDismissReport(null)
      setExpandedId(null)
      await load()
      onQueueChanged?.()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  const categoryFilterOptions = useMemo(
    () => [
      { value: 'all' as const, label: 'All Types' },
      ...ADMIN_REPORT_CATEGORY_ORDER.map((category) => ({
        value: category,
        label: REPORT_CATEGORY_LABELS[category],
      })),
    ],
    [],
  )

  return (
    <section className="admin-reports-page">
      <AdminPageHeader
        badge="Admin Control Panel"
        title="Reports"
        subtitle="User reports, refund escalations, and moderation queue."
        actions={
          <button type="button" className="btn-ghost" onClick={() => void load()} disabled={loading}>
            <Icon icon="ph:arrows-clockwise" width={14} />
            Refresh
          </button>
        }
      />

      <AdminSuspensionPolicyNote />

      {error && (
        <p className="admin-reports-error">{error}</p>
      )}

      {loading ? (
        <LoadingSpinner label="Loading reports..." />
      ) : (
        <>
          <div className="admin-reports-stats-grid">
            <MetricCard
              accent="#f59e0b"
              icon="ph:clock-fill"
              iconColor="#f59e0b"
              label="Open"
              value={String(stats.open)}
              hint="Pending or in review"
              valueColor="var(--warning-text, #f59e0b)"
            />
            <MetricCard
              accent="var(--danger-text, #f43f5e)"
              icon="ph:warning-octagon-fill"
              iconColor="var(--danger-text, #f43f5e)"
              label="Critical"
              value={String(stats.critical)}
              hint="Needs attention"
              valueColor="var(--danger-text, #f43f5e)"
            />
            <MetricCard
              accent="var(--success-text, #10b981)"
              icon="ph:check-circle-fill"
              iconColor="#10b981"
              label="Resolved"
              value={String(stats.resolved)}
              hint={`${stats.handled} handled`}
              valueColor="var(--success-text, #10b981)"
            />
            <MetricCard
              accent="#8b5cf6"
              icon="ph:timer-fill"
              iconColor="#8b5cf6"
              label="Avg resolution"
              value={stats.avgResolutionLabel}
              hint="Time to close"
            />
            <MetricCard
              accent="#06b6d4"
              icon="ph:file-text"
              iconColor="#06b6d4"
              label="Total"
              value={String(stats.total)}
              hint="All reports"
            />
          </div>

          <div className="admin-reports-analytics">
            <div className="admin-reports-chart-card">
              <div className="admin-reports-chart-head">
                <div className="admin-reports-chart-title">
                  <Icon icon="ph:chart-line-up" />
                  Reports over time
                </div>
                <span className="admin-reports-chart-meta">Last 14 days</span>
              </div>
              <div className="admin-reports-chart-wrap">
                {reports.length > 0 ? (
                  <canvas ref={trendCanvasRef} />
                ) : (
                  <EmptyChart message="No reports yet." />
                )}
              </div>
            </div>
            <div className="admin-reports-chart-card admin-reports-chart-card--types">
              <div className="admin-reports-chart-head">
                <div className="admin-reports-chart-title">
                  <Icon icon="ph:chart-bar" />
                  Reports by type
                </div>
                <span className="admin-reports-chart-meta">{reports.length} total</span>
              </div>
              <div className="admin-reports-type-body">
                {typeBreakdown.length > 0 ? (
                  <>
                    <ReportTypeBreakdownList items={previewTypeBreakdown} compact />
                    {hasMoreTypes && (
                      <button
                        type="button"
                        className="admin-reports-see-more"
                        onClick={() => setTypeBreakdownOpen(true)}
                      >
                        See more ({typeBreakdown.length - TYPE_BREAKDOWN_PREVIEW} more)
                      </button>
                    )}
                  </>
                ) : (
                  <EmptyChart message="No category data yet." />
                )}
              </div>
            </div>
          </div>

          <div className="admin-reports-queue-card">
            <div className="admin-reports-queue-toolbar">
              <div className="admin-reports-queue-toolbar-title">
                <Icon icon="ph:list-dashes" />
                Report queue
                <span className="admin-reports-queue-count">
                  {filteredReports.length} of {reports.length}
                </span>
              </div>
              <div className="admin-reports-filter-bar">
                <div className="admin-reports-search">
                  <Icon icon="ph:magnifying-glass" />
                  <input
                    type="search"
                    placeholder="Search..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    aria-label="Search reports"
                  />
                </div>
                <select
                  className="admin-reports-filter-select"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value as ReportCategory | 'all')}
                  aria-label="Filter by type"
                >
                  {categoryFilterOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <select
                  className="admin-reports-filter-select"
                  value={severityFilter}
                  onChange={(event) =>
                    setSeverityFilter(event.target.value as ReportSeverity | 'all')
                  }
                  aria-label="Filter by severity"
                >
                  {REPORT_SEVERITY_FILTER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <select
                  className="admin-reports-filter-select"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value as ReportStatusFilter)}
                  aria-label="Filter by status"
                >
                  {REPORT_STATUS_FILTER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="admin-reports-queue-columns">
              <div />
              <div>Report</div>
              <div className="admin-reports-type-col">Reporter</div>
              <div>Status</div>
              <div />
            </div>

            {filteredReports.length === 0 ? (
              <div className="admin-reports-empty">
                <Icon icon="ph:magnifying-glass" />
                <p>No reports match your filters</p>
              </div>
            ) : (
              filteredReports.map((report) => {
                const expanded = expandedId === report.id
                const severity = deriveReportSeverity(report.category)
                const emails = emailCache[report.id]
                const canAct =
                  report.status === 'pending' || report.status === 'in_review'

                return (
                  <div key={report.id}>
                    <div
                      className="admin-reports-row"
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleExpanded(report.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          toggleExpanded(report.id)
                        }
                      }}
                    >
                      <div>
                        <div
                          className="admin-reports-severity-dot"
                          style={{ background: getReportSeverityColor(severity) }}
                        />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="admin-reports-row-title">
                          <span
                            className="admin-reports-category-chip"
                            style={{
                              color: getReportCategoryColor(report.category),
                              background: `color-mix(in srgb, ${getReportCategoryColor(report.category)} 12%, transparent)`,
                              borderColor: `color-mix(in srgb, ${getReportCategoryColor(report.category)} 24%, transparent)`,
                            }}
                          >
                            <Icon icon={getReportCategoryIcon(report.category)} />
                            {getReportCategoryShortLabel(report.category)}
                          </span>
                          <span className="admin-reports-row-subject">{reportSubjectLabel(report)}</span>
                        </div>
                        <div className="admin-reports-row-meta">
                          <span>{reportTargetLine(report)}</span>
                          <span>·</span>
                          <span>{formatReportTimestamp(report.createdAt)}</span>
                        </div>
                      </div>
                      <div className="admin-reports-type-col">
                        <div className="admin-reports-reporter">
                          <Icon
                            icon={getReporterIcon(report.reporterRole)}
                            style={{ color: getReporterColor(report.reporterRole) }}
                          />
                          <span>{report.reporterName}</span>
                        </div>
                      </div>
                      <div>
                        <span className={`admin-reports-status-pill ${report.status}`}>
                          {REPORT_STATUS_LABELS[report.status]}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon
                          icon={expanded ? 'ph:caret-up' : 'ph:caret-down'}
                          style={{ color: 'var(--text-ghost)', fontSize: 14 }}
                        />
                      </div>
                    </div>

                    <div className={`admin-reports-detail${expanded ? ' open' : ''}`}>
                      {expanded && (
                        <div className="admin-reports-detail-grid">
                          <div>
                            <div className="admin-reports-section-label">Details</div>
                            <div style={{ marginBottom: 14 }}>
                              <div style={{ fontSize: 11, color: 'var(--text-ghost)', marginBottom: 3 }}>Description</div>
                              <div style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.6 }}>
                                {report.description}
                              </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                              <div>
                                <div style={{ fontSize: 11, color: 'var(--text-ghost)', marginBottom: 3 }}>Reporter</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <Icon
                                    icon={getReporterIcon(report.reporterRole)}
                                    style={{ color: getReporterColor(report.reporterRole), fontSize: 13 }}
                                  />
                                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>
                                    {report.reporterName}
                                  </span>
                                </div>
                                <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 1 }}>
                                  {emails?.reporter ?? 'Loading email…'}
                                </div>
                              </div>
                              <div>
                                <div style={{ fontSize: 11, color: 'var(--text-ghost)', marginBottom: 3 }}>
                                  {isSupportTicket(report) ? 'Ticket' : 'Target'}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>
                                  {isSupportTicket(report) ? 'TutorHire Support' : report.reportedUserName}
                                </div>
                                <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 1 }}>
                                  {isSupportTicket(report)
                                    ? contextLabel(report)
                                    : emails?.target ?? (report.reportedUserId === PLATFORM_SUPPORT_USER_ID ? '—' : 'Loading email…')}
                                  {!isSupportTicket(report) && ` · ${report.reportedUserRole}`}
                                </div>
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: 16, fontSize: 11, color: 'var(--text-faint)', flexWrap: 'wrap' }}>
                              <span>Submitted: {formatReportTimestamp(report.createdAt)}</span>
                              <span>
                                Severity:{' '}
                                <span style={{ color: getReportSeverityColor(severity), fontWeight: 600, textTransform: 'capitalize' }}>
                                  {severity}
                                </span>
                              </span>
                              <span>{contextLabel(report)}</span>
                            </div>

                            {report.status === 'resolved' && report.adminNote && (
                              <div className="admin-reports-outcome resolved">
                                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--success-text)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <Icon icon="ph:check-circle-fill" style={{ fontSize: 14 }} />
                                  Resolved
                                </div>
                                {report.adminNote}
                                {report.reviewedAt && (
                                  <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 6 }}>
                                    {formatReportTimestamp(report.reviewedAt)}
                                  </div>
                                )}
                              </div>
                            )}

                            {report.status === 'dismissed' && report.adminNote && (
                              <div className="admin-reports-outcome dismissed">
                                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-ghost)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <Icon icon="ph:x-circle" style={{ fontSize: 14 }} />
                                  Dismissed
                                </div>
                                {report.adminNote}
                              </div>
                            )}

                            <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                              {!isSupportTicket(report) && (
                                <>
                                  <Link
                                    to={`/admin?tab=users&search=${encodeURIComponent(report.reportedUserName)}`}
                                    className="btn-ghost"
                                    onClick={(event) => event.stopPropagation()}
                                  >
                                    <Icon icon="ph:user" width={14} />
                                    View in Users
                                  </Link>
                                  {report.reportedUserRole === 'tutor' && (
                                    <Link
                                      to={`/tutors/${report.reportedUserId}`}
                                      className="btn-ghost"
                                      target="_blank"
                                      onClick={(event) => event.stopPropagation()}
                                    >
                                      <Icon icon="ph:user-circle" width={14} />
                                      Public profile
                                    </Link>
                                  )}
                                </>
                              )}
                            </div>
                          </div>

                          <div>
                            <div className="admin-reports-section-label">Evidence</div>
                            {report.attachmentUrl ? (
                              <img
                                className="admin-reports-thumb"
                                src={getCredentialFileViewUrl(
                                  report.attachmentUrl,
                                  report.attachmentMimeType ?? 'image/jpeg',
                                  report.attachmentFileName,
                                )}
                                alt="Report attachment"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  setLightboxUrl(
                                    getCredentialFileViewUrl(
                                      report.attachmentUrl!,
                                      report.attachmentMimeType ?? 'image/jpeg',
                                      report.attachmentFileName,
                                    ),
                                  )
                                }}
                              />
                            ) : (
                              <div className="admin-reports-evidence-empty">
                                <Icon icon="ph:image-broken" style={{ fontSize: 24, color: 'var(--text-ghost)' }} />
                                <div style={{ fontSize: 11, color: 'var(--text-ghost)', marginTop: 6 }}>
                                  No evidence attached
                                </div>
                              </div>
                            )}

                            {canAct && (
                              <div className="admin-reports-actions-col">
                                {report.status === 'pending' && (
                                  <button
                                    type="button"
                                    className="btn-ghost"
                                    disabled={acting}
                                    onClick={(event) => void handleMarkInReview(report, event)}
                                  >
                                    <Icon icon="ph:clock" width={14} />
                                    Mark in review
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="admin-reports-btn-resolve"
                                  disabled={acting}
                                  onClick={(event) => openResolveModal(report, event)}
                                >
                                  <Icon icon="ph:check-circle" width={14} />
                                  Resolve
                                </button>
                                <button
                                  type="button"
                                  className="admin-reports-btn-dismiss danger"
                                  disabled={acting}
                                  onClick={(event) => openDismissModal(report, event)}
                                >
                                  <Icon icon="ph:x-circle" width={14} />
                                  Dismiss
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </>
      )}

      <AdminBookingRefundsPanel />

      <div
        className={`admin-reports-modal-overlay${typeBreakdownOpen ? ' open' : ''}`}
        role="presentation"
        onClick={() => setTypeBreakdownOpen(false)}
      >
        {typeBreakdownOpen && (
          <div
            className="admin-reports-modal admin-reports-type-modal"
            role="dialog"
            aria-labelledby="type-breakdown-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-reports-modal-header">
              <h3 id="type-breakdown-title">Reports by type</h3>
              <button
                type="button"
                className="report-modal-close"
                onClick={() => setTypeBreakdownOpen(false)}
                aria-label="Close"
              >
                <Icon icon="ph:x" width={16} />
              </button>
            </div>
            <div className="admin-reports-modal-body">
              <ReportTypeBreakdownList items={typeBreakdown} />
            </div>
          </div>
        )}
      </div>

      <div
        className={`admin-reports-lightbox${lightboxUrl ? ' open' : ''}`}
        role="presentation"
        onClick={() => setLightboxUrl(null)}
      >
        {lightboxUrl && <img src={lightboxUrl} alt="Evidence preview" />}
      </div>

      <div
        className={`admin-reports-modal-overlay${resolveReport ? ' open' : ''}`}
        role="presentation"
        onClick={() => !acting && setResolveReport(null)}
      >
        {resolveReport && (
          <div
            className="admin-reports-modal"
            role="dialog"
            aria-labelledby="resolve-report-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-reports-modal-header">
              <h3 id="resolve-report-title">Resolve {resolveReport.id.slice(0, 12)}</h3>
              <button type="button" className="report-modal-close" onClick={() => setResolveReport(null)} aria-label="Close">
                <Icon icon="ph:x" width={16} />
              </button>
            </div>
            <div className="admin-reports-modal-body">
              <div className="admin-reports-form-group">
                <label className="admin-reports-form-label" htmlFor="resolve-action">
                  Action taken
                </label>
                <select
                  id="resolve-action"
                  className="admin-reports-form-select"
                  value={resolveAction}
                  onChange={(event) => setResolveAction(event.target.value as ResolveActionValue)}
                >
                  {RESOLVE_ACTION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              {willAutoSuspendNoShow && isReportSuspendable(resolveReport) && (
                <div
                  className="admin-refund-confirm-notice"
                  style={{ marginBottom: 14, borderColor: 'rgba(245, 158, 11, 0.45)' }}
                >
                  <Icon icon="ph:lightning" width={18} style={{ flexShrink: 0, marginTop: 1 }} />
                  <p>
                    <strong>Internal rule:</strong> Resolving this will be the{' '}
                    <strong>{resolvedNoShowCount! + 1}</strong>
                    {resolvedNoShowCount! + 1 === 3 ? 'rd' : 'th'} resolved no-show against{' '}
                    <strong>{resolveReport.reportedUserName}</strong> (threshold:{' '}
                    {NO_SHOW_AUTO_SUSPEND_AFTER_RESOLVED_REPORTS}). Suspension will apply automatically
                    {resolveAction !== 'suspension'
                      ? ` even if you choose “${
                          RESOLVE_ACTION_OPTIONS.find((o) => o.value === resolveAction)?.label ??
                          'this action'
                        }”`
                      : ''}
                    {suspensionPreview ? ` — ${suspensionPreview}` : ' (loading…)'}.
                  </p>
                </div>
              )}
              {resolveAction === 'suspension' &&
                isReportSuspendable(resolveReport) &&
                !willAutoSuspendNoShow && (
                <div className="admin-refund-confirm-notice" style={{ marginBottom: 14 }}>
                  <Icon icon="ph:pause-circle" width={18} style={{ flexShrink: 0, marginTop: 1 }} />
                  <p>
                    <strong>{resolveReport.reportedUserName}</strong> will receive a temporary suspension
                    {suspensionPreview ? ` (${suspensionPreview})` : ' (loading…)'}.
                    {resolveReport.reportedUserRole === 'tutor'
                      ? ' They will be hidden from Find Tutors until the period ends.'
                      : resolveReport.reportedUserRole === 'parent'
                        ? ' They cannot book for linked children until the period ends.'
                        : ' They cannot book new sessions until the period ends.'}{' '}
                    Escalation: 3 → 7 → 14 days; tutors lose verification on the 3rd offense.
                  </p>
                </div>
              )}
              {resolveAction === 'suspension' && !isReportSuspendable(resolveReport) && (
                <p style={{ fontSize: 12, color: 'var(--warning-text, #f59e0b)', marginBottom: 14 }}>
                  Suspension applies to student, tutor, and parent accounts on user reports. Support tickets
                  cannot be suspended — choose another action.
                </p>
              )}
              <div className="admin-reports-form-group">
                <label className="admin-reports-form-label" htmlFor="resolve-notes">
                  Notes
                </label>
                <textarea
                  id="resolve-notes"
                  className="admin-reports-form-textarea"
                  value={resolveNotes}
                  onChange={(event) => setResolveNotes(event.target.value)}
                  placeholder="Describe the resolution..."
                />
              </div>
              {resolveReport.reportedUserRole === 'tutor' &&
                !isSupportTicket(resolveReport) &&
                resolveReport.reportedUserId !== PLATFORM_SUPPORT_USER_ID && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={resolveUnverify}
                      onChange={(event) => setResolveUnverify(event.target.checked)}
                    />
                    Unverify tutor when resolving
                  </label>
                )}
            </div>
            <div className="admin-reports-modal-footer">
              <button type="button" className="admin-reports-btn-dismiss" onClick={() => setResolveReport(null)} disabled={acting}>
                Cancel
              </button>
              <button type="button" className="admin-reports-btn-resolve" onClick={() => void confirmResolve()} disabled={acting}>
                Resolve
              </button>
            </div>
          </div>
        )}
      </div>

      <div
        className={`admin-reports-modal-overlay${dismissReport ? ' open' : ''}`}
        role="presentation"
        onClick={() => !acting && setDismissReport(null)}
      >
        {dismissReport && (
          <div
            className="admin-reports-modal"
            role="dialog"
            aria-labelledby="dismiss-report-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-reports-modal-header">
              <h3 id="dismiss-report-title">Dismiss Report</h3>
              <button type="button" className="report-modal-close" onClick={() => setDismissReport(null)} aria-label="Close">
                <Icon icon="ph:x" width={16} />
              </button>
            </div>
            <div className="admin-reports-modal-body">
              <p style={{ fontSize: 13, color: 'var(--text-tertiary)', marginBottom: 16 }}>
                You are dismissing <strong style={{ color: 'var(--text-primary)' }}>{dismissReport.id.slice(0, 12)}</strong>.
                The reporter will be notified.
              </p>
              <div className="admin-reports-form-group">
                <label className="admin-reports-form-label" htmlFor="dismiss-reason">
                  Reason for dismissal
                </label>
                <textarea
                  id="dismiss-reason"
                  className="admin-reports-form-textarea"
                  value={dismissReason}
                  onChange={(event) => setDismissReason(event.target.value)}
                  placeholder="Explain why this report is being dismissed..."
                />
              </div>
            </div>
            <div className="admin-reports-modal-footer">
              <button type="button" className="admin-reports-btn-dismiss" onClick={() => setDismissReport(null)} disabled={acting}>
                Cancel
              </button>
              <button
                type="button"
                className="admin-reports-btn-dismiss danger"
                onClick={() => void confirmDismiss()}
                disabled={acting}
              >
                Dismiss report
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function ReportTypeBreakdownList({
  items,
  compact = false,
}: {
  items: ReportTypeBreakdownItem[]
  compact?: boolean
}) {
  return (
    <div className={`admin-reports-type-list${compact ? ' admin-reports-type-list--compact' : ''}`}>
      {items.map((item) => (
        <div key={item.category} className="admin-reports-type-row">
          <div className="admin-reports-type-row-top">
            <div className="admin-reports-type-label">
              <span
                className="admin-reports-type-swatch"
                style={{ background: getReportCategoryColor(item.category) }}
              />
              <span>{getReportCategoryShortLabel(item.category)}</span>
            </div>
            <span className="admin-reports-type-count">
              {item.count}
              <span>({item.percent}%)</span>
            </span>
          </div>
          <div className="admin-reports-bar-track">
            <div
              className="admin-reports-bar-fill"
              style={{
                width: `${item.percent}%`,
                background: getReportCategoryColor(item.category),
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

function MetricCard({
  accent,
  icon,
  iconColor,
  label,
  value,
  hint,
  valueColor,
}: {
  accent: string
  icon: string
  iconColor: string
  label: string
  value: string
  hint: string
  valueColor?: string
}) {
  return (
    <div className="admin-reports-metric-card">
      <div className="admin-reports-metric-accent" style={{ background: accent }} />
      <div className="admin-reports-metric-top">
        <div className="admin-reports-metric-icon" style={{ color: iconColor }}>
          <Icon icon={icon} />
        </div>
        <span className="admin-reports-metric-label">{label}</span>
      </div>
      <div className="admin-reports-metric-value" style={{ color: valueColor }}>
        {value}
      </div>
      <div className="admin-reports-metric-hint">{hint}</div>
    </div>
  )
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="admin-reports-chart-empty">
      {message}
    </div>
  )
}

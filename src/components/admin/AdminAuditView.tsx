import { Icon } from '@iconify/react'
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
  type Chart,
} from 'chart.js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePortalShellTheme } from '@/hooks/usePortalShellTheme'
import { useSearchParams } from 'react-router-dom'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAdminShell } from '@/context/AdminShellContext'
import { fetchAdminAuditSources } from '@/services/adminAudit'
import {
  AUDIT_ACTION_TYPES,
  AUDIT_SEVERITY_DEFINITIONS,
  AUDIT_SEVERITY_LEVELS,
  buildAdminAuditActionCounts,
  buildAdminAuditAdminActivity,
  buildAdminAuditEntries,
  buildAdminAuditHourlyActivity,
  buildAdminAuditSummary,
  filterAdminAuditEntries,
  getAuditActionColor,
  getAuditActionIcon,
  getAuditCategoryLabel,
  getAuditSeverityStyles,
  listAuditAdminOptions,
  type AdminAuditEntry,
  type AuditActionCategory,
  type AuditSeverity,
} from '@/utils/adminAuditDisplay'
import '@/styles/admin-audit.css'

ChartJS.register(CategoryScale, LinearScale, BarElement, BarController, Tooltip, Legend)

function getChartTheme() {
  const shell = document.querySelector('.admin-shell')
  const s = getComputedStyle(shell ?? document.documentElement)
  const text = s.getPropertyValue('--text-primary').trim()
  return {
    textFaint: s.getPropertyValue('--text-faint').trim(),
    border: s.getPropertyValue('--border-subtle').trim(),
    isDark: text === '#ffffff' || text === 'rgb(255, 255, 255)',
  }
}

const SEVERITY_POPOVER_WIDTH = 280

function computeSeverityPopoverPosition(button: HTMLButtonElement) {
  const rect = button.getBoundingClientRect()
  const left = Math.max(
    12,
    Math.min(rect.right - SEVERITY_POPOVER_WIDTH, window.innerWidth - SEVERITY_POPOVER_WIDTH - 12),
  )
  const top = rect.bottom + 8
  const caretLeft = Math.min(
    Math.max(16, rect.right - left - 10),
    SEVERITY_POPOVER_WIDTH - 16,
  )
  return { top, left, caretLeft }
}

function AuditSeverityInfoButton() {
  const [open, setOpen] = useState(false)
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number; caretLeft: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const theme = usePortalShellTheme(open)

  const close = useCallback(() => {
    setOpen(false)
    setPopoverPos(null)
  }, [])

  const toggle = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation()
      if (open) {
        close()
        return
      }
      if (!buttonRef.current) return
      setPopoverPos(computeSeverityPopoverPosition(buttonRef.current))
      setOpen(true)
    },
    [close, open],
  )

  useEffect(() => {
    if (!open) return

    function syncPosition() {
      const button = buttonRef.current
      if (!button) {
        close()
        return
      }
      const rect = button.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        close()
        return
      }
      setPopoverPos(computeSeverityPopoverPosition(button))
    }

    syncPosition()
    window.addEventListener('scroll', syncPosition, true)
    window.addEventListener('resize', syncPosition)

    const handlePointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target)) return
      if (popoverRef.current?.contains(target)) return
      close()
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('keydown', handleKey)

    return () => {
      window.removeEventListener('scroll', syncPosition, true)
      window.removeEventListener('resize', syncPosition)
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [close, open])

  const popover =
    open && popoverPos
      ? createPortal(
          <div className="admin-audit-severity-popover-portal admin-shell" data-theme={theme}>
            <div
              ref={popoverRef}
              className="admin-audit-severity-popover"
              role="dialog"
              aria-label="Severity definitions"
              style={{
                top: popoverPos.top,
                left: popoverPos.left,
                '--severity-popover-caret': `${popoverPos.caretLeft}px`,
              } as React.CSSProperties}
            >
              <div className="admin-audit-severity-popover-title">Severity levels</div>
              <p className="admin-audit-severity-popover-intro">
                Each audit event is tagged by impact. Use these levels when filtering the log.
              </p>
              {AUDIT_SEVERITY_DEFINITIONS.map((definition) => {
                const styles = getAuditSeverityStyles(definition.level)
                return (
                  <div key={definition.level} className="admin-audit-severity-def">
                    <span
                      className="admin-audit-severity-def-badge"
                      style={{
                        color: styles.color,
                        background: styles.background,
                        border: `1px solid ${styles.border}`,
                      }}
                    >
                      {definition.label}
                    </span>
                    <p>{definition.description}</p>
                    <p className="admin-audit-severity-def-examples">e.g. {definition.examples}</p>
                  </div>
                )
              })}
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="admin-audit-severity-info-btn"
        onClick={toggle}
        onMouseDown={(event) => event.stopPropagation()}
        aria-expanded={open}
        aria-label="Severity level definitions"
        title="What do severity levels mean?"
      >
        <Icon icon="ph:info-bold" style={{ fontSize: 13 }} />
      </button>
      {popover}
    </>
  )
}

function AuditLogRow({
  entry,
  expanded,
  onToggle,
}: {
  entry: AdminAuditEntry
  expanded: boolean
  onToggle: () => void
}) {
  const actionColor = getAuditActionColor(entry.action)
  const severityStyles = getAuditSeverityStyles(entry.severity)

  return (
    <>
      <div className="admin-audit-log-row" onClick={onToggle}>
        <div>
          <div
            className="admin-audit-log-icon"
            style={{ background: `${actionColor}18` }}
          >
            <Icon icon={getAuditActionIcon(entry.action)} style={{ color: actionColor, fontSize: 14 }} />
          </div>
        </div>
        <div>
          <div className="font-mono" style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-tertiary)' }}>
            {entry.timestampLabel}
          </div>
          <div className="font-mono" style={{ fontSize: 10, color: 'var(--text-ghost)' }}>
            {entry.id}
          </div>
        </div>
        <div className="admin-audit-col-admin" style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <div
            className="admin-audit-admin-avatar"
            style={{ width: 24, height: 24, fontSize: 8, background: entry.adminGradient }}
          >
            {entry.adminInitials}
          </div>
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {entry.adminName}
          </span>
        </div>
        <div className="admin-audit-col-action" style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--text-secondary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {entry.actionLabel}
          </div>
          <div
            style={{
              fontSize: 11,
              color: 'var(--text-faint)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {entry.target}
          </div>
        </div>
        <div className="admin-audit-col-severity">
          <span
            className="admin-audit-severity-badge"
            style={{
              background: severityStyles.background,
              color: severityStyles.color,
              border: `1px solid ${severityStyles.border}`,
            }}
          >
            {entry.severity}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon icon={expanded ? 'ph:caret-up' : 'ph:caret-down'} style={{ fontSize: 14, color: 'var(--text-ghost)' }} />
        </div>
      </div>
      <div className={`admin-audit-log-detail${expanded ? ' open' : ''}`}>
        <div style={{ marginBottom: 14 }}>
          <div className="admin-audit-detail-label">Description</div>
          <div style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.6 }}>{entry.detail}</div>
        </div>
        <div className="admin-audit-detail-grid">
          <div className="admin-audit-detail-card">
            <div className="admin-audit-detail-label">Action Type</div>
            <div style={{ fontSize: 12, color: actionColor, fontWeight: 500 }}>{entry.action}</div>
          </div>
          <div className="admin-audit-detail-card">
            <div className="admin-audit-detail-label">Reference</div>
            <div className="font-mono" style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>
              {entry.referenceId}
            </div>
          </div>
          <div className="admin-audit-detail-card">
            <div className="admin-audit-detail-label">Admin</div>
            <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{entry.adminName}</div>
          </div>
          <div className="admin-audit-detail-card">
            <div className="admin-audit-detail-label">Category</div>
            <div style={{ fontSize: 12, color: 'var(--text-tertiary)', textTransform: 'capitalize' }}>
              {getAuditCategoryLabel(entry.actionCategory)}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export function AdminAuditView() {
  const { showToast, theme } = useAdminShell()
  const [searchParams, setSearchParams] = useSearchParams()
  const searchQuery = searchParams.get('q') ?? ''
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [entries, setEntries] = useState<AdminAuditEntry[]>([])
  const [actionFilter, setActionFilter] = useState<AuditActionCategory>('all')
  const [severityFilter, setSeverityFilter] = useState<'all' | AuditSeverity>('all')
  const [adminFilter, setAdminFilter] = useState('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const chartRef = useRef<HTMLCanvasElement>(null)
  const chartInstance = useRef<Chart<'bar'> | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const sources = await fetchAdminAuditSources()
      setEntries(buildAdminAuditEntries(sources))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit log')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const filteredEntries = useMemo(
    () =>
      filterAdminAuditEntries(entries, {
        query: searchQuery,
        actionCategory: actionFilter,
        severity: severityFilter,
        adminId: adminFilter,
      }),
    [entries, searchQuery, actionFilter, severityFilter, adminFilter],
  )

  const summary = useMemo(() => buildAdminAuditSummary(entries), [entries])
  const actionCounts = useMemo(() => buildAdminAuditActionCounts(entries), [entries])
  const adminActivity = useMemo(() => buildAdminAuditAdminActivity(entries), [entries])
  const hourlyActivity = useMemo(() => buildAdminAuditHourlyActivity(entries), [entries])
  const adminOptions = useMemo(() => listAuditAdminOptions(entries), [entries])
  const maxActionCount = Math.max(...actionCounts.map((item) => item.count), 1)

  useEffect(() => {
    chartInstance.current?.destroy()
    chartInstance.current = null

    const canvas = chartRef.current
    if (!canvas) return

    const tc = getChartTheme()
    const { labels, counts } = hourlyActivity

    chartInstance.current = new ChartJS(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Events',
            data: counts,
            backgroundColor: counts.map((value) =>
              value >= 3
                ? 'rgba(6,182,212,0.6)'
                : value >= 1
                  ? 'rgba(6,182,212,0.35)'
                  : 'rgba(6,182,212,0.15)',
            ),
            hoverBackgroundColor: 'rgba(6,182,212,0.7)',
            borderRadius: 4,
            borderSkipped: false,
            barPercentage: 0.65,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: tc.isDark ? 'rgba(12,12,14,.95)' : 'rgba(255,255,255,.96)',
            titleFont: { family: 'Inter', size: 12, weight: 'bold' },
            bodyFont: { family: 'JetBrains Mono', size: 11 },
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => ` ${ctx.parsed.y ?? 0} events`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              font: { family: 'Inter', size: 10, weight: 'normal' },
              color: tc.textFaint,
              maxRotation: 0,
              autoSkip: true,
              maxTicksLimit: 12,
            },
            border: { display: false },
          },
          y: {
            grid: { color: tc.border, display: true },
            ticks: {
              font: { family: 'JetBrains Mono', size: 10 },
              color: tc.textFaint,
              stepSize: 1,
            },
            border: { display: false },
            beginAtZero: true,
          },
        },
      },
    })

    return () => {
      chartInstance.current?.destroy()
      chartInstance.current = null
    }
  }, [hourlyActivity, theme])

  function resetFilters() {
    setActionFilter('all')
    setSeverityFilter('all')
    setAdminFilter('all')
    const next = new URLSearchParams(searchParams)
    next.set('tab', 'audit')
    next.delete('q')
    setSearchParams(next, { replace: true })
    setExpandedId(null)
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading audit log..." size="sm" variant="admin" />
      </div>
    )
  }

  return (
    <>
      <AdminPageHeader
        title="Audit Log"
        subtitle="Administrative actions recorded from platform activity"
        titleInfo={{
          title: 'Admin audit trail',
          description:
            'Most entries are rebuilt from reviews, moderation, refunds, and announcements. Destructive actions such as assignment deletions are stored in a durable audit event log so they remain visible after the source record is gone.',
        }}
        actions={
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              void loadData()
              showToast('Refreshing audit log...', 'ph:arrows-clockwise')
            }}
          >
            <Icon icon="ph:arrows-clockwise" style={{ fontSize: 14 }} />
            Refresh
          </button>
        }
      />

      {error && (
        <p className="admin-analytics-error" role="alert">
          {error}
        </p>
      )}

      <div className="admin-audit-metrics admin-fade-in admin-fd2">
        <div className="admin-audit-metric">
          <div className="admin-audit-metric-accent" style={{ background: '#06b6d4' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(6,182,212,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon icon="ph:scroll-fill" style={{ color: '#06b6d4', fontSize: 18 }} />
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Events</span>
          </div>
          <div className="font-mono" style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)' }}>
            {summary.totalEvents.toLocaleString('en-PH')}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4 }}>All time</div>
        </div>

        <div className="admin-audit-metric">
          <div className="admin-audit-metric-accent" style={{ background: '#10b981' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16,185,129,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon icon="ph:clock-fill" style={{ color: '#10b981', fontSize: 18 }} />
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Today</span>
          </div>
          <div className="font-mono" style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)' }}>
            {summary.todayEvents}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4 }}>
            {new Date().toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        </div>

        <div className="admin-audit-metric">
          <div className="admin-audit-metric-accent" style={{ background: '#f59e0b' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(245,158,11,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon icon="ph:warning-fill" style={{ color: '#f59e0b', fontSize: 18 }} />
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>High Severity</span>
          </div>
          <div className="font-mono" style={{ fontSize: 26, fontWeight: 700, color: 'var(--warning-text)' }}>
            {summary.highSeverityCount}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4 }}>All time</div>
        </div>

        <div className="admin-audit-metric">
          <div className="admin-audit-metric-accent" style={{ background: '#8b5cf6' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(139,92,246,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon icon="ph:activity" style={{ color: '#8b5cf6', fontSize: 18 }} />
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Last 24 Hours</span>
          </div>
          <div className="font-mono" style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)' }}>
            {summary.last24HoursCount}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4 }}>Recent admin activity</div>
        </div>
      </div>

      <div className="admin-audit-filters admin-fade-in admin-fd4">
        <select
          className="admin-audit-filter-select"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value as AuditActionCategory)}
        >
          {AUDIT_ACTION_TYPES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          className="admin-audit-filter-select"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'all' | AuditSeverity)}
        >
          {AUDIT_SEVERITY_LEVELS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          className="admin-audit-filter-select"
          value={adminFilter}
          onChange={(e) => setAdminFilter(e.target.value)}
        >
          <option value="all">All Admins</option>
          {adminOptions.map((admin) => (
            <option key={admin.id} value={admin.id}>
              {admin.name}
            </option>
          ))}
        </select>
        <div style={{ flex: 1, minWidth: 12 }} />
        <div className="admin-audit-filters-hint">
          <Icon icon="ph:info" style={{ fontSize: 13 }} />
          Click any row to expand details
        </div>
      </div>

      <div className="section-card admin-audit-log-panel admin-fade-in admin-fd5">
        <div className="admin-audit-log-panel-header">
          <div className="admin-audit-log-panel-title">
            <Icon icon="ph:list-dashes" style={{ color: '#06b6d4', fontSize: 16 }} />
            Log Entries
          </div>
          <span className="admin-audit-log-panel-count">
            {filteredEntries.length} of {entries.length} entries
          </span>
        </div>

        {entries.length > 0 && (
          <div className="admin-audit-log-header">
            <div />
            <div>Timestamp</div>
            <div className="admin-audit-col-admin">Admin</div>
            <div className="admin-audit-col-action">Action / Target</div>
            <div className="admin-audit-col-severity admin-audit-col-severity-header">
              <span>Severity</span>
              <AuditSeverityInfoButton />
            </div>
            <div />
          </div>
        )}

        {filteredEntries.length === 0 ? (
          <div className="admin-audit-empty">
            <div className="admin-audit-empty-icon">
              <Icon icon="ph:magnifying-glass" style={{ fontSize: 24, color: 'var(--text-ghost)' }} />
            </div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
              {entries.length === 0 ? 'No audit events yet' : 'No matching entries'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
              {entries.length === 0
                ? 'Admin actions will appear here as verifications, reports, and refunds are processed.'
                : 'Try adjusting your filters or search query.'}
            </div>
            {(searchQuery || actionFilter !== 'all' || severityFilter !== 'all' || adminFilter !== 'all') && (
              <button type="button" className="btn-ghost" onClick={resetFilters} style={{ fontSize: 12 }}>
                <Icon icon="ph:x" style={{ fontSize: 12 }} />
                Reset filters
              </button>
            )}
          </div>
        ) : (
          filteredEntries.map((entry) => (
            <AuditLogRow
              key={entry.id}
              entry={entry}
              expanded={expandedId === entry.id}
              onToggle={() => setExpandedId((current) => (current === entry.id ? null : entry.id))}
            />
          ))
        )}
      </div>

      <div className="admin-audit-chart-grid admin-fade-in admin-fd6">
        <div className="section-card admin-audit-chart-card admin-audit-chart-card--timeline">
          <div className="section-header">
            <span className="section-title">
              <Icon icon="ph:chart-bar" style={{ color: '#06b6d4', fontSize: 16 }} />
              Activity Timeline
            </span>
          </div>
          <div className="admin-audit-section-body">
            <p className="admin-audit-chart-subtitle">Admin events per hour today</p>
            <div className="admin-audit-chart-wrap">
              <canvas ref={chartRef} />
            </div>
          </div>
        </div>

        <div className="admin-audit-chart-sidebar">
          <div className="section-card admin-audit-chart-card">
            <div className="section-header">
              <span className="section-title">
                <Icon icon="ph:tag" style={{ color: '#8b5cf6', fontSize: 16 }} />
                By Action Type
              </span>
            </div>
            <div className="admin-audit-section-body admin-audit-action-list">
              {actionCounts.length === 0 ? (
                <div className="admin-audit-empty admin-audit-empty--compact">
                  <p>No admin actions recorded yet.</p>
                </div>
              ) : (
                actionCounts.map((item) => (
                  <div key={item.label} className="admin-audit-action-row">
                    <div className="admin-audit-action-dot" style={{ background: item.color }} />
                    <span className="admin-audit-action-label">{item.label}</span>
                    <div className="admin-audit-action-bar-track">
                      <div
                        className="admin-audit-action-bar-fill"
                        style={{ width: `${(item.count / maxActionCount) * 100}%`, background: item.color }}
                      />
                    </div>
                    <span className="admin-audit-action-count">{item.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="section-card admin-audit-chart-card admin-audit-active-card">
            <div className="section-header">
              <span className="section-title">
                <Icon icon="ph:users" style={{ color: '#f59e0b', fontSize: 16 }} />
                Active Admins (Last 24h)
              </span>
            </div>
            <div className="admin-audit-section-body">
              {adminActivity.length === 0 ? (
                <div className="admin-audit-empty admin-audit-empty--compact">
                  <p>No admin activity in the last 24 hours.</p>
                </div>
              ) : (
                <div className="admin-audit-admin-chips">
                  {adminActivity.map((admin) => (
                    <div key={admin.adminId} className="admin-audit-admin-chip">
                      <div className="admin-audit-admin-avatar" style={{ background: admin.gradient }}>
                        {admin.initials}
                      </div>
                      <div>
                        <div className="admin-audit-admin-chip-name">{admin.adminName}</div>
                        <div className="admin-audit-admin-chip-meta">{admin.count} actions</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

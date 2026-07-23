import { Icon } from '@iconify/react'
import {
  ArcElement,
  CategoryScale,
  Chart as ChartJS,
  DoughnutController,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type Chart,
} from 'chart.js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAdminShell } from '@/context/AdminShellContext'
import { getAllApplications, listAllAppointmentsForAdmin } from '@/services/admin'
import type { Appointment } from '@/types/appointment'
import type { VerificationApplication } from '@/types/verification'
import { formatAdminPeso } from '@/utils/adminAnalyticsDisplay'
import {
  buildAdminRevenueSummary,
  buildAdminRevenueTransactions,
  buildMonthlyVerificationPoints,
  buildTutorEarningsRows,
  filterAdminRevenueTransactions,
  type AdminRevenueTab,
  type AdminRevenueTransaction,
} from '@/utils/adminRevenueDisplay'
import '@/styles/admin-revenue.css'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  LineController,
  Filler,
  ArcElement,
  DoughnutController,
  Tooltip,
  Legend,
)

function getChartTheme() {
  const shell = document.querySelector('.admin-shell')
  const s = getComputedStyle(shell ?? document.documentElement)
  const text = s.getPropertyValue('--text-primary').trim()
  return {
    text,
    textMuted: s.getPropertyValue('--text-muted').trim(),
    textFaint: s.getPropertyValue('--text-faint').trim(),
    border: s.getPropertyValue('--border-subtle').trim(),
    isDark: text === '#ffffff' || text === 'rgb(255, 255, 255)',
  }
}

function TransactionRow({ txn }: { txn: AdminRevenueTransaction }) {
  const isRefund = txn.status === 'refunded'
  const isPending = txn.status === 'pending'
  const iconBg = isRefund
    ? 'var(--danger-bg)'
    : isPending
      ? 'var(--warn-bg)'
      : txn.kind === 'verification'
        ? 'rgba(139,92,246,.08)'
        : 'var(--success-bg)'
  const iconColor = isRefund
    ? 'var(--danger-text)'
    : isPending
      ? 'var(--warn-text)'
      : txn.kind === 'verification'
        ? '#8b5cf6'
        : 'var(--success-text)'
  const icon = isRefund
    ? 'ph:arrow-counter-clockwise'
    : txn.kind === 'verification'
      ? 'ph:seal-check'
      : isPending
        ? 'ph:clock'
        : 'ph:arrow-down-left'

  return (
    <div className="admin-revenue-txn">
      <div className="admin-revenue-txn-icon" style={{ background: iconBg }}>
        <Icon icon={icon} style={{ color: iconColor, fontSize: 16 }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="admin-revenue-txn-title">{txn.title}</div>
        <div className="admin-revenue-txn-detail">{txn.detail}</div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div
          className="admin-revenue-txn-amount"
          style={{ color: isRefund ? 'var(--danger-text)' : 'var(--text-primary)' }}
        >
          {txn.displayAmount}
        </div>
        <span className={`admin-revenue-status ${txn.status}`}>{txn.statusLabel}</span>
      </div>
    </div>
  )
}

export function AdminRevenueView() {
  const { showToast, theme } = useAdminShell()
  const [searchParams] = useSearchParams()
  const searchQuery = searchParams.get('q') ?? ''
  const [activeTab, setActiveTab] = useState<AdminRevenueTab>('overview')
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [applications, setApplications] = useState<VerificationApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [chartError, setChartError] = useState('')
  const lineRef = useRef<HTMLCanvasElement>(null)
  const doughnutRef = useRef<HTMLCanvasElement>(null)
  const lineChartRef = useRef<Chart<'line'> | null>(null)
  const doughnutChartRef = useRef<Chart<'doughnut'> | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [appts, apps] = await Promise.all([
        listAllAppointmentsForAdmin(),
        getAllApplications(),
      ])
      setAppointments(appts)
      setApplications(apps)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load revenue data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  useEffect(() => {
    if (searchQuery.trim()) setActiveTab('transactions')
  }, [searchQuery])

  const summary = useMemo(
    () => buildAdminRevenueSummary(applications, appointments),
    [applications, appointments],
  )
  const monthlyPoints = useMemo(
    () => buildMonthlyVerificationPoints(applications),
    [applications],
  )
  const tutorRows = useMemo(() => buildTutorEarningsRows(appointments), [appointments])
  const transactions = useMemo(
    () => buildAdminRevenueTransactions(applications, appointments),
    [applications, appointments],
  )
  const filteredTransactions = useMemo(
    () => filterAdminRevenueTransactions(transactions, searchQuery),
    [transactions, searchQuery],
  )
  const recentTransactions = transactions.slice(0, 4)

  const hasVerificationChart = monthlyPoints.some((point) => point.amount > 0)
  const maxTutorEarned = tutorRows[0]?.earned ?? 1

  useEffect(() => {
    if (activeTab !== 'overview' || !hasVerificationChart) return

    lineChartRef.current?.destroy()
    doughnutChartRef.current?.destroy()
    lineChartRef.current = null
    doughnutChartRef.current = null
    setChartError('')

    const tc = getChartTheme()
    const labels = monthlyPoints.map((p) => p.label)
    const amounts = monthlyPoints.map((p) => p.amount)

    try {
      const lineCanvas = lineRef.current
      if (lineCanvas) {
        const ctx = lineCanvas.getContext('2d')
        if (ctx) {
          const grad = ctx.createLinearGradient(0, 0, 0, 260)
          grad.addColorStop(0, 'rgba(6,182,212,0.15)')
          grad.addColorStop(1, 'rgba(6,182,212,0.01)')

          lineChartRef.current = new ChartJS(lineCanvas, {
            type: 'line',
            data: {
              labels,
              datasets: [
                {
                  label: 'Verification fees',
                  data: amounts,
                  borderColor: '#06b6d4',
                  backgroundColor: grad,
                  borderWidth: 2.5,
                  fill: true,
                  tension: 0.4,
                  pointBackgroundColor: '#06b6d4',
                  pointBorderColor: tc.isDark ? '#09090b' : '#ffffff',
                  pointBorderWidth: 2,
                  pointRadius: 4,
                  pointHoverRadius: 6,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              interaction: { intersect: false, mode: 'index' },
              plugins: {
                legend: { display: false },
                tooltip: {
                  backgroundColor: tc.isDark ? 'rgba(12,12,14,.95)' : 'rgba(255,255,255,.96)',
                  titleColor: tc.textMuted,
                  bodyColor: tc.text,
                  titleFont: { family: 'Inter', size: 12, weight: 'bold' },
                  bodyFont: { family: 'JetBrains Mono', size: 11 },
                  padding: 10,
                  cornerRadius: 8,
                  callbacks: {
                    label: (ctx) => ` ${formatAdminPeso(ctx.parsed.y ?? 0)}`,
                  },
                },
              },
              scales: {
                x: {
                  grid: { display: false },
                  ticks: {
                    font: { family: 'Inter', size: 11, weight: 'normal' },
                    color: tc.textFaint,
                  },
                  border: { display: false },
                },
                y: {
                  grid: { color: tc.border, display: true },
                  ticks: {
                    font: { family: 'JetBrains Mono', size: 10 },
                    color: tc.textFaint,
                    callback: (value) => `₱${Number(value) / 1000}k`,
                  },
                  border: { display: false },
                  beginAtZero: true,
                },
              },
            },
          })
        }
      }

      const doughnutCanvas = doughnutRef.current
      if (doughnutCanvas) {
        const total = amounts.reduce((sum, n) => sum + n, 0) || 1
        doughnutChartRef.current = new ChartJS(doughnutCanvas, {
          type: 'doughnut',
          data: {
            labels: monthlyPoints.map((p) => p.label),
            datasets: [
              {
                data: amounts,
                backgroundColor: monthlyPoints.map((p) => p.color),
                borderColor: 'transparent',
                borderWidth: 2,
                hoverOffset: 8,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
              legend: {
                position: 'right',
                labels: {
                  boxWidth: 10,
                  boxHeight: 10,
                  borderRadius: 3,
                  useBorderRadius: true,
                  font: { family: 'Inter', size: 11, weight: 'normal' },
                  color: tc.textMuted,
                  padding: 10,
                  generateLabels: (chart) => {
                    const data = chart.data
                    const dataset = data.datasets[0]
                    if (!dataset || !data.labels?.length) return []
                    return data.labels.map((label, index) => {
                      const bg = dataset.backgroundColor
                      const border = dataset.borderColor
                      const fillStyle = Array.isArray(bg) ? String(bg[index] ?? '') : String(bg ?? '')
                      const strokeStyle = Array.isArray(border) ? String(border[index] ?? '') : String(border ?? '')
                      const value = Number(dataset.data[index] ?? 0)
                      const pct = ((value / total) * 100).toFixed(1)
                      return {
                        text: `${String(label)}  ${pct}%`,
                        fillStyle,
                        strokeStyle,
                        lineWidth: Number(dataset.borderWidth ?? 0),
                        hidden: !chart.getDataVisibility(index),
                        index,
                      }
                    })
                  },
                },
              },
              tooltip: {
                backgroundColor: tc.isDark ? 'rgba(12,12,14,.95)' : 'rgba(255,255,255,.96)',
                titleColor: tc.textMuted,
                bodyColor: tc.text,
                titleFont: { family: 'Inter', size: 12, weight: 'bold' },
                bodyFont: { family: 'JetBrains Mono', size: 11 },
                padding: 10,
                cornerRadius: 8,
                callbacks: {
                  label: (ctx) => {
                    const value = Number(ctx.parsed)
                    const pct = ((value / total) * 100).toFixed(1)
                    return ` ${formatAdminPeso(value)} (${pct}%)`
                  },
                },
              },
            },
          },
        })
      }
    } catch (err) {
      setChartError(err instanceof Error ? err.message : 'Failed to render revenue charts')
    }

    return () => {
      lineChartRef.current?.destroy()
      doughnutChartRef.current?.destroy()
      lineChartRef.current = null
      doughnutChartRef.current = null
    }
  }, [activeTab, hasVerificationChart, monthlyPoints, theme])

  const momLabel =
    summary.momChangePercent > 0
      ? `+${summary.momChangePercent}%`
      : summary.momChangePercent < 0
        ? `${summary.momChangePercent}%`
        : 'No change'

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading revenue..." size="sm" variant="admin" />
      </div>
    )
  }

  return (
    <>
      <AdminPageHeader
        title="Revenue"
        subtitle="Verification fees and session payment activity across the platform"
        actions={
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              void loadData()
              showToast('Refreshing revenue...', 'ph:arrows-clockwise')
            }}
          >
            <Icon icon="ph:arrows-clockwise" style={{ fontSize: 14 }} />
            Refresh
          </button>
        }
      />

      {error && (
        <p className="admin-revenue-error" role="alert">
          {error}
        </p>
      )}

      {chartError && (
        <p className="admin-revenue-error" role="alert">
          {chartError}
        </p>
      )}

      <div className="admin-revenue-tabs admin-fade-in admin-fd2">
        {(
          [
            ['overview', 'Overview', 'ph:squares-four'],
            ['transactions', 'Transactions', 'ph:arrows-left-right'],
          ] as const
        ).map(([tab, label, icon]) => (
          <button
            key={tab}
            type="button"
            className={`admin-revenue-tab${activeTab === tab ? ' active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            <Icon icon={icon} width={15} />
            {label}
            {tab === 'transactions' && transactions.length > 0 && (
              <span
                style={{
                  fontSize: 10,
                  background: 'rgba(6,182,212,.12)',
                  color: '#06b6d4',
                  padding: '1px 6px',
                  borderRadius: 4,
                  marginLeft: 2,
                }}
              >
                {transactions.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="admin-revenue-metrics admin-fade-in admin-fd3">
            <div className="admin-revenue-metric">
              <div className="admin-revenue-metric-accent" style={{ background: '#06b6d4' }} />
              <div className="admin-revenue-metric-head">
                <div
                  className="admin-revenue-metric-icon"
                  style={{ background: 'rgba(6,182,212,.1)' }}
                >
                  <Icon icon="ph:currency-circle-dollar-fill" style={{ color: '#06b6d4', fontSize: 18 }} />
                </div>
                <span className="admin-revenue-metric-label">Total Verification Revenue</span>
              </div>
              <div className="admin-revenue-metric-value">{formatAdminPeso(summary.totalVerificationRevenue)}</div>
              <div className="admin-revenue-metric-sub">Platform revenue (all time)</div>
            </div>

            <div className="admin-revenue-metric">
              <div className="admin-revenue-metric-accent" style={{ background: '#8b5cf6' }} />
              <div className="admin-revenue-metric-head">
                <div
                  className="admin-revenue-metric-icon"
                  style={{ background: 'rgba(139,92,246,.1)' }}
                >
                  <Icon icon="ph:calendar-check-fill" style={{ color: '#8b5cf6', fontSize: 18 }} />
                </div>
                <span className="admin-revenue-metric-label">Verification This Month</span>
              </div>
              <div className="admin-revenue-metric-value">{formatAdminPeso(summary.verificationThisMonth)}</div>
              <div
                className={`admin-revenue-metric-sub${
                  summary.momChangePercent > 0 ? ' up' : summary.momChangePercent < 0 ? ' down' : ''
                }`}
              >
                {summary.momChangePercent > 0 && <Icon icon="ph:trend-up" width={13} />}
                {summary.momChangePercent < 0 && <Icon icon="ph:trend-down" width={13} />}
                {momLabel} vs last month
              </div>
            </div>

            <div className="admin-revenue-metric">
              <div className="admin-revenue-metric-accent" style={{ background: '#10b981' }} />
              <div className="admin-revenue-metric-head">
                <div
                  className="admin-revenue-metric-icon"
                  style={{ background: 'rgba(16,185,129,.1)' }}
                >
                  <Icon icon="ph:seal-check-fill" style={{ color: '#10b981', fontSize: 18 }} />
                </div>
                <span className="admin-revenue-metric-label">Approved Verifications</span>
              </div>
              <div className="admin-revenue-metric-value">{summary.approvedVerificationsCount}</div>
              <div className="admin-revenue-metric-sub">
                Tutors verified on platform
                {summary.pendingVerificationCount > 0 && (
                  <> · {summary.pendingVerificationCount} pending ({formatAdminPeso(summary.pendingVerificationRevenue)})</>
                )}
              </div>
            </div>

            <div className="admin-revenue-metric">
              <div className="admin-revenue-metric-accent" style={{ background: '#f59e0b' }} />
              <div className="admin-revenue-metric-head">
                <div
                  className="admin-revenue-metric-icon"
                  style={{ background: 'rgba(245,158,11,.1)' }}
                >
                  <Icon icon="ph:wallet-fill" style={{ color: '#f59e0b', fontSize: 18 }} />
                </div>
                <span className="admin-revenue-metric-label">Tutor Payout Volume</span>
              </div>
              <div className="admin-revenue-metric-value">{formatAdminPeso(summary.sessionPaymentVolume)}</div>
              <div className="admin-revenue-metric-sub">Session fees paid to tutors</div>
            </div>
          </div>

          <div className="admin-revenue-chart-grid admin-fade-in admin-fd4">
            <div className="section-card">
              <div className="section-header">
                <span className="section-title">
                  <Icon icon="ph:chart-line-up" style={{ color: '#06b6d4', fontSize: 16 }} />
                  Verification Revenue Over Time
                </span>
                <span className="admin-analytics-period">Last 6 months</span>
              </div>
              {hasVerificationChart ? (
                <div className="admin-revenue-section-body">
                  <div className="admin-revenue-chart-wrap">
                    <canvas ref={lineRef} />
                  </div>
                </div>
              ) : (
                <div className="admin-revenue-empty">
                  <Icon icon="ph:chart-line-up" style={{ fontSize: 28, color: 'var(--text-ghost)', marginBottom: 8 }} />
                  <p>No verification fees recorded yet. Approved tutor verifications will appear here.</p>
                </div>
              )}
            </div>

            <div className="section-card">
              <div className="section-header">
                <span className="section-title">
                  <Icon icon="ph:chart-pie-slice" style={{ color: '#8b5cf6', fontSize: 16 }} />
                  Verification by Month
                </span>
                <span className="admin-analytics-period">Last 6 months</span>
              </div>
              {hasVerificationChart ? (
                <div className="admin-revenue-section-body">
                  <div className="admin-revenue-chart-wrap">
                    <canvas ref={doughnutRef} />
                  </div>
                </div>
              ) : (
                <div className="admin-revenue-empty">
                  <Icon icon="ph:chart-pie-slice" style={{ fontSize: 28, color: 'var(--text-ghost)', marginBottom: 8 }} />
                  <p>Monthly verification breakdown will appear once tutors are approved.</p>
                </div>
              )}
            </div>
          </div>

          <div className="admin-main-grid admin-revenue-panels-grid admin-fade-in admin-fd5" style={{ marginBottom: 24 }}>
            <div className="section-card admin-revenue-tutor-card">
              <div className="section-header admin-revenue-section-header">
                <div className="admin-revenue-section-header-text">
                  <span className="section-title">
                    <Icon icon="ph:wallet" style={{ color: '#10b981', fontSize: 16 }} />
                    Tutor Earnings
                  </span>
                  <p className="admin-revenue-info-note">
                    Session fees collected by tutors
                  </p>
                </div>
              </div>
              {tutorRows.length === 0 ? (
                <div className="admin-revenue-empty admin-revenue-empty--compact">
                  <Icon icon="ph:wallet" style={{ fontSize: 28, color: 'var(--text-ghost)', marginBottom: 8 }} />
                  <p>No paid sessions yet.</p>
                </div>
              ) : (
                <div className="admin-revenue-tutor-list">
                  {tutorRows.map((row) => (
                    <div key={row.tutorId} className="admin-revenue-tutor-row">
                      <div className="admin-revenue-tutor-avatar" style={{ background: row.gradient }}>
                        {row.initials}
                      </div>
                      <div className="admin-revenue-tutor-content">
                        <div className="admin-revenue-tutor-name">{row.tutorName}</div>
                        <div className="admin-revenue-tutor-bar-track">
                          <div
                            className="admin-revenue-tutor-bar-fill"
                            style={{
                              width: `${(row.earned / maxTutorEarned) * 100}%`,
                              background: row.gradient,
                            }}
                          />
                        </div>
                      </div>
                      <div className="admin-revenue-tutor-stats">
                        <div className="admin-revenue-tutor-amount font-mono">{formatAdminPeso(row.earned)}</div>
                        <div className="admin-revenue-tutor-percent">{row.percent}%</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="section-card">
              <div className="section-header">
                <span className="section-title">
                  <Icon icon="ph:arrows-left-right" style={{ color: '#06b6d4', fontSize: 16 }} />
                  Recent Payments
                </span>
                {transactions.length > 0 && (
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ fontSize: 12, padding: '5px 10px' }}
                    onClick={() => setActiveTab('transactions')}
                  >
                    View all
                    <Icon icon="ph:arrow-right" width={12} />
                  </button>
                )}
              </div>
              {recentTransactions.length === 0 ? (
                <div className="admin-revenue-empty admin-revenue-empty--compact">
                  <Icon icon="ph:arrows-left-right" style={{ fontSize: 28, color: 'var(--text-ghost)', marginBottom: 8 }} />
                  <p>No verification or session payments recorded yet.</p>
                </div>
              ) : (
                <div className="admin-revenue-txn-list">
                  {recentTransactions.map((txn) => (
                    <TransactionRow key={txn.id} txn={txn} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'transactions' && (
        <div className="section-card admin-revenue-transactions-card admin-fade-in admin-fd3">
          <div className="section-header admin-revenue-section-header">
            <div className="admin-revenue-section-header-text">
              <span className="section-title">
                <Icon icon="ph:arrows-left-right" style={{ color: '#06b6d4', fontSize: 16 }} />
                All Transactions
              </span>
              <p className="admin-revenue-info-note">
                Verification fees and session payments across the platform
                {searchQuery.trim() ? ` · filtered by “${searchQuery.trim()}”` : ''}
              </p>
            </div>
            <span className="admin-revenue-txn-count">
              {filteredTransactions.length} of {transactions.length}
            </span>
          </div>
          {filteredTransactions.length === 0 ? (
            <div className="admin-revenue-empty admin-revenue-empty--compact">
              <Icon icon="ph:magnifying-glass" style={{ fontSize: 28, color: 'var(--text-ghost)', marginBottom: 8 }} />
              <p>
                {searchQuery.trim()
                  ? 'No transactions match your search.'
                  : 'No transactions recorded yet.'}
              </p>
            </div>
          ) : (
            <div className="admin-revenue-txn-panel">
              {filteredTransactions.map((txn) => (
                <TransactionRow key={txn.id} txn={txn} />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}

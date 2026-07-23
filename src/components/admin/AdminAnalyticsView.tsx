import { Icon } from '@iconify/react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAdminShell } from '@/context/AdminShellContext'
import { getAllApplications, listAllAppointmentsForAdmin } from '@/services/admin'
import type { AppUser } from '@/types'
import type { Appointment } from '@/types/appointment'
import type { VerificationApplication } from '@/types/verification'
import {
  analyticsBarHeight,
  buildAdminAnalyticsSummary,
  buildMonthlyRevenueBars,
  buildMonthlySessionBars,
  buildMonthlySignupBars,
  buildRoleSignupShares,
  formatAdminPeso,
} from '@/utils/adminAnalyticsDisplay'
import '@/styles/admin-analytics.css'

interface AdminAnalyticsViewProps {
  users: AppUser[]
  usersLoading?: boolean
  onRefreshUsers?: () => void
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="admin-analytics-empty">
      <Icon icon="ph:chart-bar" style={{ fontSize: 28, color: 'var(--text-ghost)', marginBottom: 8 }} />
      <p>{message}</p>
    </div>
  )
}

function MetricCard({
  glow,
  icon,
  iconColor,
  iconBg,
  change,
  changeTone,
  value,
  label,
  footer,
}: {
  glow: string
  icon: string
  iconColor: string
  iconBg: string
  change?: string
  changeTone?: 'up' | 'down' | 'neutral'
  value: ReactNode
  label: string
  footer?: React.ReactNode
}) {
  return (
    <div className="admin-metric-card">
      <div className="admin-metric-glow" style={{ background: glow }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div className="admin-metric-icon" style={{ background: iconBg }}>
          <Icon icon={icon} style={{ color: iconColor, fontSize: 20 }} />
        </div>
        {change && (
          <span className={`admin-stat-change ${changeTone ?? 'neutral'}`}>
            {changeTone === 'up' && <Icon icon="ph:arrow-up-right" style={{ fontSize: 10 }} />}
            {changeTone === 'down' && <Icon icon="ph:arrow-down-right" style={{ fontSize: 10 }} />}
            {changeTone === 'neutral' && <Icon icon="ph:minus" style={{ fontSize: 10 }} />}
            {change}
          </span>
        )}
      </div>
      <div className="admin-metric-value">{value}</div>
      <div className="admin-metric-label">{label}</div>
      {footer}
    </div>
  )
}

export function AdminAnalyticsView({
  users,
  usersLoading = false,
  onRefreshUsers,
}: AdminAnalyticsViewProps) {
  const { showToast } = useAdminShell()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [applications, setApplications] = useState<VerificationApplication[]>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [error, setError] = useState('')
  const [signupHeights, setSignupHeights] = useState<number[]>([])
  const [sessionHeights, setSessionHeights] = useState<number[]>([])
  const [revenueHeights, setRevenueHeights] = useState<number[]>([])

  const loadAnalyticsData = useCallback(async () => {
    setDataLoading(true)
    setError('')
    try {
      const [appts, apps] = await Promise.all([
        listAllAppointmentsForAdmin(),
        getAllApplications(),
      ])
      setAppointments(appts)
      setApplications(apps)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics data')
    } finally {
      setDataLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAnalyticsData()
  }, [loadAnalyticsData])

  const summary = useMemo(
    () => buildAdminAnalyticsSummary(users, appointments, applications),
    [users, appointments, applications],
  )
  const signupBars = useMemo(() => buildMonthlySignupBars(users), [users])
  const sessionBars = useMemo(() => buildMonthlySessionBars(appointments), [appointments])
  const revenueBars = useMemo(
    () => buildMonthlyRevenueBars(appointments, applications),
    [appointments, applications],
  )
  const roleShares = useMemo(() => buildRoleSignupShares(users), [users])

  const maxSignup = Math.max(...signupBars.map((bar) => bar.total), 1)
  const maxSession = Math.max(...sessionBars.map((bar) => bar.completed), 1)
  const maxRevenue = Math.max(...revenueBars.map((bar) => bar.total), 1)

  useEffect(() => {
    const t = setTimeout(() => {
      setSignupHeights(signupBars.map((bar) => analyticsBarHeight(bar.total, maxSignup)))
      setSessionHeights(sessionBars.map((bar) => analyticsBarHeight(bar.completed, maxSession)))
      setRevenueHeights(revenueBars.map((bar) => analyticsBarHeight(bar.total, maxRevenue)))
    }, 300)
    return () => clearTimeout(t)
  }, [signupBars, sessionBars, revenueBars, maxSignup, maxSession, maxRevenue])

  const signupDelta = summary.signupsThisMonth - summary.signupsLastMonth
  const signupChangeLabel =
    signupDelta > 0
      ? `+${signupDelta} vs last month`
      : signupDelta < 0
        ? `${signupDelta} vs last month`
        : 'Same as last month'

  function handleRefresh() {
    onRefreshUsers?.()
    void loadAnalyticsData()
    showToast('Refreshing analytics...', 'ph:arrows-clockwise')
  }

  if (usersLoading || dataLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading analytics..." size="sm" variant="admin" />
      </div>
    )
  }

  return (
    <>
      <AdminPageHeader
        title="Analytics"
        subtitle="Platform signups, sessions, and revenue over the last 6 months"
        actions={
          <button type="button" className="btn-ghost" onClick={handleRefresh}>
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

      <div className="admin-stats-grid-3 admin-fade-in admin-fd2" style={{ marginBottom: 24 }}>
        <MetricCard
          glow="#8b5cf6"
          icon="ph:user-plus-fill"
          iconColor="#8b5cf6"
          iconBg="rgba(139,92,246,.1)"
          change={signupChangeLabel}
          changeTone={signupDelta > 0 ? 'up' : signupDelta < 0 ? 'down' : 'neutral'}
          value={summary.signupsThisMonth}
          label="New Signups This Month"
          footer={
            <div style={{ marginTop: 10, fontSize: 10, color: 'var(--text-ghost)' }}>
              {summary.totalSignups} total accounts
            </div>
          }
        />
        <MetricCard
          glow="#06b6d4"
          icon="ph:video-camera-fill"
          iconColor="#06b6d4"
          iconBg="rgba(6,182,212,.1)"
          change={
            summary.upcomingSessions > 0
              ? `${summary.upcomingSessions} upcoming`
              : 'No upcoming sessions'
          }
          changeTone={summary.upcomingSessions > 0 ? 'up' : 'neutral'}
          value={summary.completedSessions}
          label="Completed Sessions"
          footer={
            <div style={{ marginTop: 10, fontSize: 10, color: 'var(--text-ghost)' }}>
              {summary.cancelledSessions} cancelled or declined
            </div>
          }
        />
        <MetricCard
          glow="#10b981"
          icon="ph:currency-circle-dollar-fill"
          iconColor="#10b981"
          iconBg="rgba(16,185,129,.1)"
          change={formatAdminPeso(summary.revenueThisMonth)}
          changeTone={summary.revenueThisMonth > 0 ? 'up' : 'neutral'}
          value={formatAdminPeso(summary.totalRevenue)}
          label="Total Platform Revenue"
          footer={
            <div style={{ marginTop: 10, fontSize: 10, color: 'var(--text-ghost)' }}>
              Verification fees only
            </div>
          }
        />
      </div>

      <div className="admin-main-grid admin-analytics-panels-grid admin-fade-in admin-fd3" style={{ marginBottom: 18 }}>
        <div className="section-card">
          <div className="section-header">
            <span className="section-title">
              <Icon icon="ph:chart-bar-fill" style={{ color: '#8b5cf6', fontSize: 16 }} />
              Signups
            </span>
            <span className="admin-analytics-period">Last 6 months</span>
          </div>
          {signupBars.every((bar) => bar.total === 0) ? (
            <EmptyChart message="No signups recorded yet. New registrations will appear here." />
          ) : (
            <div className="admin-analytics-chart">
              {signupBars.map((bar, index) => (
                <div key={bar.key} className="admin-analytics-chart-col">
                  <span className="admin-analytics-chart-val" style={{ color: '#8b5cf6' }}>
                    {bar.total > 0 ? bar.total : ''}
                  </span>
                  <div
                    className="admin-analytics-chart-bar"
                    style={{
                      height: signupHeights[index] ?? 4,
                      background: bar.isCurrent
                        ? 'linear-gradient(180deg,#a78bfa,#8b5cf6)'
                        : 'rgba(139,92,246,.35)',
                    }}
                  />
                  <span className={`admin-analytics-chart-label${bar.isCurrent ? ' current' : ''}`}>
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="section-card admin-analytics-role-card">
          <div className="section-header">
            <span className="section-title">
              <Icon icon="ph:users-three-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
              Users by Role
            </span>
          </div>
          {roleShares.length === 0 ? (
            <EmptyChart message="No users yet." />
          ) : (
            <div className="admin-analytics-role-list">
              {roleShares.map((item) => (
                <div key={item.role} className="admin-analytics-role-row">
                  <div className="admin-analytics-role-head">
                    <span className="admin-analytics-role-label">
                      <span className="admin-analytics-role-dot" style={{ background: item.color }} />
                      {item.label}
                    </span>
                    <span className="admin-analytics-role-count">
                      {item.count}
                      <span className="admin-analytics-role-pct">({item.percent}%)</span>
                    </span>
                  </div>
                  <div className="admin-analytics-bar-track">
                    <div
                      className="admin-analytics-bar-fill"
                      style={{ width: `${item.percent}%`, background: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="admin-bottom-grid admin-fade-in admin-fd4" style={{ marginBottom: 18 }}>
        <div className="section-card">
          <div className="section-header">
            <span className="section-title">
              <Icon icon="ph:calendar-check-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
              Sessions
            </span>
            <span className="admin-analytics-period">Last 6 months</span>
          </div>
          {appointments.length === 0 ? (
            <EmptyChart message="No sessions booked yet." />
          ) : (
            <>
              <div className="admin-analytics-chart admin-analytics-chart--footed">
                {sessionBars.map((bar, index) => (
                  <div key={bar.key} className="admin-analytics-chart-col">
                    <div
                      className="admin-analytics-chart-bar"
                      style={{
                        height: sessionHeights[index] ?? 4,
                        background: bar.isCurrent
                          ? 'linear-gradient(180deg,#22d3ee,#06b6d4)'
                          : 'rgba(6,182,212,.35)',
                      }}
                    />
                    <span className={`admin-analytics-chart-label${bar.isCurrent ? ' current' : ''}`}>
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
              <div className="admin-analytics-chart-footer admin-analytics-legend">
                <span>
                  <span className="admin-analytics-legend-dot" style={{ background: '#06b6d4' }} />
                  {summary.completedSessions} completed
                </span>
                <span>
                  <span className="admin-analytics-legend-dot" style={{ background: '#f59e0b' }} />
                  {summary.upcomingSessions} upcoming
                </span>
                <span>
                  <span className="admin-analytics-legend-dot" style={{ background: '#f43f5e' }} />
                  {summary.cancelledSessions} cancelled
                </span>
              </div>
            </>
          )}
        </div>

        <div className="section-card">
          <div className="section-header">
            <span className="section-title">
              <Icon icon="ph:currency-circle-dollar-fill" style={{ color: '#10b981', fontSize: 16 }} />
              Revenue
            </span>
            <span className="admin-analytics-period">Last 6 months</span>
          </div>
          {summary.totalRevenue === 0 ? (
            <EmptyChart message="No verification fees recorded yet." />
          ) : (
            <>
              <div className="admin-analytics-chart admin-analytics-chart--footed">
                {revenueBars.map((bar, index) => (
                  <div key={bar.key} className="admin-analytics-chart-col">
                    <span className="admin-analytics-chart-val" style={{ color: '#10b981', fontSize: 9 }}>
                      {bar.total > 0 ? formatAdminPeso(bar.total) : ''}
                    </span>
                    <div
                      className="admin-analytics-chart-bar"
                      style={{
                        height: revenueHeights[index] ?? 4,
                        background: bar.isCurrent
                          ? 'linear-gradient(180deg,#34d399,#10b981)'
                          : 'rgba(16,185,129,.35)',
                      }}
                    />
                    <span className={`admin-analytics-chart-label${bar.isCurrent ? ' current' : ''}`}>
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
              <div className="admin-analytics-chart-footer">
                <div className="admin-analytics-revenue-breakdown">
                  <div className="admin-analytics-revenue-row">
                    <span className="admin-analytics-revenue-label">
                      <span className="admin-analytics-legend-dot" style={{ background: '#10b981' }} />
                      Verification fees
                    </span>
                    <span className="admin-analytics-revenue-value">
                      {formatAdminPeso(summary.verificationRevenue)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}

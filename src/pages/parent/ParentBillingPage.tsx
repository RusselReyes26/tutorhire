import { Icon } from '@iconify/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useParentShell } from '@/context/ParentShellContext'
import {
  buildParentBillingSummary,
  buildParentBillingTransactions,
  buildParentChildSpend,
  buildParentMonthlySpendingChart,
  buildUpcomingCharges,
  chartBarHeight,
  filterParentBillingTransactions,
  formatPeso,
  type ParentBillingTab,
} from '@/utils/parentBillingDisplay'
import '@/styles/parent-billing.css'

const TXN_ICON = {
  session: { icon: 'ph:video-camera', color: '#f43f5e', bg: 'rgba(244,63,94,.08)' },
  refund: { icon: 'ph:arrow-counter-clockwise', color: '#8b5cf6', bg: 'rgba(139,92,246,.08)' },
  pending: { icon: 'ph:clock-countdown', color: '#f59e0b', bg: 'rgba(245,158,11,.08)' },
} as const

export function ParentBillingPage() {
  const { appointments, loading } = useParentShell()
  const [searchParams] = useSearchParams()
  const searchQuery = searchParams.get('q') ?? ''
  const [activeTab, setActiveTab] = useState<ParentBillingTab>('overview')
  const [chartHeights, setChartHeights] = useState<number[]>([])

  const summary = useMemo(() => buildParentBillingSummary(appointments), [appointments])
  const chartBars = useMemo(
    () => buildParentMonthlySpendingChart(appointments, '6m'),
    [appointments],
  )
  const childSpend = useMemo(() => buildParentChildSpend(appointments), [appointments])
  const upcoming = useMemo(() => buildUpcomingCharges(appointments), [appointments])
  const transactions = useMemo(
    () => buildParentBillingTransactions(appointments),
    [appointments],
  )
  const filteredTransactions = useMemo(
    () => filterParentBillingTransactions(transactions, searchQuery),
    [transactions, searchQuery],
  )

  const maxChartAmount = Math.max(...chartBars.map((bar) => bar.amount), 1)
  const upcomingTotal = upcoming.reduce((sum, item) => sum + item.amount, 0)

  useEffect(() => {
    const t = setTimeout(() => {
      setChartHeights(chartBars.map((bar) => chartBarHeight(bar.amount, maxChartAmount)))
    }, 300)
    return () => clearTimeout(t)
  }, [chartBars, maxChartAmount])

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading billing..." size="sm" variant="parent" />
      </div>
    )
  }

  return (
    <>
      <div className="parent-bill-header">
        <div className="parent-bill-breadcrumb">
          <Link to="/parent" className="parent-bill-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="parent-bill-breadcrumb-active">Billing</span>
        </div>
        <h1 className="parent-bill-title">Billing</h1>
        <p className="parent-bill-subtitle">
          Track session payments and spending across your children
        </p>
      </div>

      <div className="parent-bill-tabs">
        {(
          [
            ['overview', 'Overview', 'ph:squares-four'],
            ['transactions', 'Transactions', 'ph:arrows-left-right'],
          ] as const
        ).map(([tab, label, icon]) => (
          <button
            key={tab}
            type="button"
            className={`parent-bill-tab${activeTab === tab ? ' active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            <Icon icon={icon} width={15} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <>
          <div className="parent-bill-stats">
            <div className="glass-card parent-bill-stat-card">
              <div className="parent-bill-stat-head">
                <div
                  className="parent-bill-stat-icon"
                  style={{ background: 'rgba(6,182,212,.1)' }}
                >
                  <Icon icon="ph:currency-circle-dollar" style={{ color: '#06b6d4', fontSize: 18 }} />
                </div>
                <span className="parent-bill-stat-label">This Month</span>
              </div>
              <div className="parent-bill-stat-value">{formatPeso(summary.spentThisMonth)}</div>
              <div className="parent-bill-stat-sub">Paid session fees</div>
            </div>
            <div className="glass-card parent-bill-stat-card">
              <div className="parent-bill-stat-head">
                <div
                  className="parent-bill-stat-icon"
                  style={{ background: 'rgba(139,92,246,.1)' }}
                >
                  <Icon icon="ph:chart-line-up" style={{ color: '#8b5cf6', fontSize: 18 }} />
                </div>
                <span className="parent-bill-stat-label">Total Spent</span>
              </div>
              <div className="parent-bill-stat-value">{formatPeso(summary.totalSpent)}</div>
              <div className="parent-bill-stat-sub">
                {summary.paidSessionCount} paid session
                {summary.paidSessionCount === 1 ? '' : 's'}
              </div>
            </div>
            <div className="glass-card parent-bill-stat-card">
              <div className="parent-bill-stat-head">
                <div
                  className="parent-bill-stat-icon"
                  style={{ background: 'rgba(16,185,129,.1)' }}
                >
                  <Icon icon="ph:calculator" style={{ color: '#10b981', fontSize: 18 }} />
                </div>
                <span className="parent-bill-stat-label">Avg / Month</span>
              </div>
              <div className="parent-bill-stat-value">{formatPeso(summary.avgPerMonth)}</div>
              <div className="parent-bill-stat-sub">Last 6 months</div>
            </div>
            <div className="glass-card parent-bill-stat-card">
              <div className="parent-bill-stat-head">
                <div
                  className="parent-bill-stat-icon"
                  style={{ background: 'rgba(245,158,11,.1)' }}
                >
                  <Icon icon="ph:clock-countdown" style={{ color: '#f59e0b', fontSize: 18 }} />
                </div>
                <span className="parent-bill-stat-label">Pending Payment</span>
              </div>
              <div className="parent-bill-stat-value">{formatPeso(summary.pendingPayment)}</div>
              <div className="parent-bill-stat-sub">
                {summary.pendingSessionCount} session
                {summary.pendingSessionCount === 1 ? '' : 's'} awaiting payment
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: 24, marginBottom: 24 }}>
            <div className="parent-bill-section-title parent-bill-section-title-spread">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon icon="ph:chart-bar" style={{ color: '#06b6d4', fontSize: 16 }} />
                Monthly Spending
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Last 6 months</span>
            </div>
            {chartBars.every((bar) => bar.amount === 0) ? (
              <div className="parent-bill-empty">No payments recorded in the last 6 months yet.</div>
            ) : (
              <div className="parent-bill-chart">
                {chartBars.map((bar, i) => (
                  <div key={bar.key} className="parent-bill-chart-col">
                    <div className="parent-bill-chart-track">
                      <div
                        className="parent-bill-chart-bar"
                        style={{
                          height: `${chartHeights[i] ?? 4}%`,
                          background: bar.isCurrent
                            ? 'linear-gradient(180deg, #06b6d4, #0891b2)'
                            : 'var(--bar-track)',
                        }}
                      >
                        {bar.amount > 0 ? (
                          <span
                            className="parent-bill-chart-val"
                            style={{ color: bar.isCurrent ? '#06b6d4' : 'var(--text-faint)' }}
                          >
                            {formatPeso(bar.amount)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <span
                      className={`parent-bill-chart-label${bar.isCurrent ? ' current' : ''}`}
                    >
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="parent-bill-main-grid">
            <div className="glass-card" style={{ padding: 24 }}>
              <div className="parent-bill-section-title">
                <Icon icon="ph:users-three" style={{ color: '#8b5cf6', fontSize: 16 }} />
                Spending by Child
              </div>
              {childSpend.length === 0 ? (
                <div className="parent-bill-empty">No paid sessions yet.</div>
              ) : (
                <>
                  {childSpend.map((child) => (
                    <div key={child.studentId} className="parent-bill-child-row">
                      <div className="parent-bill-child-head">
                        <div
                          className="parent-bill-child-avatar"
                          style={{
                            background: `linear-gradient(135deg, ${child.color}, ${child.colorAlt})`,
                          }}
                        >
                          {child.initials}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 500,
                              color: 'var(--text-primary)',
                            }}
                          >
                            {child.studentName}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                            {child.sessions} paid session{child.sessions === 1 ? '' : 's'}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div
                            className="font-mono"
                            style={{
                              fontSize: 14,
                              fontWeight: 700,
                              color: 'var(--text-primary)',
                            }}
                          >
                            {formatPeso(child.spent)}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>
                            {child.percent}%
                          </div>
                        </div>
                      </div>
                      <div className="parent-bill-bar-track">
                        <div
                          className="parent-bill-bar-fill"
                          style={{
                            width: `${child.percent}%`,
                            background: `linear-gradient(90deg, ${child.color}, ${child.colorAlt})`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  <div className="parent-bill-total-row">
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Total (all children)
                    </span>
                    <span
                      className="font-mono"
                      style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}
                    >
                      {formatPeso(summary.totalSpent)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="glass-card" style={{ padding: 24 }}>
              <div className="parent-bill-section-title">
                <Icon icon="ph:calendar-check" style={{ color: '#10b981', fontSize: 16 }} />
                Upcoming Charges
              </div>
              {upcoming.length === 0 ? (
                <div className="parent-bill-empty">No upcoming sessions scheduled.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {upcoming.map((item) => (
                    <div key={item.id} className="parent-bill-upcoming-item">
                      <div className="parent-bill-upcoming-icon">
                        <Icon
                          icon="ph:video-camera"
                          style={{ color: 'var(--text-muted)', fontSize: 15 }}
                        />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}
                        >
                          {item.subject}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                          {item.tutor} · {item.child} · {item.date}, {item.time}
                        </div>
                      </div>
                      <div
                        className="font-mono"
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--text-secondary)',
                          flexShrink: 0,
                        }}
                      >
                        {formatPeso(item.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {upcoming.length > 0 && (
                <div className="parent-bill-warning">
                  <Icon
                    icon="ph:warning-circle-fill"
                    style={{ color: '#f59e0b', fontSize: 16, flexShrink: 0 }}
                  />
                  <div>
                    <strong style={{ color: '#f59e0b' }}>
                      {upcoming.length} upcoming session{upcoming.length === 1 ? '' : 's'}
                    </strong>{' '}
                    totaling{' '}
                    <span className="font-mono" style={{ fontWeight: 600 }}>
                      {formatPeso(upcomingTotal)}
                    </span>
                    .{' '}
                    <Link to="/parent/appointments" className="parent-bill-link">
                      Pay on Appointments →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'transactions' && (
        <div className="glass-card" style={{ padding: 24 }}>
          <div className="parent-bill-section-title parent-bill-section-title-spread">
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon icon="ph:arrows-left-right" style={{ color: '#06b6d4', fontSize: 16 }} />
              All Transactions
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
              {filteredTransactions.length} transaction
              {filteredTransactions.length === 1 ? '' : 's'}
            </span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginBottom: 20 }}>
            Session payments and refunds from your family&apos;s bookings
          </div>
          {filteredTransactions.length === 0 ? (
            <div className="parent-bill-empty">
              {searchQuery
                ? 'No transactions match your search.'
                : 'No payment activity yet. Book a session to get started.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {filteredTransactions.map((txn) => {
                const meta = TXN_ICON[txn.type]
                const isCredit = txn.amount > 0
                return (
                  <div key={txn.id} className="parent-bill-txn-row">
                    <div
                      className="parent-bill-txn-icon"
                      style={{ background: meta.bg }}
                    >
                      <Icon icon={meta.icon} style={{ color: meta.color, fontSize: 16 }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}
                      >
                        {txn.description}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                        {txn.detail}
                      </div>
                    </div>
                    <div
                      className="font-mono"
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: isCredit ? '#10b981' : 'var(--text-primary)',
                        flexShrink: 0,
                      }}
                    >
                      {isCredit ? txn.displayAmount : `-${txn.displayAmount}`}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </>
  )
}

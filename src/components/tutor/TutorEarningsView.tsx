import { Icon } from '@iconify/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import {
  buildEarningsQuickStats,
  buildEarningsSummary,
  buildEarningsTransactions,
  buildMonthlyEarningsChart,
  buildStudentEarningsBreakdown,
  buildSubjectEarningsBreakdown,
  chartBarHeight,
  filterEarningsTransactions,
  formatPeso,
  maskPayoutNumber,
  type EarningsChartRange,
} from '@/utils/tutorEarningsDisplay'

const VISIBLE_TRANSACTIONS = 8

interface TutorEarningsViewProps {
  appointments: Appointment[]
  tutor: TutorProfile | null
  loading: boolean
  error: string
  searchQuery: string
}

export function TutorEarningsView({
  appointments,
  tutor,
  loading,
  error,
  searchQuery,
}: TutorEarningsViewProps) {
  const [chartRange, setChartRange] = useState<EarningsChartRange>('6m')

  const summary = useMemo(() => buildEarningsSummary(appointments), [appointments])
  const transactions = useMemo(() => buildEarningsTransactions(appointments), [appointments])
  const filteredTransactions = useMemo(
    () => filterEarningsTransactions(transactions, searchQuery),
    [transactions, searchQuery],
  )
  const chartBars = useMemo(
    () => buildMonthlyEarningsChart(appointments, chartRange),
    [appointments, chartRange],
  )
  const studentBreakdown = useMemo(
    () => buildStudentEarningsBreakdown(appointments),
    [appointments],
  )
  const subjectBreakdown = useMemo(
    () => buildSubjectEarningsBreakdown(appointments),
    [appointments],
  )
  const quickStats = useMemo(
    () => buildEarningsQuickStats(appointments, tutor),
    [appointments, tutor],
  )

  const maxChartAmount = Math.max(...chartBars.map((bar) => bar.amount), 1)
  const hasGcash = Boolean(tutor?.paymentGcash?.trim())
  const hasMaya = Boolean(tutor?.paymentMaya?.trim())

  return (
    <>
      <div className="tutor-earn-page-header">
        <div className="tutor-earn-breadcrumb">
          <span className="tutor-earn-breadcrumb-muted">Account</span>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="tutor-earn-breadcrumb-active">Earnings</span>
        </div>
        <h1 className="tutor-page-title">Earnings</h1>
        <p className="tutor-earn-subtitle">
          Track session income from bookings and payment status
        </p>
      </div>

      {error && <div className="tutor-alert-error">{error}</div>}

      {loading ? (
        <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
          <LoadingSpinner />
        </div>
      ) : (
        <>
          <div className="tutor-earn-summary-grid">
            <div className="tutor-earn-card">
              <div className="tutor-earn-card-glow" style={{ background: '#10b981' }} />
              <div className="tutor-earn-label">
                <Icon icon="ph:wallet-fill" width={13} style={{ color: 'var(--success-text)' }} />
                Total Collected
              </div>
              <div className="tutor-earn-value">{formatPeso(summary.totalCollected)}</div>
              <div className="tutor-earn-sub">{summary.sinceLabel}</div>
              {summary.monthChange !== 0 && (
                <div className={`tutor-earn-change ${summary.monthChange > 0 ? 'up' : 'down'}`}>
                  <Icon
                    icon={summary.monthChange > 0 ? 'ph:arrow-up-right' : 'ph:arrow-down-right'}
                    width={9}
                  />
                  {summary.monthChange > 0 ? '+' : ''}
                  {formatPeso(summary.monthChange)} this month
                </div>
              )}
            </div>

            <div className="tutor-earn-card">
              <div className="tutor-earn-card-glow" style={{ background: '#06b6d4' }} />
              <div className="tutor-earn-label">
                <Icon icon="ph:clock-countdown-fill" width={13} style={{ color: '#06b6d4' }} />
                Awaiting Payment
              </div>
              <div className="tutor-earn-value" style={{ color: 'var(--pending-text, #d97706)' }}>
                {formatPeso(summary.awaitingPayment)}
              </div>
              <div className="tutor-earn-sub">
                {summary.awaitingSessionCount} session
                {summary.awaitingSessionCount === 1 ? '' : 's'} pending
              </div>
            </div>

            <div className="tutor-earn-card">
              <div className="tutor-earn-card-glow" style={{ background: '#8b5cf6' }} />
              <div className="tutor-earn-label">
                <Icon icon="ph:calendar-check-fill" width={13} style={{ color: '#8b5cf6' }} />
                Collected This Month
              </div>
              <div className="tutor-earn-value">{formatPeso(summary.collectedThisMonth)}</div>
              <div className="tutor-earn-sub">Paid session fees this month</div>
            </div>

            <div className="tutor-earn-card">
              <div className="tutor-earn-card-glow" style={{ background: '#f59e0b' }} />
              <div className="tutor-earn-label">
                <Icon icon="ph:hand-coins-fill" width={13} style={{ color: '#f59e0b' }} />
                Outstanding Balance
              </div>
              <div className="tutor-earn-value">{formatPeso(summary.outstandingBalance)}</div>
              <div className="tutor-earn-sub">Home session balances not yet collected</div>
              {summary.todayChange > 0 && (
                <div className="tutor-earn-change up">
                  <Icon icon="ph:arrow-up-right" width={9} />
                  +{formatPeso(summary.todayChange)} today
                </div>
              )}
            </div>
          </div>

          <div className="tutor-earn-main-grid">
            <div className="tutor-earn-left-stack">
              <div className="tutor-earn-section">
                <div className="tutor-earn-section-header">
                  <span className="tutor-earn-section-title">
                    <Icon icon="ph:chart-bar-fill" width={16} style={{ color: '#06b6d4' }} />
                    Monthly Earnings
                  </span>
                  <div className="tutor-earn-tab-bar">
                    <button
                      type="button"
                      className={`tutor-earn-tab-btn${chartRange === '6m' ? ' active' : ''}`}
                      onClick={() => setChartRange('6m')}
                    >
                      6M
                    </button>
                    <button
                      type="button"
                      className={`tutor-earn-tab-btn${chartRange === '1y' ? ' active' : ''}`}
                      onClick={() => setChartRange('1y')}
                    >
                      1Y
                    </button>
                  </div>
                </div>
                <div className="tutor-earn-chart">
                  {chartBars.every((bar) => bar.amount === 0) ? (
                    <div className="tutor-earn-empty">No collected payments in this period yet.</div>
                  ) : (
                    <>
                      <div className="tutor-earn-chart-bars">
                        {chartBars.map((bar) => (
                          <div key={bar.key} className="tutor-earn-chart-group">
                            <div className="tutor-earn-chart-wrap">
                              <div
                                className={`tutor-earn-chart-bar${bar.isCurrent ? ' is-current' : ''}`}
                                style={{ height: `${chartBarHeight(bar.amount, maxChartAmount)}%` }}
                              >
                                <span className="tutor-earn-chart-val">{formatPeso(bar.amount)}</span>
                              </div>
                            </div>
                            <span
                              className={`tutor-earn-chart-label${bar.isCurrent ? ' is-current' : ''}`}
                            >
                              {bar.label}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          marginTop: 10,
                          fontSize: 10,
                          color: 'var(--text-ghost)',
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 3,
                            borderRadius: 2,
                            background: 'rgba(6,182,212,0.5)',
                          }}
                        />
                        Collected session fees
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="tutor-earn-section">
                <div className="tutor-earn-section-header">
                  <span className="tutor-earn-section-title">
                    <Icon icon="ph:list-dashes" width={16} style={{ color: '#06b6d4' }} />
                    Transaction History
                  </span>
                </div>
                {filteredTransactions.length === 0 ? (
                  <div className="tutor-earn-empty">
                    {transactions.length === 0
                      ? 'Session payments will appear here after students submit GCash/Maya payment.'
                      : 'No transactions match your search.'}
                  </div>
                ) : (
                  <div>
                    {filteredTransactions.slice(0, VISIBLE_TRANSACTIONS).map((transaction) => (
                      <div key={transaction.id} className="tutor-earn-tx-row">
                        <div
                          className="tutor-earn-tx-avatar"
                          style={{
                            background: transaction.avatarStyle.background,
                            color: transaction.avatarStyle.color,
                          }}
                        >
                          {transaction.initials}
                        </div>
                        <div className="tutor-earn-tx-info">
                          <div className="tutor-earn-tx-title">{transaction.title}</div>
                          <div className="tutor-earn-tx-desc">{transaction.description}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div
                            className={`tutor-earn-tx-amount ${transaction.kind === 'credit' ? 'credit' : transaction.kind === 'refunded' ? 'refunded' : 'pending'}`}
                          >
                            {transaction.kind === 'refunded' ? '−' : '+'}
                            {formatPeso(transaction.amount)}
                          </div>
                          <span className={`tutor-earn-tx-status ${transaction.status}`}>
                            <Icon
                              icon={
                                transaction.status === 'paid'
                                  ? 'ph:check'
                                  : transaction.status === 'refunded'
                                    ? 'ph:arrow-counter-clockwise'
                                    : 'ph:clock'
                              }
                              width={8}
                            />
                            {transaction.statusLabel}
                          </span>
                        </div>
                      </div>
                    ))}
                    {filteredTransactions.length > VISIBLE_TRANSACTIONS && (
                      <div
                        style={{
                          padding: '12px 22px',
                          borderTop: '1px solid var(--border-subtle)',
                          textAlign: 'center',
                          fontSize: 11,
                          color: 'var(--text-faint)',
                        }}
                      >
                        Showing {VISIBLE_TRANSACTIONS} of {filteredTransactions.length} transactions
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="tutor-earn-side-stack">
              <div className="tutor-earn-side-card">
                <div className="tutor-earn-side-title">
                  <Icon icon="ph:chart-pie-slice-fill" width={16} style={{ color: '#8b5cf6' }} />
                  Earnings by Student
                </div>
                {studentBreakdown.length === 0 ? (
                  <div className="tutor-earn-empty" style={{ padding: '12px 0' }}>
                    No student earnings yet.
                  </div>
                ) : (
                  <>
                    <div className="tutor-earn-breakdown-bar">
                      {studentBreakdown.map((item) => (
                        <div
                          key={item.studentId}
                          className="tutor-earn-breakdown-seg"
                          style={{
                            width: `${item.percent}%`,
                            background: `linear-gradient(90deg, ${item.color}, ${item.color}cc)`,
                          }}
                        />
                      ))}
                    </div>
                    <div className="tutor-earn-breakdown-legend">
                      {studentBreakdown.map((item) => (
                        <div key={item.studentId} className="tutor-earn-breakdown-item">
                          <div
                            className="tutor-earn-breakdown-dot"
                            style={{ background: item.color }}
                          />
                          {item.studentName} · {formatPeso(item.amount)}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="tutor-earn-side-card">
                <div className="tutor-earn-side-title">
                  <Icon icon="ph:books-fill" width={16} style={{ color: '#06b6d4' }} />
                  Earnings by Subject
                </div>
                {subjectBreakdown.length === 0 ? (
                  <div className="tutor-earn-empty" style={{ padding: '12px 0' }}>
                    No subject earnings yet.
                  </div>
                ) : (
                  <div>
                    {subjectBreakdown.map((item) => (
                      <div key={item.subject} className="tutor-earn-subject-row">
                        <div className="tutor-earn-subject-meta">
                          <span className="tutor-earn-subject-label">
                            <Icon icon={item.icon} width={12} style={{ color: item.color }} />
                            {item.subject}
                          </span>
                          <span className="tutor-earn-subject-value">{formatPeso(item.amount)}</span>
                        </div>
                        <div className="tutor-earn-progress-bar">
                          <div
                            className="tutor-earn-progress-fill"
                            style={{
                              width: `${item.percent}%`,
                              background: `linear-gradient(90deg, ${item.color}, ${item.color}cc)`,
                            }}
                          />
                        </div>
                        <div className="tutor-earn-subject-hint">
                          {item.percent}% of total · {item.sessionCount} session
                          {item.sessionCount === 1 ? '' : 's'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="tutor-earn-side-card">
                <div className="tutor-earn-side-title">
                  <Icon icon="ph:bank-fill" width={16} style={{ color: '#f59e0b' }} />
                  Payment Details
                </div>
                <Link
                  to="/tutor/profile?mode=edit#tutor-credentials"
                  className={`tutor-earn-payout-card${hasGcash ? ' active' : ''}`}
                  style={{ marginBottom: 10 }}
                >
                  <div
                    className="tutor-earn-payout-icon"
                    style={{ background: 'rgba(16,185,129,0.1)' }}
                  >
                    <Icon icon="ph:wallet-fill" width={20} style={{ color: '#10b981' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      GCash
                      {hasGcash && (
                        <span
                          style={{
                            fontSize: 9,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: 'var(--success-bg)',
                            color: 'var(--success-text)',
                            fontWeight: 600,
                          }}
                        >
                          Active
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                      {hasGcash
                        ? maskPayoutNumber(tutor?.paymentGcash ?? '')
                        : 'Not configured — students pay you here'}
                    </div>
                  </div>
                  {hasGcash ? (
                    <Icon icon="ph:check-circle-fill" width={18} style={{ color: 'var(--success-text)' }} />
                  ) : (
                    <Icon icon="ph:pencil-simple" width={18} style={{ color: 'var(--text-faint)' }} />
                  )}
                </Link>

                <Link
                  to="/tutor/profile?mode=edit#tutor-credentials"
                  className={`tutor-earn-payout-card${hasMaya && !hasGcash ? ' active' : ''}`}
                >
                  <div
                    className="tutor-earn-payout-icon"
                    style={{ background: 'rgba(6,182,212,0.1)' }}
                  >
                    <Icon icon="ph:wallet-fill" width={20} style={{ color: '#06b6d4' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-tertiary)' }}>
                      Maya
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-ghost)', marginTop: 2 }}>
                      {hasMaya
                        ? maskPayoutNumber(tutor?.paymentMaya ?? '')
                        : 'Optional — add in profile'}
                    </div>
                  </div>
                  <Icon
                    icon={hasMaya ? 'ph:check-circle-fill' : 'ph:plus-circle'}
                    width={18}
                    style={{ color: hasMaya ? 'var(--success-text)' : 'var(--text-faint)' }}
                  />
                </Link>
              </div>

              <div className="tutor-earn-side-card">
                <div className="tutor-earn-side-title">
                  <Icon icon="ph:lightning-fill" width={16} style={{ color: '#f59e0b' }} />
                  Quick Stats
                </div>
                <div>
                  <div className="tutor-earn-quick-row">
                    <span className="tutor-earn-quick-label">
                      <Icon icon="ph:timer" width={13} style={{ color: '#06b6d4' }} />
                      Avg. per session
                    </span>
                    <span className="tutor-earn-quick-value mono">
                      {formatPeso(quickStats.avgPerSession)}
                    </span>
                  </div>
                  <div className="tutor-earn-quick-row">
                    <span className="tutor-earn-quick-label">
                      <Icon icon="ph:clock" width={13} style={{ color: '#8b5cf6' }} />
                      Hourly rate
                    </span>
                    <span className="tutor-earn-quick-value mono">
                      {formatPeso(quickStats.hourlyRate)}/hr
                    </span>
                  </div>
                  <div className="tutor-earn-quick-row">
                    <span className="tutor-earn-quick-label">
                      <Icon icon="ph:calendar-check" width={13} style={{ color: '#f59e0b' }} />
                      This month sessions
                    </span>
                    <span className="tutor-earn-quick-value">{quickStats.sessionsThisMonth}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )
}

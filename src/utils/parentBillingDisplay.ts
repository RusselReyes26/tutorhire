import type { Appointment } from '@/types/appointment'
import { getParentChildTheme } from '@/utils/parentChildTheme'
import { getInitials } from '@/utils/studentUi'
import {
  awaitingAmount,
  buildMonthlyEarningsChart,
  buildStudentEarningsBreakdown,
  collectedAmount,
  formatPeso,
  type EarningsChartRange,
  type MonthlyEarningsBar,
} from '@/utils/tutorEarningsDisplay'

export type ParentBillingTab = 'overview' | 'transactions'

export { formatPeso, type EarningsChartRange, type MonthlyEarningsBar }

export interface ParentBillingSummary {
  spentThisMonth: number
  totalSpent: number
  avgPerMonth: number
  pendingPayment: number
  pendingSessionCount: number
  paidSessionCount: number
}

export interface ParentChildSpend {
  studentId: string
  studentName: string
  initials: string
  color: string
  colorAlt: string
  spent: number
  sessions: number
  percent: number
}

export interface ParentBillingTransaction {
  id: string
  appointmentId: string
  description: string
  detail: string
  amount: number
  displayAmount: string
  type: 'session' | 'refund' | 'pending'
  date: string
  sortAt: number
  searchText: string
}

export interface UpcomingCharge {
  id: string
  subject: string
  tutor: string
  child: string
  date: string
  time: string
  amount: number
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function paymentDate(appointment: Appointment): string {
  return (
    appointment.balancePaidAt ??
    appointment.paymentSubmittedAt ??
    appointment.scheduledAt
  )
}

function relevantAppointments(appointments: Appointment[]): Appointment[] {
  return appointments.filter(
    (a) => a.status !== 'declined' && a.status !== 'cancelled',
  )
}

export function buildParentBillingSummary(appointments: Appointment[]): ParentBillingSummary {
  const relevant = relevantAppointments(appointments)
  const now = new Date()
  const thisMonth = monthKey(now)
  const lookbackMonths = 6

  let spentThisMonth = 0
  let totalSpent = 0
  let pendingPayment = 0
  let pendingSessionCount = 0
  let paidSessionCount = 0

  const monthlyTotals = new Map<string, number>()

  for (const appointment of relevant) {
    const collected = collectedAmount(appointment)
    const awaiting = awaitingAmount(appointment)

    if (collected > 0) {
      totalSpent += collected
      paidSessionCount += 1
      const paidMonth = monthKey(new Date(paymentDate(appointment)))
      if (paidMonth === thisMonth) spentThisMonth += collected
      monthlyTotals.set(paidMonth, (monthlyTotals.get(paidMonth) ?? 0) + collected)
    }

    if (awaiting > 0) {
      pendingPayment += awaiting
      pendingSessionCount += 1
    }
  }

  // Average over the full lookback window (include ₱0 months), matching the "Last 6 months" label.
  let spentLast6Months = 0
  for (let i = 0; i < lookbackMonths; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    spentLast6Months += monthlyTotals.get(monthKey(date)) ?? 0
  }
  const avgPerMonth = Math.round(spentLast6Months / lookbackMonths)

  return {
    spentThisMonth,
    totalSpent,
    avgPerMonth,
    pendingPayment,
    pendingSessionCount,
    paidSessionCount,
  }
}

export function buildParentMonthlySpendingChart(
  appointments: Appointment[],
  range: EarningsChartRange = '6m',
): MonthlyEarningsBar[] {
  return buildMonthlyEarningsChart(relevantAppointments(appointments), range)
}

export function buildParentChildSpend(appointments: Appointment[]): ParentChildSpend[] {
  const relevant = relevantAppointments(appointments)
  const breakdown = buildStudentEarningsBreakdown(relevant)
  const sessionCounts = new Map<string, number>()

  for (const appointment of relevant) {
    if (collectedAmount(appointment) <= 0) continue
    sessionCounts.set(
      appointment.studentId,
      (sessionCounts.get(appointment.studentId) ?? 0) + 1,
    )
  }

  return breakdown.map((item) => {
    const theme = getParentChildTheme(item.studentName)
    return {
      studentId: item.studentId,
      studentName: item.studentName,
      initials: getInitials(item.studentName),
      color: theme.color,
      colorAlt: theme.colorAlt,
      spent: item.amount,
      sessions: sessionCounts.get(item.studentId) ?? 0,
      percent: item.percent,
    }
  })
}

export function buildUpcomingCharges(appointments: Appointment[]): UpcomingCharge[] {
  const now = Date.now()

  return appointments
    .filter((a) => {
      if (a.status !== 'pending' && a.status !== 'confirmed') return false
      if (new Date(a.scheduledAt).getTime() <= now) return false
      return awaitingAmount(a) > 0
    })
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 6)
    .map((a) => {
      const scheduled = new Date(a.scheduledAt)
      return {
        id: a.id,
        subject: a.subject,
        tutor: a.tutorName,
        child: a.studentName.split(' ')[0],
        date: scheduled.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        time: scheduled.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
        amount: awaitingAmount(a),
      }
    })
}

export function buildParentBillingTransactions(
  appointments: Appointment[],
): ParentBillingTransaction[] {
  const items: ParentBillingTransaction[] = []

  for (const appointment of relevantAppointments(appointments)) {
    const collected = collectedAmount(appointment)
    const awaiting = awaitingAmount(appointment)
    const scheduled = new Date(appointment.scheduledAt)
    const date = scheduled.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    const detail = `${appointment.tutorName} — ${appointment.subject} (${appointment.studentName.split(' ')[0]})`
    const searchText =
      `${appointment.tutorName} ${appointment.subject} ${appointment.studentName} ${appointment.id}`.toLowerCase()

    if (appointment.paymentStatus === 'refunded') {
      items.push({
        id: `${appointment.id}-refund`,
        appointmentId: appointment.id,
        description: `Refund — ${appointment.subject}`,
        detail,
        amount: appointment.sessionFee,
        displayAmount: `+${formatPeso(appointment.sessionFee)}`,
        type: 'refund',
        date,
        sortAt: new Date(appointment.refundMarkedAt ?? appointment.scheduledAt).getTime(),
        searchText,
      })
      continue
    }

    if (collected > 0) {
      items.push({
        id: `${appointment.id}-paid`,
        appointmentId: appointment.id,
        description: detail,
        detail: `${date} · Paid via ${appointment.paymentMethod?.toUpperCase() ?? 'GCash/Maya'}`,
        amount: -collected,
        displayAmount: formatPeso(collected),
        type: 'session',
        date,
        sortAt: new Date(paymentDate(appointment)).getTime(),
        searchText,
      })
    }

    if (
      awaiting > 0 &&
      (appointment.status === 'pending' || appointment.status === 'confirmed')
    ) {
      items.push({
        id: `${appointment.id}-pending`,
        appointmentId: appointment.id,
        description: `Pending — ${appointment.subject}`,
        detail: `${appointment.tutorName} · ${appointment.studentName.split(' ')[0]} · ${date}`,
        amount: -awaiting,
        displayAmount: formatPeso(awaiting),
        type: 'pending',
        date,
        sortAt: new Date(appointment.scheduledAt).getTime(),
        searchText,
      })
    }
  }

  return items.sort((a, b) => b.sortAt - a.sortAt)
}

export function filterParentBillingTransactions(
  transactions: ParentBillingTransaction[],
  query: string,
): ParentBillingTransaction[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return transactions
  return transactions.filter((t) => t.searchText.includes(normalized))
}

export function chartBarHeight(amount: number, maxAmount: number): number {
  if (maxAmount <= 0) return 4
  return Math.max(4, Math.round((amount / maxAmount) * 100))
}

import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import { getSubjectIcon } from '@/utils/tutorProfileDisplay'

export type EarningsChartRange = '6m' | '1y'
export type EarningsTransactionStatus = 'paid' | 'pending' | 'refunded'

export interface EarningsSummary {
  totalCollected: number
  awaitingPayment: number
  collectedThisMonth: number
  outstandingBalance: number
  sinceLabel: string
  awaitingSessionCount: number
  monthChange: number
  todayChange: number
}

export interface EarningsTransaction {
  id: string
  appointmentId: string
  title: string
  description: string
  amount: number
  kind: 'credit' | 'pending' | 'refunded'
  status: EarningsTransactionStatus
  statusLabel: string
  studentId: string
  studentName: string
  initials: string
  avatarStyle: { background: string; color: string }
  scheduledAt: string
  searchText: string
}

export interface MonthlyEarningsBar {
  key: string
  label: string
  amount: number
  isCurrent: boolean
}

export interface StudentEarningsBreakdown {
  studentId: string
  studentName: string
  amount: number
  percent: number
  color: string
}

export interface SubjectEarningsBreakdown {
  subject: string
  amount: number
  percent: number
  sessionCount: number
  icon: string
  color: string
}

export interface EarningsQuickStats {
  avgPerSession: number
  hourlyRate: number
  sessionsThisMonth: number
}

const BREAKDOWN_COLORS = ['#8b5cf6', '#f43f5e', '#f59e0b', '#06b6d4', '#10b981', '#ec4899']

function isCountableAppointment(appointment: Appointment): boolean {
  return (
    appointment.status !== 'declined' &&
    appointment.status !== 'cancelled' &&
    appointment.paymentStatus !== 'unpaid'
  )
}

export function collectedAmount(appointment: Appointment): number {
  if (appointment.paymentStatus === 'refunded') return 0
  if (appointment.paymentStatus === 'paid') return appointment.sessionFee
  if (appointment.paymentStatus === 'balance_due') return appointment.amountRequiredNow
  if (appointment.paymentStatus === 'proof_submitted') return appointment.amountRequiredNow
  return 0
}

export function awaitingAmount(appointment: Appointment): number {
  if (appointment.paymentStatus === 'refunded') return 0
  if (appointment.paymentStatus === 'paid') return 0
  if (appointment.paymentStatus === 'balance_due') return appointment.balanceDue
  if (appointment.paymentStatus === 'proof_submitted') {
    if (appointment.status === 'pending') return Math.max(0, appointment.sessionFee - appointment.amountRequiredNow)
    return 0
  }
  if (appointment.paymentStatus === 'unpaid' && appointment.status === 'pending') {
    return appointment.sessionFee
  }
  return 0
}

export function outstandingBalanceAmount(appointment: Appointment): number {
  if (appointment.paymentStatus === 'balance_due') return appointment.balanceDue
  return 0
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function monthLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short' })
}

function paymentDate(appointment: Appointment): string {
  return (
    appointment.balancePaidAt ??
    appointment.paymentSubmittedAt ??
    appointment.scheduledAt
  )
}

function transactionStatus(appointment: Appointment): EarningsTransactionStatus {
  if (appointment.paymentStatus === 'refunded') return 'refunded'
  if (appointment.paymentStatus === 'paid') return 'paid'
  return 'pending'
}

function transactionStatusLabel(status: EarningsTransactionStatus): string {
  if (status === 'paid') return 'Paid'
  if (status === 'refunded') return 'Refunded'
  return 'Pending'
}

export function formatPeso(amount: number): string {
  return `₱${Math.round(amount).toLocaleString('en-PH')}`
}

export function maskPayoutNumber(value: string): string {
  const digits = value.replace(/\D/g, '')
  if (!digits) return 'Not configured'
  if (digits.length <= 7) return value
  return `${digits.slice(0, 4)}-XXX-${digits.slice(-4)}`
}

export function buildEarningsSummary(appointments: Appointment[]): EarningsSummary {
  const relevant = appointments.filter(
    (appointment) =>
      appointment.status !== 'declined' && appointment.status !== 'cancelled',
  )

  const paidOrPartial = relevant.filter(
    (appointment) =>
      appointment.paymentStatus === 'paid' ||
      appointment.paymentStatus === 'balance_due' ||
      appointment.paymentStatus === 'proof_submitted',
  )

  const firstPayment = paidOrPartial
    .map((appointment) => paymentDate(appointment))
    .sort()[0]

  const sinceDate = firstPayment ? new Date(firstPayment) : new Date()
  const sinceLabel = firstPayment
    ? `Since ${sinceDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`
    : 'No payments yet'

  const now = new Date()
  const thisMonth = monthKey(now)
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonth = monthKey(lastMonthDate)

  let totalCollected = 0
  let awaitingPayment = 0
  let collectedThisMonth = 0
  let outstandingBalance = 0
  let collectedLastMonth = 0
  let collectedToday = 0
  let awaitingSessionCount = 0

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  for (const appointment of relevant) {
    const collected = collectedAmount(appointment)
    const awaiting = awaitingAmount(appointment)
    const outstanding = outstandingBalanceAmount(appointment)
    const paidAt = paymentDate(appointment)
    const paidMonth = monthKey(new Date(paidAt))

    totalCollected += collected
    awaitingPayment += awaiting
    outstandingBalance += outstanding

    if (awaiting > 0) awaitingSessionCount += 1

    if (collected > 0) {
      if (paidMonth === thisMonth) collectedThisMonth += collected
      if (paidMonth === lastMonth) collectedLastMonth += collected
      if (new Date(paidAt) >= todayStart) collectedToday += collected
    }
  }

  return {
    totalCollected,
    awaitingPayment,
    collectedThisMonth,
    outstandingBalance,
    sinceLabel,
    awaitingSessionCount,
    monthChange: collectedThisMonth - collectedLastMonth,
    todayChange: collectedToday,
  }
}

export function buildEarningsTransactions(appointments: Appointment[]): EarningsTransaction[] {
  return appointments
    .filter(isCountableAppointment)
    .map((appointment) => {
      const status = transactionStatus(appointment)
      const collected = collectedAmount(appointment)
      const awaiting = awaitingAmount(appointment)
      const amount = status === 'paid' ? collected : status === 'refunded' ? appointment.sessionFee : Math.max(collected, awaiting)

      const scheduled = new Date(appointment.scheduledAt)
      const description = `${appointment.subject} · ${appointment.durationMinutes} min · ${scheduled.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })}`

      const kind: EarningsTransaction['kind'] =
        status === 'refunded' ? 'refunded' : status === 'paid' ? 'credit' : 'pending'

      return {
        id: appointment.id,
        appointmentId: appointment.id,
        title: `Session with ${appointment.studentName}`,
        description,
        amount,
        kind,
        status,
        statusLabel: transactionStatusLabel(status),
        studentId: appointment.studentId,
        studentName: appointment.studentName,
        initials: getInitials(appointment.studentName),
        avatarStyle: getAvatarStyle(appointment.studentId),
        scheduledAt: appointment.scheduledAt,
        searchText: `${appointment.studentName} ${appointment.subject}`.toLowerCase(),
      }
    })
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
}

export function filterEarningsTransactions(
  transactions: EarningsTransaction[],
  query: string,
): EarningsTransaction[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return transactions
  return transactions.filter((transaction) => transaction.searchText.includes(normalized))
}

export function buildMonthlyEarningsChart(
  appointments: Appointment[],
  range: EarningsChartRange,
): MonthlyEarningsBar[] {
  const months = range === '6m' ? 6 : 12
  const now = new Date()
  const bars: MonthlyEarningsBar[] = []

  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = monthKey(date)
    let amount = 0

    for (const appointment of appointments) {
      if (appointment.paymentStatus === 'refunded') continue
      const collected = collectedAmount(appointment)
      if (collected <= 0) continue
      if (monthKey(new Date(paymentDate(appointment))) === key) {
        amount += collected
      }
    }

    bars.push({
      key,
      label: monthLabel(date),
      amount,
      isCurrent: i === 0,
    })
  }

  return bars
}

export function buildStudentEarningsBreakdown(
  appointments: Appointment[],
): StudentEarningsBreakdown[] {
  const totals = new Map<string, { name: string; amount: number }>()

  for (const appointment of appointments) {
    const collected = collectedAmount(appointment)
    if (collected <= 0) continue
    const existing = totals.get(appointment.studentId)
    if (existing) {
      existing.amount += collected
    } else {
      totals.set(appointment.studentId, {
        name: appointment.studentName,
        amount: collected,
      })
    }
  }

  const grandTotal = [...totals.values()].reduce((sum, item) => sum + item.amount, 0)
  if (grandTotal <= 0) return []

  return [...totals.entries()]
    .map(([studentId, item], index) => ({
      studentId,
      studentName: item.name,
      amount: item.amount,
      percent: Math.round((item.amount / grandTotal) * 1000) / 10,
      color: BREAKDOWN_COLORS[index % BREAKDOWN_COLORS.length],
    }))
    .sort((a, b) => b.amount - a.amount)
}

export function buildSubjectEarningsBreakdown(
  appointments: Appointment[],
): SubjectEarningsBreakdown[] {
  const totals = new Map<string, { amount: number; sessions: number }>()

  for (const appointment of appointments) {
    const collected = collectedAmount(appointment)
    if (collected <= 0) continue
    const existing = totals.get(appointment.subject)
    if (existing) {
      existing.amount += collected
      existing.sessions += 1
    } else {
      totals.set(appointment.subject, { amount: collected, sessions: 1 })
    }
  }

  const grandTotal = [...totals.values()].reduce((sum, item) => sum + item.amount, 0)
  if (grandTotal <= 0) return []

  return [...totals.entries()]
    .map(([subject, item], index) => ({
      subject,
      amount: item.amount,
      percent: Math.round((item.amount / grandTotal) * 1000) / 10,
      sessionCount: item.sessions,
      icon: getSubjectIcon(subject),
      color: BREAKDOWN_COLORS[index % BREAKDOWN_COLORS.length],
    }))
    .sort((a, b) => b.amount - a.amount)
}

export function buildEarningsQuickStats(
  appointments: Appointment[],
  tutor: TutorProfile | null,
): EarningsQuickStats {
  const now = new Date()
  const thisMonth = monthKey(now)

  const paidSessions = appointments.filter((appointment) => appointment.paymentStatus === 'paid')
  const totalCollected = paidSessions.reduce((sum, appointment) => sum + appointment.sessionFee, 0)
  const sessionsThisMonth = appointments.filter((appointment) => {
    if (appointment.status === 'declined' || appointment.status === 'cancelled') return false
    return monthKey(new Date(appointment.scheduledAt)) === thisMonth
  }).length

  return {
    avgPerSession:
      paidSessions.length > 0 ? Math.round(totalCollected / paidSessions.length) : 0,
    hourlyRate: tutor?.hourlyRate ?? 0,
    sessionsThisMonth,
  }
}

export function chartBarHeight(amount: number, maxAmount: number): number {
  if (maxAmount <= 0) return 2
  return Math.max(2, Math.round((amount / maxAmount) * 100))
}

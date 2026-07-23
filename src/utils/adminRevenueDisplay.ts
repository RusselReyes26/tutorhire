import type { Appointment } from '@/types/appointment'
import type { VerificationApplication } from '@/types/verification'
import { adminAvatarGradient } from '@/utils/adminUi'
import { collectedAmount } from '@/utils/tutorEarningsDisplay'
import { getInitials } from '@/utils/studentUi'
import { formatAdminPeso } from '@/utils/adminAnalyticsDisplay'

const MONTHS = 6

export type AdminRevenueTab = 'overview' | 'transactions'

export interface AdminRevenueSummary {
  totalVerificationRevenue: number
  pendingVerificationRevenue: number
  pendingVerificationCount: number
  verificationThisMonth: number
  verificationLastMonth: number
  momChangePercent: number
  approvedVerificationsCount: number
  sessionPaymentVolume: number
}

export interface MonthlyVerificationPoint {
  key: string
  label: string
  amount: number
  isCurrent: boolean
  color: string
}

export interface TutorEarningsRow {
  tutorId: string
  tutorName: string
  subject: string
  earned: number
  percent: number
  initials: string
  gradient: string
}

export interface AdminRevenueTransaction {
  id: string
  kind: 'verification' | 'session' | 'refund'
  title: string
  detail: string
  amount: number
  displayAmount: string
  status: 'completed' | 'refunded' | 'pending'
  statusLabel: string
  date: string
  sortAt: number
  searchText: string
}

const MONTH_SLICE_COLORS = ['#06b6d4', '#22d3ee', '#8b5cf6', '#a78bfa', '#10b981', '#f59e0b']

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function monthLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short' })
}

function lastNMonthKeys(count: number): { key: string; label: string; isCurrent: boolean }[] {
  const now = new Date()
  const items: { key: string; label: string; isCurrent: boolean }[] = []
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    items.push({
      key: monthKey(date),
      label: monthLabel(date),
      isCurrent: i === 0,
    })
  }
  return items
}

function verificationRevenueDate(app: VerificationApplication): string {
  return app.reviewedAt ?? app.submittedAt
}

function sessionPaymentDate(appointment: Appointment): string {
  return (
    appointment.balancePaidAt ??
    appointment.paymentSubmittedAt ??
    appointment.scheduledAt
  )
}

function formatTxnDate(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export { formatAdminPeso }

export function buildAdminRevenueSummary(
  applications: VerificationApplication[],
  appointments: Appointment[],
): AdminRevenueSummary {
  const now = new Date()
  const thisMonth = monthKey(now)
  const lastMonth = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1))

  const approved = applications.filter((app) => app.status === 'approved')
  const pending = applications.filter((app) => app.status === 'pending_review')

  let verificationThisMonth = 0
  let verificationLastMonth = 0
  let totalVerificationRevenue = 0
  let pendingVerificationRevenue = 0

  for (const app of approved) {
    totalVerificationRevenue += app.paymentAmount
    const key = monthKey(new Date(verificationRevenueDate(app)))
    if (key === thisMonth) verificationThisMonth += app.paymentAmount
    if (key === lastMonth) verificationLastMonth += app.paymentAmount
  }

  for (const app of pending) {
    pendingVerificationRevenue += app.paymentAmount
  }

  const momChangePercent =
    verificationLastMonth > 0
      ? Math.round(((verificationThisMonth - verificationLastMonth) / verificationLastMonth) * 1000) / 10
      : verificationThisMonth > 0
        ? 100
        : 0

  let sessionPaymentVolume = 0
  for (const appointment of appointments) {
    sessionPaymentVolume += collectedAmount(appointment)
  }

  return {
    totalVerificationRevenue,
    pendingVerificationRevenue,
    pendingVerificationCount: pending.length,
    verificationThisMonth,
    verificationLastMonth,
    momChangePercent,
    approvedVerificationsCount: approved.length,
    sessionPaymentVolume,
  }
}

export function buildMonthlyVerificationPoints(
  applications: VerificationApplication[],
): MonthlyVerificationPoint[] {
  const months = lastNMonthKeys(MONTHS)
  const totals = new Map<string, number>()
  for (const m of months) totals.set(m.key, 0)

  for (const app of applications) {
    if (app.status !== 'approved') continue
    const key = monthKey(new Date(verificationRevenueDate(app)))
    const bucket = totals.get(key)
    if (bucket != null) totals.set(key, bucket + app.paymentAmount)
  }

  return months.map((m, index) => ({
    key: m.key,
    label: m.label,
    amount: totals.get(m.key) ?? 0,
    isCurrent: m.isCurrent,
    color: MONTH_SLICE_COLORS[index % MONTH_SLICE_COLORS.length],
  }))
}

export function buildTutorEarningsRows(appointments: Appointment[]): TutorEarningsRow[] {
  const byTutor = new Map<
    string,
    { tutorName: string; earned: number; subjects: Map<string, number> }
  >()

  for (const appointment of appointments) {
    const collected = collectedAmount(appointment)
    if (collected <= 0) continue
    const existing = byTutor.get(appointment.tutorId) ?? {
      tutorName: appointment.tutorName,
      earned: 0,
      subjects: new Map<string, number>(),
    }
    existing.earned += collected
    existing.subjects.set(
      appointment.subject,
      (existing.subjects.get(appointment.subject) ?? 0) + collected,
    )
    byTutor.set(appointment.tutorId, existing)
  }

  const rows = Array.from(byTutor.entries()).map(([tutorId, data]) => {
    let topSubject = '—'
    let topAmount = 0
    for (const [subject, amount] of data.subjects) {
      if (amount > topAmount) {
        topAmount = amount
        topSubject = subject
      }
    }
    return {
      tutorId,
      tutorName: data.tutorName,
      subject: topSubject,
      earned: data.earned,
      percent: 0,
      initials: getInitials(data.tutorName),
      gradient: adminAvatarGradient(tutorId),
    }
  })

  rows.sort((a, b) => b.earned - a.earned)
  const total = rows.reduce((sum, row) => sum + row.earned, 0) || 1
  return rows.slice(0, 5).map((row) => ({
    ...row,
    percent: Math.round((row.earned / total) * 1000) / 10,
  }))
}

export function buildAdminRevenueTransactions(
  applications: VerificationApplication[],
  appointments: Appointment[],
): AdminRevenueTransaction[] {
  const items: AdminRevenueTransaction[] = []

  for (const app of applications) {
    const at = app.submittedAt
    const isApproved = app.status === 'approved'
    const isPending = app.status === 'pending_review'
    if (!isApproved && !isPending) continue

    items.push({
      id: `ver-${app.id}`,
      kind: 'verification',
      title: `${app.tutorName} — Tutor verification`,
      detail: `${app.id} · ${app.email} · ${formatTxnDate(at)}`,
      amount: app.paymentAmount,
      displayAmount: formatAdminPeso(app.paymentAmount),
      status: isApproved ? 'completed' : 'pending',
      statusLabel: isApproved ? 'completed' : 'pending review',
      date: formatTxnDate(at),
      sortAt: new Date(at).getTime(),
      searchText: [
        app.id,
        app.tutorName,
        app.email,
        app.legalName,
        'verification',
        app.credentialId ?? '',
      ]
        .join(' ')
        .toLowerCase(),
    })
  }

  for (const appointment of appointments) {
    const collected = collectedAmount(appointment)
    const isRefund = appointment.paymentStatus === 'refunded'
    const isPending =
      !isRefund &&
      collected <= 0 &&
      (appointment.paymentStatus === 'proof_submitted' ||
        appointment.paymentStatus === 'balance_due' ||
        appointment.paymentStatus === 'unpaid')

    if (!isRefund && collected <= 0 && !isPending) continue

    const at = sessionPaymentDate(appointment)
    const payer = appointment.parentId ? appointment.studentName : appointment.studentName
    const method = appointment.paymentMethod?.toUpperCase() ?? 'GCash/Maya'
    const ref = appointment.paymentReference ?? appointment.id

    if (isRefund) {
      items.push({
        id: `ref-${appointment.id}`,
        kind: 'refund',
        title: `${appointment.tutorName} — ${appointment.subject}`,
        detail: `${ref} · ${payer} · ${method} · ${formatTxnDate(at)}`,
        amount: appointment.sessionFee,
        displayAmount: `-${formatAdminPeso(appointment.sessionFee)}`,
        status: 'refunded',
        statusLabel: 'refunded',
        date: formatTxnDate(appointment.refundMarkedAt ?? at),
        sortAt: new Date(appointment.refundMarkedAt ?? at).getTime(),
        searchText: [
          appointment.id,
          ref,
          appointment.tutorName,
          appointment.studentName,
          appointment.subject,
          payer,
          method,
          'refund',
        ]
          .join(' ')
          .toLowerCase(),
      })
      continue
    }

    if (isPending) {
      const due = appointment.amountRequiredNow || appointment.sessionFee
      items.push({
        id: `pend-${appointment.id}`,
        kind: 'session',
        title: `${appointment.tutorName} — ${appointment.subject}`,
        detail: `${ref} · ${payer} · Awaiting payment · ${formatTxnDate(at)}`,
        amount: due,
        displayAmount: formatAdminPeso(due),
        status: 'pending',
        statusLabel: 'pending',
        date: formatTxnDate(at),
        sortAt: new Date(at).getTime(),
        searchText: [
          appointment.id,
          ref,
          appointment.tutorName,
          appointment.studentName,
          appointment.subject,
          payer,
          'pending',
        ]
          .join(' ')
          .toLowerCase(),
      })
      continue
    }

    items.push({
      id: `ses-${appointment.id}`,
      kind: 'session',
      title: `${appointment.tutorName} — ${appointment.subject}`,
      detail: `${ref} · ${payer} · ${method} · ${formatTxnDate(at)}`,
      amount: collected,
      displayAmount: `+${formatAdminPeso(collected)}`,
      status: 'completed',
      statusLabel: 'completed',
      date: formatTxnDate(at),
      sortAt: new Date(at).getTime(),
      searchText: [
        appointment.id,
        ref,
        appointment.tutorName,
        appointment.studentName,
        appointment.subject,
        payer,
        method,
      ]
        .join(' ')
        .toLowerCase(),
    })
  }

  return items.sort((a, b) => b.sortAt - a.sortAt)
}

export function filterAdminRevenueTransactions(
  transactions: AdminRevenueTransaction[],
  query: string,
): AdminRevenueTransaction[] {
  const q = query.trim().toLowerCase()
  if (!q) return transactions
  return transactions.filter((txn) => txn.searchText.includes(q))
}

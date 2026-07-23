import type { AppUser } from '@/types'
import type { Appointment } from '@/types/appointment'
import type { VerificationApplication } from '@/types/verification'

const MONTHS = 6

export interface AdminAnalyticsSummary {
  signupsThisMonth: number
  signupsLastMonth: number
  totalSignups: number
  completedSessions: number
  upcomingSessions: number
  cancelledSessions: number
  verificationRevenue: number
  /** Platform revenue = verification fees only */
  totalRevenue: number
  revenueThisMonth: number
}

export interface MonthlySignupBar {
  key: string
  label: string
  student: number
  parent: number
  tutor: number
  total: number
  isCurrent: boolean
}

export interface MonthlySessionBar {
  key: string
  label: string
  completed: number
  booked: number
  cancelled: number
  isCurrent: boolean
}

export interface MonthlyRevenueBar {
  key: string
  label: string
  verification: number
  total: number
  isCurrent: boolean
}

export interface RoleSignupShare {
  role: string
  label: string
  count: number
  percent: number
  color: string
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function monthLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short' })
}

function lastNMonthKeys(count: number): { key: string; label: string; date: Date; isCurrent: boolean }[] {
  const now = new Date()
  const items: { key: string; label: string; date: Date; isCurrent: boolean }[] = []
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    items.push({
      key: monthKey(date),
      label: monthLabel(date),
      date,
      isCurrent: i === 0,
    })
  }
  return items
}

export function formatAdminPeso(amount: number): string {
  return `₱${Math.round(amount).toLocaleString('en-PH')}`
}

export function buildAdminAnalyticsSummary(
  users: AppUser[],
  appointments: Appointment[],
  applications: VerificationApplication[],
): AdminAnalyticsSummary {
  const now = new Date()
  const thisMonth = monthKey(now)
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonth = monthKey(lastMonthDate)

  let signupsThisMonth = 0
  let signupsLastMonth = 0

  for (const user of users) {
    if (!user.createdAt) continue
    const key = monthKey(new Date(user.createdAt))
    if (key === thisMonth) signupsThisMonth += 1
    if (key === lastMonth) signupsLastMonth += 1
  }

  const nowMs = Date.now()
  let completedSessions = 0
  let upcomingSessions = 0
  let cancelledSessions = 0
  let revenueThisMonth = 0

  for (const appointment of appointments) {
    if (appointment.status === 'completed') completedSessions += 1
    if (appointment.status === 'cancelled' || appointment.status === 'declined') {
      cancelledSessions += 1
    }
    if (
      (appointment.status === 'pending' || appointment.status === 'confirmed') &&
      new Date(appointment.scheduledAt).getTime() > nowMs
    ) {
      upcomingSessions += 1
    }
  }

  const verificationRevenue = applications
    .filter((app) => app.status === 'approved')
    .reduce((sum, app) => sum + app.paymentAmount, 0)

  for (const app of applications.filter((a) => a.status === 'approved')) {
    const at = app.reviewedAt ?? app.submittedAt
    if (monthKey(new Date(at)) === thisMonth) {
      revenueThisMonth += app.paymentAmount
    }
  }

  return {
    signupsThisMonth,
    signupsLastMonth,
    totalSignups: users.length,
    completedSessions,
    upcomingSessions,
    cancelledSessions,
    verificationRevenue,
    totalRevenue: verificationRevenue,
    revenueThisMonth,
  }
}

export function buildMonthlySignupBars(users: AppUser[]): MonthlySignupBar[] {
  const months = lastNMonthKeys(MONTHS)
  const counts = new Map<string, { student: number; parent: number; tutor: number }>()
  for (const m of months) {
    counts.set(m.key, { student: 0, parent: 0, tutor: 0 })
  }

  for (const user of users) {
    if (!user.createdAt) continue
    const key = monthKey(new Date(user.createdAt))
    const bucket = counts.get(key)
    if (!bucket) continue
    if (user.role === 'student') bucket.student += 1
    else if (user.role === 'parent') bucket.parent += 1
    else if (user.role === 'tutor') bucket.tutor += 1
  }

  return months.map((m) => {
    const c = counts.get(m.key) ?? { student: 0, parent: 0, tutor: 0 }
    return {
      key: m.key,
      label: m.label,
      student: c.student,
      parent: c.parent,
      tutor: c.tutor,
      total: c.student + c.parent + c.tutor,
      isCurrent: m.isCurrent,
    }
  })
}

export function buildRoleSignupShares(users: AppUser[]): RoleSignupShare[] {
  const totals = { student: 0, parent: 0, tutor: 0 }
  for (const user of users) {
    if (user.role === 'student') totals.student += 1
    else if (user.role === 'parent') totals.parent += 1
    else if (user.role === 'tutor') totals.tutor += 1
  }
  const grand = totals.student + totals.parent + totals.tutor || 1
  const defs: Array<{ role: string; label: string; color: string }> = [
    { role: 'student', label: 'Students', color: '#8b5cf6' },
    { role: 'parent', label: 'Parents', color: '#f59e0b' },
    { role: 'tutor', label: 'Tutors', color: '#06b6d4' },
  ]
  return defs
    .map((def) => ({
      ...def,
      count: totals[def.role as keyof typeof totals],
      percent: Math.round((totals[def.role as keyof typeof totals] / grand) * 1000) / 10,
    }))
    .filter((item) => item.count > 0)
}

export function buildMonthlySessionBars(appointments: Appointment[]): MonthlySessionBar[] {
  const months = lastNMonthKeys(MONTHS)
  const counts = new Map<string, { completed: number; booked: number; cancelled: number }>()
  for (const m of months) {
    counts.set(m.key, { completed: 0, booked: 0, cancelled: 0 })
  }

  for (const appointment of appointments) {
    const key = monthKey(new Date(appointment.scheduledAt))
    const bucket = counts.get(key)
    if (!bucket) continue
    if (appointment.status === 'completed') bucket.completed += 1
    else if (appointment.status === 'cancelled' || appointment.status === 'declined') {
      bucket.cancelled += 1
    } else if (appointment.status === 'pending' || appointment.status === 'confirmed') {
      bucket.booked += 1
    }
  }

  return months.map((m) => {
    const c = counts.get(m.key) ?? { completed: 0, booked: 0, cancelled: 0 }
    return { key: m.key, label: m.label, ...c, isCurrent: m.isCurrent }
  })
}

export function buildMonthlyRevenueBars(
  _appointments: Appointment[],
  applications: VerificationApplication[],
): MonthlyRevenueBar[] {
  const months = lastNMonthKeys(MONTHS)
  const totals = new Map<string, number>()
  for (const m of months) {
    totals.set(m.key, 0)
  }

  for (const app of applications) {
    if (app.status !== 'approved') continue
    const key = monthKey(new Date(app.reviewedAt ?? app.submittedAt))
    const current = totals.get(key)
    if (current !== undefined) totals.set(key, current + app.paymentAmount)
  }

  return months.map((m) => {
    const verification = totals.get(m.key) ?? 0
    return {
      key: m.key,
      label: m.label,
      verification,
      total: verification,
      isCurrent: m.isCurrent,
    }
  })
}

export function analyticsBarHeight(value: number, max: number): number {
  if (max <= 0) return 4
  return Math.max(4, Math.round((value / max) * 128))
}

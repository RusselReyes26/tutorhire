import type { AdminAuditEvent } from '@/types/adminAuditEvent'
import type { AppUser } from '@/types'
import type { Appointment } from '@/types/appointment'
import type { PlatformAnnouncement } from '@/types/platformAnnouncement'
import type { VerificationApplication } from '@/types/verification'
import type { UserReport } from '@/types/userReport'
import type { TutorProfile } from '@/types/tutor'
import { REPORT_CATEGORY_LABELS, REPORT_STATUS_LABELS } from '@/types/userReport'
import { adminAvatarGradient } from '@/utils/adminUi'
import { getInitials } from '@/utils/studentUi'
import type { ParentVerificationApplication } from '@/types/parentVerification'
import { announcementAudienceLabel } from '@/services/platformAnnouncements'

export const AUDIT_NOTICE_COLLAPSED_KEY = 'tutorhire-admin-audit-notice-collapsed'

export type AuditActionCategory = 'all' | 'tutor' | 'parent' | 'content' | 'payment' | 'account'
export type AuditSeverity = 'high' | 'medium' | 'low'

export interface AuditActionTypeOption {
  value: AuditActionCategory
  label: string
}

export interface AuditSeverityOption {
  value: 'all' | AuditSeverity
  label: string
  color?: string
}

export interface AdminAuditEntry {
  id: string
  occurredAt: string
  timestampLabel: string
  adminId: string
  adminName: string
  adminInitials: string
  adminGradient: string
  action: string
  actionLabel: string
  actionCategory: Exclude<AuditActionCategory, 'all'>
  severity: AuditSeverity
  target: string
  detail: string
  referenceId: string
  sortAt: number
  searchText: string
}

export interface AdminAuditSummary {
  totalEvents: number
  todayEvents: number
  highSeverityCount: number
  last24HoursCount: number
}

export interface AdminAuditActionCount {
  label: string
  count: number
  color: string
}

export interface AdminAuditAdminActivity {
  adminId: string
  adminName: string
  initials: string
  gradient: string
  count: number
}

export const AUDIT_ACTION_TYPES: AuditActionTypeOption[] = [
  { value: 'all', label: 'All Actions' },
  { value: 'tutor', label: 'Tutor Management' },
  { value: 'parent', label: 'Parent Verification' },
  { value: 'content', label: 'Content / Moderation' },
  { value: 'payment', label: 'Payment / Refund' },
  { value: 'account', label: 'Account Discipline' },
]

export const AUDIT_SEVERITY_LEVELS: AuditSeverityOption[] = [
  { value: 'all', label: 'All Severity' },
  { value: 'high', label: 'High', color: '#f59e0b' },
  { value: 'medium', label: 'Medium', color: '#06b6d4' },
  { value: 'low', label: 'Low', color: '#71717a' },
]

export interface AuditSeverityDefinition {
  level: AuditSeverity
  label: string
  description: string
  examples: string
}

export const AUDIT_SEVERITY_DEFINITIONS: AuditSeverityDefinition[] = [
  {
    level: 'high',
    label: 'High',
    description: 'Critical actions that materially affect users, payments, or platform trust.',
    examples: 'Refunds, verification rejection, permanent bans, tutor access revoked after a report.',
  },
  {
    level: 'medium',
    label: 'Medium',
    description: 'Standard admin review decisions on tutors, content, or user reports.',
    examples: 'Verification approval, credential review, report resolved, assignment deleted, parent verification.',
  },
  {
    level: 'low',
    label: 'Low',
    description: 'Routine administrative updates with minimal user impact.',
    examples: 'Publishing platform announcements.',
  },
]

const ACTION_CATEGORY_LABELS: Record<Exclude<AuditActionCategory, 'all'>, string> = {
  tutor: 'Tutor Management',
  parent: 'Parent Verification',
  content: 'Content / Moderation',
  payment: 'Payment / Refund',
  account: 'Account Discipline',
}

const ACTION_CATEGORY_COLORS: Record<Exclude<AuditActionCategory, 'all'>, string> = {
  tutor: '#8b5cf6',
  parent: '#06b6d4',
  content: '#f59e0b',
  payment: '#10b981',
  account: '#ec4899',
}

export function getAuditCategoryLabel(category: Exclude<AuditActionCategory, 'all'>): string {
  return ACTION_CATEGORY_LABELS[category]
}

function formatAuditTimestamp(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function isToday(iso: string): boolean {
  const date = new Date(iso)
  const now = new Date()
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  )
}

function isLast24Hours(iso: string): boolean {
  return Date.now() - new Date(iso).getTime() <= 24 * 60 * 60 * 1000
}

function resolveAdmin(
  adminId: string,
  usersById: Map<string, AppUser>,
): { adminName: string; adminInitials: string; adminGradient: string } {
  const user = usersById.get(adminId)
  const adminName = user?.displayName ?? 'Admin'
  return {
    adminName,
    adminInitials: getInitials(adminName),
    adminGradient: adminAvatarGradient(adminId),
  }
}

function buildEntry(
  partial: Omit<
    AdminAuditEntry,
    'adminName' | 'adminInitials' | 'adminGradient' | 'timestampLabel' | 'searchText'
  >,
  usersById: Map<string, AppUser>,
): AdminAuditEntry {
  const admin = resolveAdmin(partial.adminId, usersById)
  const searchText = [
    partial.id,
    partial.action,
    partial.actionLabel,
    partial.target,
    partial.detail,
    partial.referenceId,
    admin.adminName,
    partial.actionCategory,
    partial.severity,
  ]
    .join(' ')
    .toLowerCase()

  return {
    ...partial,
    ...admin,
    timestampLabel: formatAuditTimestamp(partial.occurredAt),
    searchText,
  }
}

export function buildAdminAuditEntries(input: {
  applications: VerificationApplication[]
  parentApplications: ParentVerificationApplication[]
  tutors: TutorProfile[]
  reports: UserReport[]
  appointments: Appointment[]
  announcements: PlatformAnnouncement[]
  users: AppUser[]
  auditEvents?: AdminAuditEvent[]
}): AdminAuditEntry[] {
  const usersById = new Map(input.users.map((user) => [user.uid, user]))
  const entries: AdminAuditEntry[] = []

  for (const event of input.auditEvents ?? []) {
    if (!event.adminId || !event.occurredAt) continue
    entries.push(
      buildEntry(
        {
          id: `EVT-${event.id}`,
          occurredAt: event.occurredAt,
          adminId: event.adminId,
          action: event.action,
          actionLabel: event.actionLabel,
          actionCategory: event.actionCategory,
          severity: event.severity,
          target: event.target,
          detail: event.detail,
          referenceId: event.referenceId,
          sortAt: new Date(event.occurredAt).getTime(),
        },
        usersById,
      ),
    )
  }

  for (const app of input.applications) {
    if (!app.reviewedBy || !app.reviewedAt) continue
    const approved = app.status === 'approved'
    entries.push(
      buildEntry(
        {
          id: `VER-${app.id}`,
          occurredAt: app.reviewedAt,
          adminId: app.reviewedBy,
          action: approved ? 'tutor.verification.approve' : 'tutor.verification.reject',
          actionLabel: approved ? 'Approved tutor verification' : 'Rejected tutor verification',
          actionCategory: 'tutor',
          severity: approved ? 'medium' : 'high',
          target: `${app.tutorName} (${app.email})`,
          detail: approved
            ? `Approved verification for ${app.tutorName}. Credential ID: ${app.credentialId ?? 'pending'}. Fee: ₱${app.paymentAmount}.`
            : `Rejected verification for ${app.tutorName}. Reason: ${app.rejectionReason ?? 'No reason recorded.'}`,
          referenceId: app.id,
          sortAt: new Date(app.reviewedAt).getTime(),
        },
        usersById,
      ),
    )
  }

  for (const app of input.parentApplications) {
    if (!app.reviewedBy || !app.reviewedAt) continue
    const approved = app.status === 'approved'
    entries.push(
      buildEntry(
        {
          id: `PVER-${app.id}`,
          occurredAt: app.reviewedAt,
          adminId: app.reviewedBy,
          action: approved ? 'parent.verification.approve' : 'parent.verification.reject',
          actionLabel: approved ? 'Approved parent verification' : 'Rejected parent verification',
          actionCategory: 'parent',
          severity: approved ? 'medium' : 'high',
          target: `${app.parentName} (${app.email})`,
          detail: approved
            ? `Approved parent ID verification for ${app.parentName}.`
            : `Rejected parent verification for ${app.parentName}. Reason: ${app.rejectionReason ?? 'No reason recorded.'}`,
          referenceId: app.id,
          sortAt: new Date(app.reviewedAt).getTime(),
        },
        usersById,
      ),
    )
  }

  for (const tutor of input.tutors) {
    for (const credential of tutor.credentials) {
      if (!credential.reviewedBy || !credential.reviewedAt) continue
      if (credential.status !== 'approved' && credential.status !== 'rejected') continue
      const approved = credential.status === 'approved'
      entries.push(
        buildEntry(
          {
            id: `CRE-${credential.id}`,
            occurredAt: credential.reviewedAt,
            adminId: credential.reviewedBy,
            action: approved ? 'tutor.credential.approve' : 'tutor.credential.reject',
            actionLabel: approved ? 'Approved tutor credential' : 'Rejected tutor credential',
            actionCategory: 'tutor',
            severity: 'medium',
            target: `${tutor.displayName} — ${credential.title}`,
            detail: approved
              ? `Approved credential "${credential.title}" from ${credential.issuingBody} for ${tutor.displayName}.`
              : `Rejected credential "${credential.title}" for ${tutor.displayName}. Reason: ${credential.rejectionReason ?? 'No reason recorded.'}`,
            referenceId: credential.id,
            sortAt: new Date(credential.reviewedAt).getTime(),
          },
          usersById,
        ),
      )
    }

    const photo = tutor.profilePhotoPending
    if (photo?.status === 'rejected' && photo.reviewedBy && photo.reviewedAt) {
      entries.push(
        buildEntry(
          {
            id: `PHO-${tutor.uid}`,
            occurredAt: photo.reviewedAt,
            adminId: photo.reviewedBy,
            action: 'tutor.photo.reject',
            actionLabel: 'Rejected profile photo',
            actionCategory: 'tutor',
            severity: 'medium',
            target: `${tutor.displayName} profile photo`,
            detail: `Rejected profile photo for ${tutor.displayName}. Reason: ${photo.rejectionReason ?? 'No reason recorded.'}`,
            referenceId: tutor.uid,
            sortAt: new Date(photo.reviewedAt).getTime(),
          },
          usersById,
        ),
      )
    }
  }

  for (const report of input.reports) {
    if (!report.reviewedBy || !report.reviewedAt) continue
    if (report.status !== 'resolved' && report.status !== 'dismissed') continue
    const resolved = report.status === 'resolved'
    const high = resolved && (report.tutorUnverified === true || report.tutorSuspended || report.studentSuspended || report.parentSuspended)
    const suspensionApplied =
      report.tutorSuspended || report.studentSuspended || report.parentSuspended
    entries.push(
      buildEntry(
        {
          id: `RPT-${report.id}`,
          occurredAt: report.reviewedAt,
          adminId: report.reviewedBy,
          action: resolved ? 'content.report.resolve' : 'content.report.dismiss',
          actionLabel: resolved ? 'Resolved report' : 'Dismissed report',
          actionCategory: 'content',
          severity: high ? 'high' : 'medium',
          target: `${REPORT_CATEGORY_LABELS[report.category]} — ${report.reportedUserName}`,
          detail: `${REPORT_STATUS_LABELS[report.status]} report against ${report.reportedUserName}. ${
            report.adminNote ? `Note: ${report.adminNote}` : ''
          }${report.tutorUnverified ? ' Tutor verification was revoked.' : ''}${
            suspensionApplied ? ' Account discipline was applied (see Account Discipline log).' : ''
          }`.trim(),
          referenceId: report.id,
          sortAt: new Date(report.reviewedAt).getTime(),
        },
        usersById,
      ),
    )

    if (resolved && report.reviewedAt && report.reviewedBy) {
      if (report.tutorSuspended) {
        entries.push(
          buildEntry(
            {
              id: `SUS-RPT-T-${report.id}`,
              occurredAt: report.reviewedAt,
              adminId: report.reviewedBy,
              action: 'account.suspension.tutor',
              actionLabel: 'Suspended tutor account',
              actionCategory: 'account',
              severity: 'high',
              target: report.reportedUserName,
              detail: `Temporary tutor suspension applied while resolving report ${report.id} (${REPORT_CATEGORY_LABELS[report.category]}).`,
              referenceId: report.id,
              sortAt: new Date(report.reviewedAt).getTime(),
            },
            usersById,
          ),
        )
      }
      if (report.studentSuspended) {
        entries.push(
          buildEntry(
            {
              id: `SUS-RPT-S-${report.id}`,
              occurredAt: report.reviewedAt,
              adminId: report.reviewedBy,
              action: 'account.suspension.student',
              actionLabel: 'Suspended student booking',
              actionCategory: 'account',
              severity: 'high',
              target: report.reportedUserName,
              detail: `Student booking ban applied while resolving report ${report.id} (${REPORT_CATEGORY_LABELS[report.category]}).`,
              referenceId: report.id,
              sortAt: new Date(report.reviewedAt).getTime(),
            },
            usersById,
          ),
        )
      }
      if (report.parentSuspended) {
        entries.push(
          buildEntry(
            {
              id: `SUS-RPT-P-${report.id}`,
              occurredAt: report.reviewedAt,
              adminId: report.reviewedBy,
              action: 'account.suspension.parent',
              actionLabel: 'Restricted parent account',
              actionCategory: 'account',
              severity: 'high',
              target: report.reportedUserName,
              detail: `Parent booking restriction applied while resolving report ${report.id} (${REPORT_CATEGORY_LABELS[report.category]}).`,
              referenceId: report.id,
              sortAt: new Date(report.reviewedAt).getTime(),
            },
            usersById,
          ),
        )
      }
    }
  }

  const reportSuspensionKeys = new Set(
    input.reports
      .filter((report) => report.reviewedAt && report.reviewedBy)
      .flatMap((report) => {
        const keys: string[] = []
        if (report.tutorSuspended) keys.push(`${report.reportedUserId}:tutor:${report.reviewedAt}`)
        if (report.studentSuspended || report.parentSuspended) {
          keys.push(`${report.reportedUserId}:user:${report.reviewedAt}`)
        }
        return keys
      }),
  )

  for (const user of input.users) {
    if (user.role === 'admin') continue

    if (user.permanentlyBanned && user.bannedBy && user.bannedAt) {
      entries.push(
        buildEntry(
          {
            id: `BAN-${user.uid}`,
            occurredAt: user.bannedAt,
            adminId: user.bannedBy,
            action: 'account.ban.permanent',
            actionLabel: 'Permanent account ban',
            actionCategory: 'account',
            severity: 'high',
            target: `${user.displayName} (${user.email})`,
            detail: `Permanently banned ${user.role} account. Reason: ${user.banReason ?? 'No reason recorded.'}`,
            referenceId: user.uid,
            sortAt: new Date(user.bannedAt).getTime(),
          },
          usersById,
        ),
      )
    }

    if (
      user.lastSuspensionBy &&
      user.lastSuspensionAt &&
      user.lastSuspensionReason === 'admin_manual' &&
      !reportSuspensionKeys.has(`${user.uid}:user:${user.lastSuspensionAt}`)
    ) {
      entries.push(
        buildEntry(
          {
            id: `SUS-ADM-U-${user.uid}-${user.lastSuspensionAt}`,
            occurredAt: user.lastSuspensionAt,
            adminId: user.lastSuspensionBy,
            action: 'account.suspension.manual',
            actionLabel: `Manual ${user.role} suspension`,
            actionCategory: 'account',
            severity: 'high',
            target: `${user.displayName} (${user.email})`,
            detail: user.lastSuspensionNote
              ? `Manual suspension applied. Note: ${user.lastSuspensionNote}`
              : `Manual suspension applied from All Users.`,
            referenceId: user.uid,
            sortAt: new Date(user.lastSuspensionAt).getTime(),
          },
          usersById,
        ),
      )
    }
  }

  for (const tutor of input.tutors) {
    if (
      tutor.lastSuspensionBy &&
      tutor.lastSuspensionAt &&
      tutor.lastSuspensionReason === 'admin_manual' &&
      !reportSuspensionKeys.has(`${tutor.uid}:tutor:${tutor.lastSuspensionAt}`)
    ) {
      entries.push(
        buildEntry(
          {
            id: `SUS-ADM-T-${tutor.uid}-${tutor.lastSuspensionAt}`,
            occurredAt: tutor.lastSuspensionAt,
            adminId: tutor.lastSuspensionBy,
            action: 'account.suspension.manual',
            actionLabel: 'Manual tutor suspension',
            actionCategory: 'account',
            severity: 'high',
            target: `${tutor.displayName} (${tutor.email})`,
            detail: tutor.lastSuspensionNote
              ? `Manual tutor suspension applied. Note: ${tutor.lastSuspensionNote}`
              : 'Manual tutor suspension applied from All Users.',
            referenceId: tutor.uid,
            sortAt: new Date(tutor.lastSuspensionAt).getTime(),
          },
          usersById,
        ),
      )
    }
  }

  for (const appointment of input.appointments) {
    if (appointment.refundMarkedBy && appointment.refundMarkedAt) {
      const escalated = Boolean(appointment.refundDisputedAt || appointment.refundDisputeNote)
      entries.push(
        buildEntry(
          {
            id: `REF-${appointment.id}`,
            occurredAt: appointment.refundMarkedAt,
            adminId: appointment.refundMarkedBy,
            action: escalated ? 'payment.refund.escalation' : 'payment.refund.mark',
            actionLabel: escalated ? 'Resolved refund escalation' : 'Marked session refund',
            actionCategory: 'payment',
            severity: 'high',
            target: `${appointment.tutorName} — ${appointment.subject} (${appointment.studentName})`,
            detail: escalated
              ? `Closed disputed/overdue refund escalation for ${appointment.studentName}'s ${appointment.subject} session with ${appointment.tutorName}. Session fee: ₱${appointment.sessionFee}.${
                  appointment.refundDisputeNote ? ` Student note: ${appointment.refundDisputeNote}` : ''
                }`
              : `Marked booking refund for ${appointment.studentName}'s ${appointment.subject} session with ${appointment.tutorName}. Session fee: ₱${appointment.sessionFee}.`,
            referenceId: appointment.id,
            sortAt: new Date(appointment.refundMarkedAt).getTime(),
          },
          usersById,
        ),
      )
    }

    if (appointment.refundDismissedBy && appointment.refundDismissedAt) {
      entries.push(
        buildEntry(
          {
            id: `REF-DISMISS-${appointment.id}`,
            occurredAt: appointment.refundDismissedAt,
            adminId: appointment.refundDismissedBy,
            action: 'payment.refund.dismiss',
            actionLabel: 'Dismissed refund escalation',
            actionCategory: 'payment',
            severity: 'medium',
            target: `${appointment.tutorName} — ${appointment.subject} (${appointment.studentName})`,
            detail: `Dismissed overdue/disputed refund for ${appointment.studentName}'s ${appointment.subject} session with ${appointment.tutorName} without marking payment refunded.${
              appointment.refundDisputeNote ? ` Student note: ${appointment.refundDisputeNote}` : ''
            }`,
            referenceId: appointment.id,
            sortAt: new Date(appointment.refundDismissedAt).getTime(),
          },
          usersById,
        ),
      )
    }
  }

  for (const announcement of input.announcements) {
    if (!announcement.createdBy) continue
    entries.push(
      buildEntry(
        {
          id: `ANN-${announcement.id}`,
          occurredAt: announcement.createdAt,
          adminId: announcement.createdBy,
          action: 'content.announcement.publish',
          actionLabel: 'Published announcement',
          actionCategory: 'content',
          severity: 'low',
          target: announcement.title,
          detail: `Published announcement "${announcement.title}" for ${announcementAudienceLabel(announcement.audience).toLowerCase()}.`,
          referenceId: announcement.id,
          sortAt: new Date(announcement.createdAt).getTime(),
        },
        usersById,
      ),
    )
  }

  return entries.sort((a, b) => b.sortAt - a.sortAt)
}

export function buildAdminAuditSummary(entries: AdminAuditEntry[]): AdminAuditSummary {
  return {
    totalEvents: entries.length,
    todayEvents: entries.filter((entry) => isToday(entry.occurredAt)).length,
    highSeverityCount: entries.filter((entry) => entry.severity === 'high').length,
    last24HoursCount: entries.filter((entry) => isLast24Hours(entry.occurredAt)).length,
  }
}

export function buildAdminAuditActionCounts(entries: AdminAuditEntry[]): AdminAuditActionCount[] {
  const counts = new Map<Exclude<AuditActionCategory, 'all'>, number>()
  for (const key of Object.keys(ACTION_CATEGORY_LABELS) as Array<Exclude<AuditActionCategory, 'all'>>) {
    counts.set(key, 0)
  }
  for (const entry of entries) {
    counts.set(entry.actionCategory, (counts.get(entry.actionCategory) ?? 0) + 1)
  }
  return (Object.keys(ACTION_CATEGORY_LABELS) as Array<Exclude<AuditActionCategory, 'all'>>)
    .map((key) => ({
      label: ACTION_CATEGORY_LABELS[key],
      count: counts.get(key) ?? 0,
      color: ACTION_CATEGORY_COLORS[key],
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
}

export function buildAdminAuditAdminActivity(entries: AdminAuditEntry[]): AdminAuditAdminActivity[] {
  const recent = entries.filter((entry) => isLast24Hours(entry.occurredAt))
  const byAdmin = new Map<string, AdminAuditAdminActivity>()

  for (const entry of recent) {
    const existing = byAdmin.get(entry.adminId)
    if (existing) {
      existing.count += 1
    } else {
      byAdmin.set(entry.adminId, {
        adminId: entry.adminId,
        adminName: entry.adminName,
        initials: entry.adminInitials,
        gradient: entry.adminGradient,
        count: 1,
      })
    }
  }

  return Array.from(byAdmin.values()).sort((a, b) => b.count - a.count)
}

export function buildAdminAuditHourlyActivity(entries: AdminAuditEntry[]): {
  labels: string[]
  counts: number[]
} {
  const now = new Date()
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const counts = Array.from({ length: 24 }, () => 0)

  for (const entry of entries) {
    const date = new Date(entry.occurredAt)
    if (date < startOfDay) continue
    counts[date.getHours()] += 1
  }

  const labels = Array.from({ length: 24 }, (_, hour) => {
    if (hour === 0) return '12a'
    if (hour < 12) return `${hour}a`
    if (hour === 12) return '12p'
    return `${hour - 12}p`
  })

  return { labels, counts }
}

export function filterAdminAuditEntries(
  entries: AdminAuditEntry[],
  options: {
    query?: string
    actionCategory?: AuditActionCategory
    severity?: 'all' | AuditSeverity
    adminId?: string
  },
): AdminAuditEntry[] {
  const q = options.query?.trim().toLowerCase() ?? ''
  return entries.filter((entry) => {
    if (q && !entry.searchText.includes(q)) return false
    if (options.actionCategory && options.actionCategory !== 'all' && entry.actionCategory !== options.actionCategory) {
      return false
    }
    if (options.severity && options.severity !== 'all' && entry.severity !== options.severity) {
      return false
    }
    if (options.adminId && options.adminId !== 'all' && entry.adminId !== options.adminId) {
      return false
    }
    return true
  })
}

export function getAuditActionIcon(action: string): string {
  if (action.includes('verification.approve')) return 'ph:user-check'
  if (action.includes('verification.reject')) return 'ph:user-minus'
  if (action.includes('parent.verification')) return 'ph:identification-card'
  if (action.includes('credential.approve')) return 'ph:certificate'
  if (action.includes('credential.reject')) return 'ph:certificate'
  if (action.includes('photo.reject')) return 'ph:image'
  if (action.includes('report.resolve')) return 'ph:shield-check'
  if (action.includes('report.dismiss')) return 'ph:shield-slash'
  if (action.includes('announcement')) return 'ph:megaphone-simple'
  if (action.includes('refund.escalation')) return 'ph:shield-warning'
  if (action.includes('refund')) return 'ph:arrow-counter-clockwise'
  if (action.includes('ban.permanent')) return 'ph:prohibit'
  if (action.includes('suspension')) return 'ph:pause-circle'
  return 'ph:circle-dot'
}

export function getAuditActionColor(action: string): string {
  const category = action.split('.')[0]
  const map: Record<string, string> = {
    tutor: '#8b5cf6',
    parent: '#06b6d4',
    content: '#f59e0b',
    payment: '#10b981',
    account: '#ec4899',
  }
  return map[category] ?? '#71717a'
}

export function getAuditSeverityStyles(severity: AuditSeverity): {
  color: string
  background: string
  border: string
} {
  if (severity === 'high') {
    return {
      color: 'var(--warning-text, #f59e0b)',
      background: 'var(--warning-bg, rgba(245, 158, 11, 0.08))',
      border: 'var(--warning-border, rgba(245, 158, 11, 0.2))',
    }
  }
  if (severity === 'medium') {
    return {
      color: 'var(--info-text, #06b6d4)',
      background: 'var(--info-bg, rgba(6,182,212,.08))',
      border: 'var(--info-border, rgba(6,182,212,.2))',
    }
  }
  return {
    color: 'var(--text-muted)',
    background: 'var(--bg-inset)',
    border: 'var(--border-subtle)',
  }
}

export function listAuditAdminOptions(entries: AdminAuditEntry[]): Array<{ id: string; name: string }> {
  const admins = new Map<string, string>()
  for (const entry of entries) {
    admins.set(entry.adminId, entry.adminName)
  }
  return Array.from(admins.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

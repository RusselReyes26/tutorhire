import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore'
import type { UserRole } from '@/types'
import type {
  ReportCategory,
  ReportContextType,
  UserReport,
  UserReportStatus,
} from '@/types/userReport'
import { OPEN_REPORT_STATUSES, REPORT_CATEGORY_LABELS } from '@/types/userReport'
import {
  PLATFORM_SUPPORT_USER_ID,
  PLATFORM_SUPPORT_USER_NAME,
  PLATFORM_SUPPORT_USER_ROLE,
  type SupportTicketCategory,
} from '@/constants/supportTickets'
import {
  NO_SHOW_AUTO_SUSPEND_AFTER_RESOLVED_REPORTS,
} from '@/constants/adminInternalRules'
import { setTutorVerified } from '@/services/admin'
import { applyParentPolicySuspension } from '@/services/parentSuspension'
import { applyNoShowSuspension } from '@/services/tutorSuspension'
import { applyStudentNoShowSuspension } from '@/services/studentSuspension'
import { createReportResolvedNotification } from '@/services/notificationsFirestore'
import { db } from './firebase'

const COLLECTION = 'userReports'

const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapUserReport(id: string, data: Record<string, unknown>): UserReport {
  return {
    id,
    reporterId: (data.reporterId as string) ?? '',
    reporterName: (data.reporterName as string) ?? '',
    reporterRole: (data.reporterRole as UserRole) ?? 'student',
    reportedUserId: (data.reportedUserId as string) ?? '',
    reportedUserName: (data.reportedUserName as string) ?? '',
    reportedUserRole: (data.reportedUserRole as UserRole) ?? 'tutor',
    category: (data.category as ReportCategory) ?? 'other',
    description: (data.description as string) ?? '',
    status: (data.status as UserReportStatus) ?? 'pending',
    contextType: (data.contextType as ReportContextType) ?? 'profile',
    conversationId: (data.conversationId as string | undefined) ?? undefined,
    appointmentId: (data.appointmentId as string | undefined) ?? undefined,
    attachmentUrl: (data.attachmentUrl as string | undefined) ?? undefined,
    attachmentFileName: (data.attachmentFileName as string | undefined) ?? undefined,
    attachmentMimeType: (data.attachmentMimeType as string | undefined) ?? undefined,
    adminNote: (data.adminNote as string | undefined) ?? undefined,
    reviewedBy: (data.reviewedBy as string | undefined) ?? undefined,
    reviewedAt: data.reviewedAt ? toIsoString(data.reviewedAt) : undefined,
    tutorUnverified: data.tutorUnverified === true,
    tutorSuspended: data.tutorSuspended === true,
    studentSuspended: data.studentSuspended === true,
    parentSuspended: data.parentSuspended === true,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  }
}

export async function hasRecentDuplicateReport(
  reporterId: string,
  reportedUserId: string,
  appointmentId?: string,
): Promise<'appointment' | 'user' | false> {
  const snapshot = await getDocs(
    query(
      collection(db, COLLECTION),
      where('reporterId', '==', reporterId),
      where('reportedUserId', '==', reportedUserId),
      where('status', 'in', OPEN_REPORT_STATUSES),
    ),
  )

  const cutoff = Date.now() - DUPLICATE_WINDOW_MS
  const recent = snapshot.docs.filter((docSnap) => {
    const createdAt = toIsoString(docSnap.data().createdAt)
    return new Date(createdAt).getTime() >= cutoff
  })

  if (recent.length === 0) return false

  if (appointmentId) {
    const sameAppointment = recent.some(
      (docSnap) => docSnap.data().appointmentId === appointmentId,
    )
    if (sameAppointment) return 'appointment'
  }

  return 'user'
}

async function hasRecentOpenSupportTicket(
  reporterId: string,
  category: ReportCategory,
): Promise<boolean> {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION), where('reporterId', '==', reporterId)),
  )

  const cutoff = Date.now() - DUPLICATE_WINDOW_MS
  return snapshot.docs.some((docSnap) => {
    const data = docSnap.data()
    if (data.contextType !== 'support' || data.category !== category) return false
    if (!OPEN_REPORT_STATUSES.includes(data.status as UserReportStatus)) return false
    return new Date(toIsoString(data.createdAt)).getTime() >= cutoff
  })
}

export interface SubmitSupportTicketInput {
  reporterId: string
  reporterName: string
  reporterRole: UserRole
  category: SupportTicketCategory
  description: string
  attachmentUrl?: string
  attachmentFileName?: string
  attachmentMimeType?: string
}

export async function submitSupportTicket(input: SubmitSupportTicketInput): Promise<string> {
  const duplicate = await hasRecentOpenSupportTicket(input.reporterId, input.category)
  if (duplicate) {
    throw new Error('You already have an open request for this issue. Please wait for review.')
  }

  const docRef = await addDoc(collection(db, COLLECTION), {
    reporterId: input.reporterId,
    reporterName: input.reporterName,
    reporterRole: input.reporterRole,
    reportedUserId: PLATFORM_SUPPORT_USER_ID,
    reportedUserName: PLATFORM_SUPPORT_USER_NAME,
    reportedUserRole: PLATFORM_SUPPORT_USER_ROLE,
    category: input.category,
    description: input.description.trim(),
    status: 'pending',
    contextType: 'support',
    conversationId: null,
    appointmentId: null,
    attachmentUrl: input.attachmentUrl ?? null,
    attachmentFileName: input.attachmentFileName ?? null,
    attachmentMimeType: input.attachmentMimeType ?? null,
    tutorUnverified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return docRef.id
}

export interface SubmitUserReportInput {
  reporterId: string
  reporterName: string
  reporterRole: UserRole
  reportedUserId: string
  reportedUserName: string
  reportedUserRole: UserRole
  category: ReportCategory
  description: string
  contextType: ReportContextType
  conversationId?: string
  appointmentId?: string
  attachmentUrl?: string
  attachmentFileName?: string
  attachmentMimeType?: string
}

export async function submitUserReport(input: SubmitUserReportInput): Promise<string> {
  if (input.reporterId === input.reportedUserId) {
    throw new Error('You cannot report yourself.')
  }

  const duplicate = await hasRecentDuplicateReport(
    input.reporterId,
    input.reportedUserId,
    input.appointmentId,
  )
  if (duplicate === 'appointment') {
    throw new Error('You already reported this appointment. Please wait for review.')
  }
  if (duplicate === 'user') {
    throw new Error('You already reported this user. Please wait for review.')
  }

  const docRef = await addDoc(collection(db, COLLECTION), {
    reporterId: input.reporterId,
    reporterName: input.reporterName,
    reporterRole: input.reporterRole,
    reportedUserId: input.reportedUserId,
    reportedUserName: input.reportedUserName,
    reportedUserRole: input.reportedUserRole,
    category: input.category,
    description: input.description.trim(),
    status: 'pending',
    contextType: input.contextType,
    conversationId: input.conversationId ?? null,
    appointmentId: input.appointmentId ?? null,
    attachmentUrl: input.attachmentUrl ?? null,
    attachmentFileName: input.attachmentFileName ?? null,
    attachmentMimeType: input.attachmentMimeType ?? null,
    tutorUnverified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return docRef.id
}

export async function listReportsByReporter(reporterId: string): Promise<UserReport[]> {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION), where('reporterId', '==', reporterId)),
  )
  return snapshot.docs
    .map((docSnap) => mapUserReport(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export async function listOpenReportsForAdmin(): Promise<UserReport[]> {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION), where('status', 'in', OPEN_REPORT_STATUSES)),
  )
  return snapshot.docs
    .map((docSnap) => mapUserReport(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export async function listAllReportsForAdmin(): Promise<UserReport[]> {
  const snapshot = await getDocs(collection(db, COLLECTION))
  return snapshot.docs
    .map((docSnap) => mapUserReport(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export async function countOpenReports(): Promise<number> {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION), where('status', 'in', OPEN_REPORT_STATUSES)),
  )
  return snapshot.size
}

export async function countResolvedNoShowReportsAgainstUser(
  reportedUserId: string,
  excludeReportId?: string,
): Promise<number> {
  const snapshot = await getDocs(
    query(collection(db, COLLECTION), where('reportedUserId', '==', reportedUserId)),
  )

  return snapshot.docs.filter((docSnap) => {
    if (docSnap.id === excludeReportId) return false
    const data = docSnap.data()
    return data.category === 'no_show' && data.status === 'resolved'
  }).length
}

export function willAutoSuspendForNoShowReportThreshold(
  resolvedNoShowCount: number,
): boolean {
  return resolvedNoShowCount + 1 >= NO_SHOW_AUTO_SUSPEND_AFTER_RESOLVED_REPORTS
}

export async function updateUserReportStatus(
  report: UserReport,
  adminId: string,
  input: {
    status: UserReportStatus
    adminNote?: string
    unverifyTutor?: boolean
    suspendTutorNoShow?: boolean
    suspendStudentNoShow?: boolean
    suspendReportedUser?: boolean
  },
): Promise<void> {
  const nextNote = input.adminNote?.trim() ?? report.adminNote ?? ''
  const suspensionNotes: string[] = []
  let suspendedTutor = false
  let suspendedStudent = false
  let suspendedParent = false
  let unverifiedTutor = Boolean(input.unverifyTutor)

  let shouldSuspend =
    input.suspendReportedUser ||
    input.suspendTutorNoShow ||
    input.suspendStudentNoShow

  const isSuspendableNoShowResolution =
    input.status === 'resolved' &&
    report.category === 'no_show' &&
    report.contextType !== 'support' &&
    report.reportedUserId !== PLATFORM_SUPPORT_USER_ID &&
    (report.reportedUserRole === 'student' ||
      report.reportedUserRole === 'tutor' ||
      report.reportedUserRole === 'parent')

  if (isSuspendableNoShowResolution && !shouldSuspend) {
    const priorResolved = await countResolvedNoShowReportsAgainstUser(
      report.reportedUserId,
      report.id,
    )
    if (willAutoSuspendForNoShowReportThreshold(priorResolved)) {
      shouldSuspend = true
      suspensionNotes.push(
        `Internal rule: ${priorResolved + 1} resolved no-show report(s) against this account — suspension applied automatically.`,
      )
    }
  }

  if (
    shouldSuspend &&
    input.status === 'resolved' &&
    report.reportedUserRole === 'tutor' &&
    report.reportedUserId !== PLATFORM_SUPPORT_USER_ID
  ) {
    const reason = report.category === 'no_show' ? 'no_show_report' : 'report_policy'
    const result = await applyNoShowSuspension(report.reportedUserId, adminId, reason)
    suspensionNotes.push(`Tutor suspended: ${result.summary}.`)
    suspendedTutor = true
    if (result.unverified) unverifiedTutor = true
  }

  if (
    shouldSuspend &&
    input.status === 'resolved' &&
    report.reportedUserRole === 'student' &&
    report.reportedUserId !== PLATFORM_SUPPORT_USER_ID
  ) {
    const reason = report.category === 'no_show' ? 'no_show_report' : 'report_policy'
    const result = await applyStudentNoShowSuspension(report.reportedUserId, adminId, reason)
    suspensionNotes.push(`Student booking ban: ${result.summary}.`)
    suspendedStudent = true
  }

  if (
    shouldSuspend &&
    input.status === 'resolved' &&
    report.reportedUserRole === 'parent' &&
    report.reportedUserId !== PLATFORM_SUPPORT_USER_ID
  ) {
    const reason = report.category === 'no_show' ? 'no_show_report' : 'report_policy'
    const result = await applyParentPolicySuspension(report.reportedUserId, adminId, reason)
    suspensionNotes.push(`Parent account restricted: ${result.summary}.`)
    suspendedParent = true
  }

  const finalNote = [...(nextNote ? [nextNote] : []), ...suspensionNotes].join(' ')

  await updateDoc(doc(db, COLLECTION, report.id), {
    status: input.status,
    adminNote: finalNote,
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...(unverifiedTutor ? { tutorUnverified: true } : {}),
    ...(suspendedTutor ? { tutorSuspended: true } : {}),
    ...(suspendedStudent ? { studentSuspended: true } : {}),
    ...(suspendedParent ? { parentSuspended: true } : {}),
  })

  if (unverifiedTutor && report.reportedUserRole === 'tutor' && !suspendedTutor) {
    await setTutorVerified(report.reportedUserId, false)
  }

  if (input.status === 'resolved' || input.status === 'dismissed') {
    const notificationSubject =
      report.contextType === 'support'
        ? REPORT_CATEGORY_LABELS[report.category]
        : report.reportedUserName

    await createReportResolvedNotification({
      reporterId: report.reporterId,
      reporterRole: report.reporterRole,
      reportId: report.id,
      status: input.status,
      reportedUserName: notificationSubject,
      isSupportTicket: report.contextType === 'support',
      adminNote: finalNote || undefined,
    })
  }
}

export { settingsPathForRole } from '@/utils/reportUi'

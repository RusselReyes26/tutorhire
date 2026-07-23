import type { UserRole } from '@/types'

export type ReportCategory =
  | 'harassment'
  | 'no_show'
  | 'spam'
  | 'false_credentials'
  | 'misinformation'
  | 'fraud'
  | 'account_deletion'
  | 'payment_issue'
  | 'platform_issue'
  | 'other'

export type ReportContextType = 'profile' | 'conversation' | 'appointment' | 'support'

export type UserReportStatus = 'pending' | 'in_review' | 'resolved' | 'dismissed'

export interface UserReport {
  id: string
  reporterId: string
  reporterName: string
  reporterRole: UserRole
  reportedUserId: string
  reportedUserName: string
  reportedUserRole: UserRole
  category: ReportCategory
  description: string
  status: UserReportStatus
  contextType: ReportContextType
  conversationId?: string
  appointmentId?: string
  attachmentUrl?: string
  attachmentFileName?: string
  attachmentMimeType?: string
  adminNote?: string
  reviewedBy?: string
  reviewedAt?: string
  tutorUnverified?: boolean
  tutorSuspended?: boolean
  studentSuspended?: boolean
  parentSuspended?: boolean
  createdAt: string
  updatedAt: string
}

export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  harassment: 'Harassment / inappropriate behavior',
  no_show: 'No-show / missed session',
  spam: 'Spam / scam',
  false_credentials: 'False credentials / misleading profile',
  misinformation: 'Misinformation',
  fraud: 'Fraud',
  account_deletion: 'Account deletion request',
  payment_issue: 'Payment or booking issue',
  platform_issue: 'Technical / platform issue',
  other: 'Other',
}

export const REPORT_STATUS_LABELS: Record<UserReportStatus, string> = {
  pending: 'Pending',
  in_review: 'In review',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
}

export const OPEN_REPORT_STATUSES: UserReportStatus[] = ['pending', 'in_review']

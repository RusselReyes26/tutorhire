import type { UserRole } from '@/types'
import type { ReportCategory } from '@/types/userReport'

export const PLATFORM_SUPPORT_USER_ID = '_platform'
export const PLATFORM_SUPPORT_USER_NAME = 'TutorHire Support'
export const PLATFORM_SUPPORT_USER_ROLE = 'admin' as UserRole

export const SUPPORT_TICKET_CATEGORIES = [
  'account_deletion',
  'payment_issue',
  'platform_issue',
  'other',
] as const

export type SupportTicketCategory = (typeof SUPPORT_TICKET_CATEGORIES)[number]

export const SUPPORT_TICKET_CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  account_deletion: 'Account deletion request',
  payment_issue: 'Payment or booking issue',
  platform_issue: 'Technical / platform issue',
  other: 'Other support request',
}

export function isSupportTicketCategory(category: ReportCategory): category is SupportTicketCategory {
  return (SUPPORT_TICKET_CATEGORIES as readonly string[]).includes(category)
}

export const SUPPORT_TICKET_SUCCESS_MESSAGE =
  'Support ticket sent. Track it under Settings → My reports.'

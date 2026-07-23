import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'
import {
  STUDENT_NO_SHOW_POLICY_PATH,
  TUTOR_REFUND_POLICY_PATH,
} from '@/constants/platformPolicies'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import { STUDENT_NO_SHOW_POLICY_TITLE } from '@/constants/studentNoShowPolicy'
import { TUTOR_REFUND_POLICY_TITLE } from '@/constants/tutorRefundPolicy'
import type { UserRole } from '@/types'
import type { ReportCategory, ReportContextType } from '@/types/userReport'
import { REPORT_CATEGORY_LABELS } from '@/types/userReport'
import { isSupportTicketCategory } from '@/constants/supportTickets'

export const USER_REPORT_CATEGORIES = (
  Object.entries(REPORT_CATEGORY_LABELS) as [ReportCategory, string][]
).filter(([value]) => !isSupportTicketCategory(value) || value === 'other')

export interface ReportCategoryGuidance {
  hint: string
  placeholder: string
  policyPath?: string
  policyLabel?: string
}

export const REPORT_CATEGORY_GUIDANCE: Record<
  Exclude<ReportCategory, 'account_deletion' | 'payment_issue' | 'platform_issue'>,
  ReportCategoryGuidance
> = {
  harassment: {
    hint: 'Threats, bullying, sexual content, hate speech, or repeated unwanted contact in chat or sessions.',
    placeholder:
      'Include when it happened, what was said or done, and whether it was in Messages or during a session...',
    policyPath: ACCOUNT_SUSPENSION_POLICY_PATH,
    policyLabel: 'Conduct & suspension policy',
  },
  no_show: {
    hint: 'The person missed a scheduled session or arrived too late without proper notice.',
    placeholder:
      'Include the session date and time, how long you waited, and any messages about attendance...',
    policyPath: STUDENT_NO_SHOW_POLICY_PATH,
    policyLabel: STUDENT_NO_SHOW_POLICY_TITLE,
  },
  spam: {
    hint: 'Unsolicited ads, phishing links, repetitive junk messages, or obvious scam outreach.',
    placeholder: 'Describe the messages or behavior and when they started...',
    policyPath: ACCOUNT_SUSPENSION_POLICY_PATH,
    policyLabel: 'Conduct & suspension policy',
  },
  false_credentials: {
    hint: 'Fake degrees, misleading subjects or rates, or identity claims that do not match verification.',
    placeholder:
      'Explain what on the profile seems false and include screenshots or links if you have them...',
    policyPath: '/tutor/verification/terms',
    policyLabel: 'Tutor verification terms',
  },
  misinformation: {
    hint: 'Deliberately harmful or false teaching claims — not honest mistakes or everyday tutoring disagreements.',
    placeholder: 'Describe what was taught or claimed and why you believe it was knowingly false...',
  },
  fraud: {
    hint: 'Intentional scams, fake payment proof, or abuse of bookings and refunds after using in-app refund tools.',
    placeholder:
      'Include booking dates, payment amounts, what proof was shown, and steps you already took in Appointments...',
    policyPath: TUTOR_REFUND_POLICY_PATH,
    policyLabel: TUTOR_REFUND_POLICY_TITLE,
  },
  other: {
    hint: 'Only if no other category fits. For app bugs, login issues, or account requests, use Help → Submit support ticket.',
    placeholder: 'Describe the issue with enough detail for our team to review...',
  },
}

export function defaultReportCategory(
  contextType: ReportContextType,
  reportedUserRole: UserRole,
): ReportCategory {
  if (contextType === 'conversation') return 'harassment'
  if (contextType === 'appointment') return 'no_show'
  if (reportedUserRole === 'tutor') return 'false_credentials'
  if (reportedUserRole === 'student') return 'no_show'
  return 'harassment'
}

export function getReportCategoryGuidance(category: ReportCategory): ReportCategoryGuidance {
  if (category in REPORT_CATEGORY_GUIDANCE) {
    return REPORT_CATEGORY_GUIDANCE[category as keyof typeof REPORT_CATEGORY_GUIDANCE]
  }
  return REPORT_CATEGORY_GUIDANCE.other
}

export const APPOINTMENT_REPORT_REFUND_NOTE =
  'For deposit refund problems on this booking, tap I did not receive it on the refund panel first. Report here for no-shows, misconduct, or refund non-compliance after that step.'

export const APPOINTMENT_REPORT_ELIGIBILITY_NOTE =
  'Concerns about a student’s age or parent link should include the student’s registered details. See the Student Eligibility policy.'

export const APPOINTMENT_REPORT_ELIGIBILITY_POLICY_PATH = STUDENT_ELIGIBILITY_PATH

import { ABOUT_PATH, ABOUT_TITLE } from '@/constants/about'
import { ACCOUNT_SUSPENSION_POLICY_PATH, ACCOUNT_SUSPENSION_POLICY_TITLE } from '@/constants/accountSuspensionPolicy'
import {
  PRIVACY_POLICY_PATH,
  PRIVACY_POLICY_TITLE,
  TERMS_OF_SERVICE_PATH,
  TERMS_OF_SERVICE_TITLE,
} from '@/constants/platformLegal'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import { BOOKING_HOME_DEPOSIT_PERCENT, BOOKING_PAYMENT_TERMS_PATH } from '@/constants/bookingPayment'
import { STUDENT_ELIGIBILITY_POLICY_TITLE } from '@/constants/studentEligibilityPolicy'
import { PARENT_VERIFICATION_TERMS_PATH, PARENT_VERIFICATION_TERMS_TITLE } from '@/constants/parentVerificationTerms'
import { REVIEWS_RATINGS_POLICY_PATH, REVIEWS_RATINGS_POLICY_TITLE } from '@/constants/reviewsRatingsPolicy'
import {
  SESSION_SAFETY_POLICY_PATH,
  SESSION_SAFETY_POLICY_TITLE,
} from '@/constants/sessionSafetyPolicy'
import { STUDENT_NO_SHOW_POLICY_TITLE } from '@/constants/studentNoShowPolicy'
import { TUTOR_REFUND_POLICY_TITLE } from '@/constants/tutorRefundPolicy'

export { BOOKING_PAYMENT_TERMS_PATH } from '@/constants/bookingPayment'
export const BOOKING_PAYMENT_TERMS_TITLE = 'Booking & Payment Terms'

export const STUDENT_NO_SHOW_POLICY_PATH = `${BOOKING_PAYMENT_TERMS_PATH}#student-no-show-policy`
export const TUTOR_REFUND_POLICY_PATH = `${BOOKING_PAYMENT_TERMS_PATH}#tutor-refund-policy`

export interface PlatformPolicyLink {
  label: string
  to: string
  /** Short hint for help sidebars and expanded footers */
  description?: string
}

export const PLATFORM_LEGAL_POLICY_LINKS: PlatformPolicyLink[] = [
  {
    label: TERMS_OF_SERVICE_TITLE,
    to: TERMS_OF_SERVICE_PATH,
    description: 'Master agreement for using TutorHire.',
  },
  {
    label: PRIVACY_POLICY_TITLE,
    to: PRIVACY_POLICY_PATH,
    description: 'How we collect, use, and protect your information.',
  },
  {
    label: STUDENT_ELIGIBILITY_POLICY_TITLE,
    to: STUDENT_ELIGIBILITY_PATH,
    description: 'Age requirements for students aged 6–14, 15–17, and 18+.',
  },
  {
    label: ACCOUNT_SUSPENSION_POLICY_TITLE,
    to: ACCOUNT_SUSPENSION_POLICY_PATH,
    description: 'Warnings, temporary suspensions, escalating penalties, and permanent bans.',
  },
  {
    label: SESSION_SAFETY_POLICY_TITLE,
    to: SESSION_SAFETY_POLICY_PATH,
    description: 'Home visit safety, video sessions, messaging rules, and conduct reporting.',
  },
  {
    label: REVIEWS_RATINGS_POLICY_TITLE,
    to: REVIEWS_RATINGS_POLICY_PATH,
    description: 'Who may rate tutors, honest feedback, and review dispute handling.',
  },
  {
    label: BOOKING_PAYMENT_TERMS_TITLE,
    to: BOOKING_PAYMENT_TERMS_PATH,
    description: `Online full pay, home ${BOOKING_HOME_DEPOSIT_PERCENT}% deposit, GCash/Maya, cancellations, and booking rules.`,
  },
  {
    label: STUDENT_NO_SHOW_POLICY_TITLE,
    to: STUDENT_NO_SHOW_POLICY_PATH,
    description: 'No-shows, late arrivals, cancellation notice, and deposit retention.',
  },
  {
    label: TUTOR_REFUND_POLICY_TITLE,
    to: TUTOR_REFUND_POLICY_PATH,
    description: '48-hour tutor refunds, proof upload, non-compliance consequences, and obligations after suspension or ban.',
  },
]

export const PLATFORM_INFO_LINKS: PlatformPolicyLink[] = [
  {
    label: ABOUT_TITLE,
    to: ABOUT_PATH,
    description: 'What TutorHire is, who it is for, and who built the platform.',
  },
  {
    label: 'Tutor verification terms',
    to: '/tutor/verification/terms',
    description: 'Requirements and obligations when applying as a verified tutor.',
  },
  {
    label: PARENT_VERIFICATION_TERMS_TITLE,
    to: PARENT_VERIFICATION_TERMS_PATH,
    description: 'ID verification requirements and obligations for verified parents.',
  },
]

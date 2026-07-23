import { VERIFICATION_FEE } from '@/constants/verification'
import { TUTOR_AGE_REQUIREMENT_SHORT } from '@/constants/tutorEligibility'
import {
  SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS,
  SUSPENSION_BAN_REFUND_EFFECT_TITLE,
} from '@/constants/suspensionRefundObligations'
import {
  TUTOR_REFUND_POLICY_PARAGRAPHS,
  TUTOR_REFUND_POLICY_TITLE,
} from '@/constants/tutorRefundPolicy'

export const TUTOR_VERIFICATION_TERMS_PATH = '/tutor/verification/terms'

export const TUTOR_VERIFICATION_TERMS_TITLE = 'Tutor Verification Terms & Conditions'

export const TUTOR_VERIFICATION_TERMS_INTRO = [
  'By submitting a tutor verification application on TutorHire, you agree to the following terms.',
] as const

export const TUTOR_VERIFICATION_TERMS_SECTIONS = [
  {
    title: '1. Eligibility',
    paragraphs: [
      TUTOR_AGE_REQUIREMENT_SHORT,
      'You represent that the date of birth on your TutorHire tutor account is accurate. Birth date cannot be changed after registration.',
    ],
  },
  {
    title: '2. Verification fee',
    paragraphs: [
      `A one-time verification fee of ₱${VERIFICATION_FEE} is required to process your application. Payment must be made via the methods shown on the verification page, and proof of payment must be uploaded with your application.`,
    ],
  },
  {
    title: '3. Document authenticity',
    paragraphs: [
      'You confirm that all submitted documents (government ID, diplomas, certificates, and credentials) are genuine and belong to you. Submitting false or forged documents may result in permanent account suspension.',
    ],
  },
  {
    title: '4. Review process',
    paragraphs: [
      'TutorHire administrators will review your application and payment proof. Approval is not guaranteed. Unverified tutors cannot receive booking requests on the platform.',
    ],
  },
  {
    title: '5. Rejection & re-submission',
    paragraphs: [
      'If your application is rejected, you may correct your submission and re-apply once within 30 days at no additional charge. Refunds are handled case-by-case for administrative errors. Fraudulent submissions are not eligible for refund.',
    ],
  },
  {
    title: '6. Platform use',
    paragraphs: [
      'Only verified tutors may accept bookings, manage appointments, and create assignments. TutorHire reserves the right to revoke verification if platform policies are violated.',
    ],
  },
  {
    title: `7. ${TUTOR_REFUND_POLICY_TITLE}`,
    paragraphs: [...TUTOR_REFUND_POLICY_PARAGRAPHS],
  },
  {
    title: SUSPENSION_BAN_REFUND_EFFECT_TITLE,
    paragraphs: [...SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS],
  },
] as const

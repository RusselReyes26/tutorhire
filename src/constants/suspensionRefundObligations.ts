import { BOOKING_PAYMENT_TERMS_PATH } from '@/constants/bookingPayment'

export const SUSPENSION_BAN_REFUND_EFFECT_ANCHOR = `${BOOKING_PAYMENT_TERMS_PATH}#suspension-ban-refund-effect`

export const SUSPENSION_BAN_REFUND_EFFECT_TITLE = 'Effect of Suspension or Permanent Ban'

export const SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS = [
  'Suspending, restricting, or permanently banning a user\'s TutorHire account does not remove any outstanding payment obligations, refund responsibilities, or other contractual obligations arising from tutoring sessions arranged through the TutorHire platform. Any unpaid fees, outstanding balances, agreed refunds, or other obligations must still be fulfilled, even if the user can no longer access TutorHire.',
  'TutorHire may retain records of the transaction and, where appropriate, assist in reviewing disputes or provide available records in accordance with applicable laws and these Terms. However, TutorHire is not responsible for collecting payments, enforcing private agreements, or assuming the financial obligations of any user. Each user remains solely responsible for fulfilling all financial and contractual obligations incurred through the platform.',
] as const

/** Short form for in-app summaries, help excerpts, and booking UI. */
export const SUSPENSION_BAN_REFUND_EFFECT_SUMMARY =
  'Suspension or a permanent ban does not cancel refunds, deposits, or other payment obligations from sessions booked on TutorHire. Users must still fulfill agreed refunds and balances; TutorHire does not collect payments on your behalf.'

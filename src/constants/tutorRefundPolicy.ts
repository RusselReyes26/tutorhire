import { BOOKING_HOME_DEPOSIT_PERCENT } from '@/constants/bookingDeposit'
import { SUSPENSION_BAN_REFUND_EFFECT_SUMMARY } from '@/constants/suspensionRefundObligations'

export const TUTOR_REFUND_POLICY_TITLE = 'Tutor Refund Policy and Non-Compliance'

export const TUTOR_REFUND_POLICY_PARAGRAPHS = [
  `If a tutor receives a deposit or advance payment for a tutoring session arranged through TutorHire and is unable to provide the agreed tutoring service due to the tutor's cancellation, absence, unavailability, or any fault attributable to the tutor, the tutor shall issue a full refund of the amount actually paid for that booking (home deposit or online advance) to the student within forty-eight (48) hours from the cancellation or failed session. For home sessions, the deposit is ${BOOKING_HOME_DEPOSIT_PERCENT}% of the session fee unless a different amount was recorded for that booking; refunds follow the paid amount, not a fixed platform flat fee.`,
  'The tutor must upload valid proof of refund through the TutorHire platform, including but not limited to transaction receipts, bank transfer confirmations, e-wallet records, screenshots, or other acceptable evidence demonstrating that the refund has been completed.',
  'The student shall confirm receipt of the refunded amount through the TutorHire platform within twenty-four (24) hours of the tutor uploading proof. Upon confirmation, or if the student does not respond within that period, the refund case shall be considered resolved and closed as received.',
  'If the tutor fails to provide the refund within the required forty-eight (48) hour period, fails to submit proof of refund, or if the refund is disputed by either party, TutorHire reserves the right to investigate the matter and request additional supporting documents and evidence from both the tutor and the student.',
  'Failure by a tutor to comply with the refund obligation may result in account suspension, permanent removal from the TutorHire platform, restriction of platform access, removal of tutor listings, and other administrative actions deemed appropriate by TutorHire.',
  'The student may also pursue available legal remedies under Philippine law, including actions for breach of contract, collection of money, recovery of sums paid, and claims arising from unjust enrichment under Article 22 of the Civil Code of the Philippines, which provides that a person who acquires or retains something at the expense of another without just or legal ground shall return the same.',
  'TutorHire serves solely as a platform that facilitates connections between students and tutors and is not a party to any tutoring agreement between users. While TutorHire may assist in reviewing disputes and gathering supporting evidence, the tutor remains solely responsible for fulfilling refund obligations and any liabilities arising from failure to do so.',
  'By registering as a tutor and using the TutorHire platform, the tutor acknowledges that they are 18 years or older, and understands and agrees to comply with this refund policy and all related obligations set forth in these Terms and Conditions.',
] as const

export const TUTOR_REFUND_POLICY_SUMMARY = [
  `Issue a full refund of the deposit or advance actually paid within 48 hours when you cancel, are absent, or otherwise fail to deliver the agreed session (home: typically ${BOOKING_HOME_DEPOSIT_PERCENT}% deposit; online: full advance).`,
  'Upload valid GCash/Maya or other refund proof through TutorHire before the student confirms receipt.',
  'Non-compliance may lead to suspension, removal from the platform, or other administrative action.',
  SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
] as const

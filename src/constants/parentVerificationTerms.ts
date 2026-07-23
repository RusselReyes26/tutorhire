import {
  SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS,
  SUSPENSION_BAN_REFUND_EFFECT_TITLE,
} from '@/constants/suspensionRefundObligations'

export const PARENT_VERIFICATION_TERMS_PATH = '/parent-verification-terms'

export const PARENT_VERIFICATION_TERMS_TITLE = 'Parent Verification Terms & Conditions'

export const PARENT_VERIFICATION_TERMS_ACCEPTANCE_LABEL =
  'I have read and agree to the Parent Verification Terms & Conditions, and I confirm that I am the parent or legal guardian of the student(s) I link and that the ID submitted is authentic.'

export const PARENT_VERIFICATION_TERMS_INTRO = [
  'By submitting a parent verification application on TutorHire, you agree to the following terms together with our Terms of Service, Privacy Policy, and Student Eligibility Policy.',
] as const

export const PARENT_VERIFICATION_TERMS_SECTIONS = [
  {
    title: '1. Purpose of verification',
    paragraphs: [
      'Parent verification confirms that you are a parent or legal guardian using TutorHire to link student accounts and, when approved, book or pay for sessions on behalf of linked children aged 6–14, or provide optional family oversight for older students.',
    ],
  },
  {
    title: '2. Documents required',
    paragraphs: [
      'You must upload a clear, valid government-issued photo ID that shows your name and matches the name on your TutorHire account. TutorHire may request additional information if the submission is unclear or inconsistent.',
    ],
  },
  {
    title: '3. Accuracy and authorization',
    paragraphs: [
      'You confirm that the ID and information you submit are genuine and belong to you; that you are the parent or legal guardian of the student(s) you intend to link, or you have lawful authority to act on their behalf; and that you will not use a verified parent account to impersonate another guardian or circumvent student age rules.',
      'Submitting false, forged, or misleading documents may result in rejection, suspension, or permanent ban.',
    ],
  },
  {
    title: '4. Review process',
    paragraphs: [
      'TutorHire administrators review applications manually. Approval is not guaranteed. Review typically takes 1–2 business days but may take longer during peak periods.',
      'Until approved, you cannot complete parent linking for booking purposes or book on behalf of linked students, as described in the Student Eligibility Policy.',
    ],
  },
  {
    title: '5. Verification fee',
    paragraphs: [
      'Parent verification is currently free of charge. TutorHire may introduce or change fees in the future with notice through the Terms of Service or this page.',
    ],
  },
  {
    title: '6. Rejection and re-submission',
    paragraphs: [
      'If your application is rejected, you will receive a reason when possible. You may correct your submission and apply again unless the rejection was for fraud or serious policy violations.',
    ],
  },
  {
    title: '7. Data use and retention',
    paragraphs: [
      'Submitted ID images are used only to verify your identity and parent or guardian status, reviewed by authorized administrators, and handled according to the Privacy Policy. TutorHire may retain verification records as needed for safety, dispute resolution, and legal compliance.',
    ],
  },
  {
    title: '8. Ongoing obligations',
    paragraphs: [
      'Verification does not transfer responsibility away from you. Verified parents remain responsible for supervising linked students’ use of TutorHire; bookings and payments made on their behalf; accepting platform terms where required (including booking acknowledgments); and promptly reporting unauthorized account use or safety concerns.',
      'TutorHire may revoke verified status if policies are violated or if information is found to be false.',
    ],
  },
  {
    title: `9. ${SUSPENSION_BAN_REFUND_EFFECT_TITLE}`,
    paragraphs: [...SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS],
  },
] as const

export const PARENT_VERIFICATION_TERMS_SUMMARY = [
  'Government ID required to confirm parent or guardian identity.',
  'Approval is manual and not guaranteed; typically 1–2 business days.',
  'Currently free; false documents may lead to suspension or ban.',
  'Verified parents remain responsible for linked students and bookings.',
] as const

import {
  SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS,
  SUSPENSION_BAN_REFUND_EFFECT_TITLE,
} from '@/constants/suspensionRefundObligations'

export const ACCOUNT_SUSPENSION_POLICY_PATH = '/account-suspension-policy'

export const ACCOUNT_SUSPENSION_POLICY_TITLE =
  'Account Suspension, Restrictions & Permanent Ban Policy'

export const ACCOUNT_SUSPENSION_POLICY_INTRO = [
  'TutorHire may restrict or remove platform access when users violate our Terms, booking rules, community standards, or applicable law. This policy explains how temporary suspensions, escalating penalties, and permanent bans work on TutorHire (Rosario, Batangas service area).',
  'By using TutorHire, you agree to this policy together with our Booking Payment Terms, Student Eligibility Policy, and other platform rules.',
] as const

export const ACCOUNT_SUSPENSION_POLICY_SECTIONS = [
  {
    title: '1. Who this policy applies to',
    paragraphs: [
      'Temporary suspensions and permanent bans may apply to student, tutor, and parent accounts. Admin accounts are not subject to these automated discipline flows.',
      'Parents are responsible for bookings and payments made on behalf of linked children. Restricting a parent account blocks booking for linked students through that parent profile.',
    ],
  },
  {
    title: '2. What triggers enforcement',
    paragraphs: [
      'Most enforcement begins with a user report or support ticket. TutorHire administrators review reports and choose an appropriate resolution action.',
      'When an administrator resolves a report with a Temporary suspension action, the platform applies the suspension immediately — no separate manual step is required after resolution.',
      'Administrators may also suspend or permanently ban an account directly from All Users without a prior report when circumstances require immediate action.',
      'No-show incidents (missing a scheduled session without proper notice) are a common reason for suspension, but suspension may also follow other report categories such as harassment, fraud, false credentials, spam, or policy abuse when an administrator selects that outcome.',
    ],
  },
  {
    title: '3. No-show rules (sessions)',
    paragraphs: [
      'A student who books and pays but fails to attend without prior notice may be treated as a no-show. A student more than 15 minutes late without notifying the tutor may also be treated as a no-show at the tutor’s discretion.',
      'Students should cancel or reschedule at least 24 hours before the session unless both parties agree otherwise. Tutors may retain deposits or advance payments for qualifying no-shows as described in the Booking Payment Terms.',
      'Tutors who repeatedly miss sessions, fail to honor confirmed bookings, or abuse the scheduling system may face the same escalating suspension process.',
    ],
  },
  {
    title: '4. Temporary suspension — escalating duration',
    paragraphs: [
      'Temporary suspensions use an escalating schedule based on how many prior suspensions (offenses) are on record:',
      '• 1st offense: 3 days',
      '• 2nd offense: 7 days',
      '• 3rd offense and beyond: 14 days per offense',
      'The offense counter is retained even after a suspension ends, so repeat violations receive longer restrictions.',
      'Suspensions end automatically when the restriction period expires. Administrators may lift a suspension early but offense history remains for future escalations.',
    ],
  },
  {
    title: '5. Effect by account type',
    paragraphs: [
      'Students: cannot book new tutoring sessions while suspended. They may still sign in, view existing appointments, assignments, and account settings unless permanently banned.',
      'Tutors: profile is hidden from Find Tutors while suspended. They may still manage existing appointments unless permanently banned.',
      'Parents: cannot book new sessions on behalf of linked children while suspended. Linked student accounts are not automatically suspended unless the student is separately disciplined.',
      'Tutors on a 3rd suspension offense are also unverified and removed from live listings until they complete verification again.',
    ],
  },
  {
    title: '6. Permanent ban',
    paragraphs: [
      'A permanent ban is reserved for serious or repeated violations, fraud, harassment, safety risks, or conduct that makes continued platform access unacceptable.',
      'Banned users may still sign in only to view account settings, submit an appeal through Support, or request account deletion, but cannot book sessions, appear in Find Tutors, accept appointments, or use messaging for new arrangements.',
      'Permanent bans require an administrator reason and may only be lifted by an administrator.',
    ],
  },
  {
    title: `7. ${SUSPENSION_BAN_REFUND_EFFECT_TITLE}`,
    paragraphs: [...SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS],
  },
  {
    title: '8. Reports, warnings, and other outcomes',
    paragraphs: [
      'Not every report results in suspension. Administrators may issue a warning, request profile changes, remove content, unverify a tutor, dismiss a report, or take other appropriate action.',
      'When a report is resolved, the reporter may receive a resolution update describing the outcome. Internal administrator notes on suspensions are not always shown to the reported user.',
      'Submitting false or malicious reports may itself lead to warnings or account restrictions.',
    ],
  },
  {
    title: '9. Appeals and questions',
    paragraphs: [
      'If you believe a suspension or ban was applied in error, open a Support ticket from Help in your dashboard and include your account email, the appointment or report reference if known, and any supporting explanation.',
      'TutorHire may request additional evidence before changing an enforcement decision. Decisions are made in good faith to protect students, parents, tutors, and the community.',
    ],
  },
] as const

export const ACCOUNT_SUSPENSION_POLICY_SUMMARY = [
  'Suspensions are usually applied when an admin resolves a report or acts from All Users.',
  'Escalation: 3 → 7 → 14 days; tutors lose verification on the 3rd offense.',
  'Students lose booking access; tutors are hidden; parents cannot book for children.',
  'Permanent bans block core platform use and require admin review to lift.',
  'Suspension or a ban does not cancel outstanding refunds or payment obligations from prior sessions.',
] as const

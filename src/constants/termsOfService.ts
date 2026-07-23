import { BOOKING_HOME_DEPOSIT_PERCENT } from '@/constants/bookingDeposit'
import { SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS } from '@/constants/suspensionRefundObligations'

export const TERMS_OF_SERVICE_INTRO = [
  'These Terms of Service ("Terms") govern your access to and use of TutorHire, an online platform that connects students, parents, and tutors in Rosario, Batangas and nearby areas.',
  'By creating an account or using TutorHire, you agree to these Terms together with our Privacy Policy and all platform policies referenced below.',
] as const

export const TERMS_OF_SERVICE_SECTIONS = [
  {
    title: '1. The TutorHire platform',
    paragraphs: [
      'TutorHire provides scheduling, messaging, assignments, video sessions, and related tools. TutorHire is a platform only — tutoring agreements are between students (or their parents) and tutors.',
      'Session payments are made directly between users via GCash or Maya unless otherwise stated. TutorHire does not hold tutoring funds as escrow.',
    ],
  },
  {
    title: '2. Accounts and eligibility',
    paragraphs: [
      'You must provide accurate registration information, including your date of birth where required. Student age rules are set out in the Student Eligibility and Age Requirements policy.',
      'You must be 18 years or older to register as a tutor. A tutor’s date of birth provided at registration cannot be changed afterward.',
      'Parents may link to student accounts subject to verification. Tutors must complete verification before appearing as verified on the platform.',
      'You are responsible for maintaining the security of your login credentials and for activity under your account.',
    ],
  },
  {
    title: '3. Bookings, payments, and cancellations',
    paragraphs: [
      `Booking requests are subject to the Booking & Payment Terms. Online sessions require full (100%) payment upfront. Home-based sessions only require a ${BOOKING_HOME_DEPOSIT_PERCENT}% deposit of the session fee within the payment deadline, with the balance paid in person; address sharing for home sessions follows those terms.`,
      'Student no-shows, late arrivals, and cancellation notice requirements are described in the Student No-Show and Cancellation Policy.',
      'Tutors who cancel or fail to deliver agreed sessions must comply with the Tutor Refund Policy and Non-Compliance provisions.',
      SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS[0],
    ],
  },
  {
    title: '4. Conduct and enforcement',
    paragraphs: [
      'Harassment, fraud, false credentials, abuse of the booking system, and other policy violations may result in warnings, restrictions, suspension, or permanent removal as described in the Account Suspension, Restrictions & Permanent Ban Policy.',
      'TutorHire may investigate reports, request supporting documents, and take action it reasonably believes necessary to protect users and the integrity of the platform.',
      SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS[1],
    ],
  },
  {
    title: '5. Content and communications',
    paragraphs: [
      'You agree not to post unlawful, harmful, or misleading content. TutorHire may remove content or restrict features when policies are violated.',
      'Messages and session tools are provided for legitimate tutoring-related communication.',
    ],
  },
  {
    title: '6. Disclaimers and limitation of liability',
    paragraphs: [
      'TutorHire provides the platform "as is" to the fullest extent permitted by law. We do not guarantee specific academic outcomes, tutor availability, or uninterrupted service.',
      'To the extent permitted by law, TutorHire is not liable for disputes, payments, or conduct between users, except as expressly stated in these Terms or applicable law.',
    ],
  },
  {
    title: '7. Changes and contact',
    paragraphs: [
      'We may update these Terms or related policies. Material changes will be reflected on the platform. Continued use after updates constitutes acceptance of the revised Terms.',
      'Questions about these Terms may be sent to tutorhiresupport@gmail.com or through Help → Submit Ticket in your dashboard.',
    ],
  },
] as const

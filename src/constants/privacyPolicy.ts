export const PRIVACY_POLICY_INTRO = [
  'This Privacy Policy explains how TutorHire collects, uses, and protects personal information when you use our platform.',
  'By registering or using TutorHire, you acknowledge this policy together with our Terms of Service.',
] as const

export const PRIVACY_POLICY_SECTIONS = [
  {
    title: '1. Information we collect',
    paragraphs: [
      'Account information such as name, email, role, date of birth (for students and tutors), and profile details you provide.',
      'Verification documents for tutors and parents where you choose to apply for verification.',
      'Booking, payment proof metadata, messages, assignments, session activity, and support reports submitted through the platform.',
      'Technical data such as login timestamps and device/browser information needed to operate and secure the service.',
    ],
  },
  {
    title: '2. How we use information',
    paragraphs: [
      'To create and manage accounts, enable bookings, display tutor listings, and provide messaging and video sessions.',
      'To verify identities where required, investigate reports, enforce policies, and comply with legal obligations.',
      'To improve platform safety, troubleshoot issues, and communicate important service updates.',
    ],
  },
  {
    title: '3. Sharing and disclosure',
    paragraphs: [
      'Tutors and students see information needed to complete bookings — for example names, subjects, session times, and home addresses only when deposit or confirmation rules are met.',
      'Linked parents may view information about their linked children as enabled by the platform.',
      'We may disclose information when required by law, to protect safety, or to respond to valid legal requests.',
      'We do not sell personal information to third parties for their marketing.',
    ],
  },
  {
    title: '4. Data retention and security',
    paragraphs: [
      'We retain account and transaction-related records as needed to operate the service, resolve disputes, and meet legal requirements.',
      'We use reasonable administrative and technical safeguards. No system is completely secure; report suspected unauthorized access promptly.',
    ],
  },
  {
    title: '5. Children and parental roles',
    paragraphs: [
      'Student age requirements and parental involvement are described in the Student Eligibility and Age Requirements policy.',
      'Parents who link to a child account may access information necessary to supervise bookings and progress as provided by the platform.',
    ],
  },
  {
    title: '6. Your choices',
    paragraphs: [
      'You may update profile and settings information in your dashboard where available.',
      'Account deletion requests may be submitted through Settings or Help; administrators process approved deletion requests.',
      'You may contact tutorhiresupport@gmail.com with privacy questions or concerns.',
    ],
  },
  {
    title: '7. Policy updates',
    paragraphs: [
      'We may update this Privacy Policy from time to time. The current version is always available on TutorHire. Continued use after updates constitutes acknowledgment of the revised policy.',
    ],
  },
] as const

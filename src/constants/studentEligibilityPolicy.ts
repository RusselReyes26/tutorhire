export const STUDENT_ELIGIBILITY_POLICY_TITLE = 'Student Eligibility and Age Requirements'

export const STUDENT_ELIGIBILITY_POLICY_INTRO = [
  'To promote a safe and responsible learning environment, TutorHire has established the following age requirements for students using the platform.',
  'By creating or using a TutorHire student account, you agree to comply with these provisions together with our Terms of Service, Privacy Policy, and related platform policies.',
] as const

/** Shown on registration, setup, and settings for ages 6–14. */
export const STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY =
  'Students aged 6–14 may create their own learner account and browse tutors, but need a verified parent link (confirmed in Account Settings) before booking or messaging tutors.'

/** Shown on registration and settings for ages 15–17. */
export const STUDENT_ELIGIBILITY_TEEN_AGE_SUMMARY =
  'Students aged 15–17 may book and message tutors on their own after confirming parental permission. Linking a verified parent is optional for family oversight.'

export const STUDENT_ELIGIBILITY_SECTIONS = [
  {
    title: '1. Students Aged 6–14',
    paragraphs: [
      'Students between 6 and 14 years of age may create their own TutorHire learner account. However, they may not book tutoring sessions, contact tutors, initiate or complete payment transactions, or access other features requiring parental authorization until their account has been successfully linked to a verified parent or legal guardian.',
      'To establish the parent-child relationship within TutorHire, the parent or legal guardian must: (1) complete TutorHire’s parent verification process; (2) submit a parent-link request using the student’s registered email address and date of birth; and (3) have the linking request confirmed by the student through Account Settings. The parent-child relationship is valid only after verification and confirmation are complete.',
      'Prior to successful linking, the student may use limited platform features, including creating and editing their learner profile, browsing tutors, exploring available subjects, viewing tutor profiles, and accessing other learning features designated by TutorHire. During this period, the student will not be permitted to schedule tutoring sessions, communicate with tutors through the platform, or initiate or complete payment transactions.',
      'Once the account has been successfully linked, the verified parent or legal guardian is responsible for accepting TutorHire’s Terms of Service and Privacy Policy on the student’s behalf when applicable, managing bookings and payments, supervising the student’s use of the platform, and ensuring compliance with these Terms. The linked student may book and message tutors through their own profile; the parent remains responsible for oversight and payments.',
    ],
  },
  {
    title: '2. Students Aged 15–17',
    paragraphs: [
      'Students between 15 and 17 years of age may independently register and manage their own TutorHire account. By registering, the student represents and warrants that they have obtained the permission of their parent or legal guardian to use TutorHire and to agree to these Terms and the Privacy Policy.',
      'TutorHire does not routinely require proof of parental or legal guardian consent during registration. However, TutorHire reserves the right, at its sole discretion, to request reasonable evidence of such consent, restrict certain account features, suspend the account, or take any other appropriate action if there is reason to believe that the required permission has not been obtained or that false or misleading information has been provided.',
      'Students aged 15–17 are not required to link a parent account to book or message tutors, but may optionally link a verified parent for family oversight. Booking-gated messaging rules still apply. Students in this age group are responsible for maintaining account security and for all activities conducted through their account, subject to applicable laws governing minors.',
    ],
  },
  {
    title: '3. Students Aged 18 and Above',
    paragraphs: [
      'Individuals who are 18 years of age or older may independently create, manage, and use a TutorHire account without parental involvement. Adult users are solely responsible for all activities conducted under their account, including bookings, communications, payments, and compliance with these Terms.',
    ],
  },
  {
    title: '4. Accurate Age Information',
    paragraphs: [
      'All users must provide complete, accurate, and truthful information regarding their date of birth and other registration details during registration or when completing their learner profile.',
      'Providing false, misleading, or inaccurate information, including misrepresenting one’s age or identity to circumvent TutorHire’s eligibility requirements, constitutes a violation of these Terms and may result in suspension, restriction, or permanent termination of the account without prior notice.',
    ],
  },
  {
    title: '5. Parent or Legal Guardian Responsibilities',
    paragraphs: [
      'Where parental or legal guardian involvement is required under these Terms, the parent or legal guardian is responsible for: supervising the student’s use of TutorHire; ensuring compliance with these Terms and applicable laws; managing tutoring bookings and payments where applicable; monitoring the student’s participation in tutoring sessions as appropriate; and promptly notifying TutorHire of any unauthorized use of the student’s account or changes affecting the parent-child relationship.',
    ],
  },
  {
    title: '6. TutorHire’s Right to Verify',
    paragraphs: [
      'TutorHire reserves the right, at any time and at its sole discretion, to verify a user’s age, identity, or parental or legal guardian authorization whenever reasonably necessary to protect user safety, investigate suspected violations, prevent fraud or misuse, resolve disputes, comply with law, or enforce TutorHire policies.',
      'Failure to provide requested information within a reasonable period may result in temporary suspension, restriction, or permanent termination of the account.',
    ],
  },
  {
    title: '7. Misrepresentation and Violations',
    paragraphs: [
      'Users who intentionally misrepresent their age, identity, parental authorization, or any other material information, or who attempt to circumvent TutorHire’s age requirements or verification processes, may have their accounts suspended or permanently removed.',
      'TutorHire reserves the right to cancel affected bookings, restrict access to platform features, or take any additional action deemed appropriate to protect the integrity and safety of the platform. TutorHire shall not be liable for any loss, damage, or consequences arising from a user’s false representation of age, identity, or authority to use the platform.',
    ],
  },
] as const

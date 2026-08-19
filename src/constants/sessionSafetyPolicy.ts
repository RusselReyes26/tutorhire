export const SESSION_SAFETY_POLICY_PATH = '/session-safety-policy'

export const SESSION_SAFETY_POLICY_TITLE = 'Session Safety & Conduct Policy'

export const SESSION_SAFETY_HOME_SECTION_ID = 'home-in-person-sessions'
export const SESSION_SAFETY_VIDEO_SECTION_ID = 'online-video-sessions'
export const SESSION_SAFETY_MESSAGING_SECTION_ID = 'messaging-and-communications'

export const SESSION_SAFETY_VIDEO_ANCHOR = `${SESSION_SAFETY_POLICY_PATH}#${SESSION_SAFETY_VIDEO_SECTION_ID}`
export const SESSION_SAFETY_HOME_ANCHOR = `${SESSION_SAFETY_POLICY_PATH}#${SESSION_SAFETY_HOME_SECTION_ID}`

export const SESSION_SAFETY_POLICY_INTRO = [
  'TutorHire connects students, parents, and tutors for online and home-based tutoring in Rosario, Batangas. This policy explains safety expectations, how video sessions work, and how in-app messaging may be used.',
  'You must be 18 years or older to register as a tutor. By booking or attending a session, you agree to this policy together with our Terms of Service, Booking Payment Terms, Account Suspension Policy, and Student Eligibility Policy.',
] as const

export const SESSION_SAFETY_POLICY_SECTIONS = [
  {
    id: SESSION_SAFETY_HOME_SECTION_ID,
    title: '1. Home and in-person sessions',
    paragraphs: [
      '1.1 Adult supervision for minors — Students under 18 should have a parent, legal guardian, or other responsible adult present or immediately available during home-based sessions, especially when the tutor visits the student’s residence.',
      '1.2 Safe meeting environment — Sessions should take place in a suitable learning area (for example, a living room, study area, or other shared space in the home). Tutors and families may agree to meet in a neutral public location when appropriate, but all bookings and payments must still follow TutorHire’s booking and payment rules.',
      '1.3 Address sharing — A student’s home address is stored separately from the booking record and is shared with the assigned tutor only after deposit payment proof is submitted or the booking is confirmed, as described in the Booking Payment Terms. Do not share addresses or arrange visits outside the platform’s confirmed booking flow.',
      '1.4 Conduct during home visits — Tutors and students (and parents, when present) must behave professionally and respectfully. Harassment, threats, inappropriate physical contact, or any conduct that makes another person feel unsafe is prohibited and may result in immediate suspension or permanent ban.',
      '1.5 What TutorHire does not provide — TutorHire verifies tutor credentials and parent identity through its application processes, but does not conduct criminal background checks, home inspections, or provide insurance for in-person visits. Tutors and families are responsible for their own safety judgments and for complying with local law.',
      '1.6 If you feel unsafe — End the session, leave the area if needed, and contact local authorities in an emergency. Then report the incident through the appointment’s Report option or submit a Support ticket from Help with as much detail as possible (date, time, names, and what happened).',
    ],
  },
  {
    id: SESSION_SAFETY_VIDEO_SECTION_ID,
    title: '2. Online video sessions',
    paragraphs: [
      '2.1 Third-party video — Online sessions may use embedded video provided through a third-party service (for example, Jitsi). Video quality, connectivity, and availability depend on your device and internet connection. TutorHire is not responsible for third-party outages or technical failures.',
      '2.2 Joining a session — Students and tutors may join a confirmed online session 15 minutes before the scheduled start, through the scheduled end time. After the scheduled hour, anyone who stayed in the room may keep talking until End Session. Anyone who left, dropped, closed the tab, or lost the connection after that hour cannot rejoin. Do not share session links with people who are not part of the booked session.',
      '2.3 Recording — Do not record video or audio of a session without the explicit consent of all participants. Recording minors without parental consent is prohibited. Unauthorized recording may violate law and TutorHire policies.',
      '2.4 Appropriate conduct on video — Participants should dress appropriately, use a suitable background, and maintain a respectful learning environment. Sexual content, harassment, bullying, or displaying harmful material on camera is prohibited.',
      '2.5 Parents and guardians — Parents can view the booking, pay, and message on the platform, but they cannot enter the video room. The student joins from their own student account. For younger students, a parent or guardian should still be nearby or able to monitor when appropriate.',
      '2.6 No-show and technical issues — If a participant cannot join due to technical problems, notify the other party through TutorHire messaging when possible. Payment, refund, and no-show rules are governed by the Booking Payment Terms and Account Suspension Policy.',
    ],
  },
  {
    id: SESSION_SAFETY_MESSAGING_SECTION_ID,
    title: '3. Messaging and communications',
    paragraphs: [
      '3.1 Booking-gated messaging — TutorHire messaging is intended for tutoring-related communication between users who have an active or recent booking relationship, as enforced by the platform. Do not use TutorHire to solicit unrelated services, spam, or harass others.',
      '3.2 Professional communication — Messages should relate to scheduling, session details, assignments, payment questions within platform rules, or other legitimate tutoring matters. Abusive, threatening, sexually explicit, or discriminatory messages are prohibited.',
      '3.3 No off-platform arrangements — Users must not use TutorHire messaging to arrange sessions, payments, or refunds outside the platform’s booking and documented GCash/Maya payment flow. Off-platform deals weaken safety, dispute evidence, and refund protections. Violations may result in suspension or permanent ban.',
      '3.4 Privacy — Do not share passwords, full bank account numbers, or other sensitive credentials in chat. Share only what is needed for a session (for example, address after confirmation for home sessions).',
      '3.5 Reporting — Use Report from an appointment or profile, or Support from Help, for harassment, fraud, false credentials, no-shows, or policy violations. Include screenshots or other evidence when available.',
      '3.6 Enforcement — TutorHire may review reports and message context when investigating violations. Messages may be used to resolve disputes, enforce suspensions, or support refund decisions, consistent with the Privacy Policy.',
    ],
  },
  {
    title: '4. Relationship to other policies',
    paragraphs: [
      'This policy does not replace the Booking Payment Terms (payments, deposits, refunds), Account Suspension Policy (warnings, suspensions, bans), or Student Eligibility Policy (age and parent linking). Where topics overlap, the more specific policy applies to that topic.',
    ],
  },
] as const

export const SESSION_SAFETY_POLICY_SUMMARY = [
  'Tutors must be 18 years or older to register as a tutor.',
  'Minors: adult supervision recommended for home sessions; parents may monitor online sessions.',
  'Home visits: address shared only after deposit or confirmation; behave professionally; report safety issues immediately.',
  'Video: students and tutors join 15 minutes before start through the scheduled hour; a drop after that hour cannot rejoin. Parents cannot enter the video room. No unauthorized recording; appropriate conduct; third-party video may have outages.',
  'Messaging: tutoring only; no off-platform payment or booking; harassment and fraud are prohibited.',
  'TutorHire does not provide background checks or visit insurance.',
] as const

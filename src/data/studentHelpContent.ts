import {
  BOOKING_DEPOSIT_AMOUNT,
  BOOKING_PAYMENT_DUE_HOURS,
} from '@/constants/bookingPayment'

export type StudentHelpFaqBadge = 'popular' | 'new' | 'parent' | 'urgent'

export interface StudentHelpCategory {
  id: string
  title: string
  description: string
  icon: string
  iconColor: string
  iconBg: string
  articleCount: number
  searchTerms: string
}

export interface StudentHelpFaq {
  id: string
  question: string
  searchTerms: string
  badge?: StudentHelpFaqBadge
  category: string
  answerParagraphs: string[]
  links?: { label: string; to: string }[]
}

export const STUDENT_HELP_CATEGORIES: StudentHelpCategory[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    description: 'Sign up, set up profile, first booking',
    icon: 'ph:rocket-launch-fill',
    iconColor: '#06b6d4',
    iconBg: 'rgba(6,182,212,0.1)',
    articleCount: 5,
    searchTerms: 'getting started profile setup first booking account register',
  },
  {
    id: 'finding-booking',
    title: 'Finding & Booking',
    description: 'Search tutors, compare, book sessions',
    icon: 'ph:magnifying-glass-fill',
    iconColor: '#8b5cf6',
    iconBg: 'rgba(139,92,246,0.1)',
    articleCount: 8,
    searchTerms: 'find and book search tutor compare schedule',
  },
  {
    id: 'sessions',
    title: 'Sessions & Video',
    description: 'Join calls, recordings, no-shows',
    icon: 'ph:video-camera-fill',
    iconColor: '#059669',
    iconBg: 'rgba(16,185,129,0.1)',
    articleCount: 6,
    searchTerms: 'sessions video join call no-show online home',
  },
  {
    id: 'assignments',
    title: 'Assignments',
    description: 'Submit work, check grades, due dates',
    icon: 'ph:notebook-fill',
    iconColor: '#f43f5e',
    iconBg: 'rgba(244,63,94,0.1)',
    articleCount: 4,
    searchTerms: 'assignments submit grade homework due date',
  },
  {
    id: 'payments',
    title: 'Payments & Booking',
    description: 'GCash/Maya, deposits, refunds',
    icon: 'ph:wallet-fill',
    iconColor: '#f59e0b',
    iconBg: 'rgba(245,158,11,0.1)',
    articleCount: 5,
    searchTerms: 'payments booking gcash maya deposit refund cancel payment',
  },
  {
    id: 'parent',
    title: 'Parent Features',
    description: 'Link accounts, family monitoring',
    icon: 'ph:person-arms-spread-fill',
    iconColor: '#d97706',
    iconBg: 'rgba(245,158,11,0.1)',
    articleCount: 4,
    searchTerms: 'parent features link account family monitor children',
  },
]

export const STUDENT_HELP_FAQS: StudentHelpFaq[] = [
  {
    id: 'find-tutor',
    question: 'How do I find the right tutor?',
    searchTerms: 'how do i find the right tutor search filter compare book verified',
    badge: 'popular',
    category: 'finding-booking',
    links: [{ label: 'Find Tutors', to: '/tutors' }],
    answerParagraphs: [
      'Open Find Tutors to browse tutors by subject, session mode (online or home), hourly rate, and rating. Tap a profile to review their bio, subjects, qualifications, and student feedback before booking.',
      'Tutors with a verified badge have completed TutorHire’s document review. Use Messages to ask questions before you commit to a session.',
    ],
  },
  {
    id: 'book-session',
    question: 'How do I book a session?',
    searchTerms: 'how do i book a tutoring session step by step process payment',
    category: 'finding-booking',
    links: [
      { label: 'Find Tutors', to: '/tutors' },
      { label: 'Appointments', to: '/student/appointments' },
    ],
    answerParagraphs: [
      'From a tutor’s profile, choose a subject, session mode, date, and time, then accept the booking payment terms. Your request is sent to the tutor as pending.',
      `Go to Appointments and submit GCash or Maya payment within ${BOOKING_PAYMENT_DUE_HOURS} hours. Online sessions require the full fee; home sessions require a ₱${BOOKING_DEPOSIT_AMOUNT} deposit. The tutor confirms after reviewing your payment screenshot.`,
      'Once confirmed, join the video call from Appointments or Sessions at the scheduled time. Home visits show your address to the tutor only after deposit payment or confirmation.',
    ],
  },
  {
    id: 'need-account',
    question: 'Do I need an account to book?',
    searchTerms: 'do i need an account to book register sign up',
    category: 'getting-started',
    links: [{ label: 'Create account', to: '/register' }],
    answerParagraphs: [
      'Yes. Students need a free TutorHire account to book tutors, message them, track assignments, and view session history.',
      'Parents can also book on a child’s behalf after linking the student account from My Children on the parent dashboard.',
    ],
  },
  {
    id: 'tutor-cancels',
    question: 'What if my tutor cancels?',
    searchTerms: 'what if my tutor cancels last minute no show refund',
    badge: 'urgent',
    category: 'sessions',
    links: [{ label: 'Appointments', to: '/student/appointments' }],
    answerParagraphs: [
      'If a tutor declines or misses a session, you receive a notification on your dashboard. Open the appointment to see its updated status.',
      'For payment issues or tutor no-shows on home sessions, submit a report from the appointment so our team can review refund eligibility. You can book another tutor anytime from Find Tutors.',
    ],
  },
  {
    id: 'online-vs-home',
    question: 'Online vs. home sessions?',
    searchTerms: 'online face to face home session mode video in person',
    category: 'sessions',
    answerParagraphs: [
      'Online sessions run through TutorHire’s built-in video call — no travel needed and easy to schedule regularly. Full payment is required before the tutor confirms.',
      `Home sessions take place at your address (add it on My Profile first). A ₱${BOOKING_DEPOSIT_AMOUNT} deposit is due within ${BOOKING_PAYMENT_DUE_HOURS} hours; pay the remaining balance in person when the tutor arrives.`,
      'Many tutors offer both modes. Pick the format that fits each booking when you schedule.',
    ],
  },
  {
    id: 'payment-how',
    question: 'How do payments work?',
    searchTerms: 'how do payments work gcash maya deposit direct tutor refund',
    badge: 'popular',
    category: 'payments',
    links: [{ label: 'Payment terms', to: '/booking-payment-terms' }],
    answerParagraphs: [
      'Payments go directly to the tutor’s GCash or Maya number shown on the appointment — TutorHire does not hold session funds.',
      `Submit your payment screenshot and reference number on Appointments within ${BOOKING_PAYMENT_DUE_HOURS} hours. Unpaid booking requests are automatically cancelled.`,
      'If payment timing or refunds are disputed, submit a report from the appointment. Admins may mark refunds when a tutor no-shows.',
    ],
  },
  {
    id: 'assignments',
    question: 'How do assignments work?',
    searchTerms: 'how do assignments work submit grade feedback homework',
    category: 'assignments',
    links: [{ label: 'Assignments', to: '/student/assignments' }],
    answerParagraphs: [
      'When a tutor assigns work, it appears under Assignments with a due date and instructions. Open the assignment to upload your submission before the deadline.',
      'After your tutor grades it, you can view feedback and scores on the assignment detail page. Pending items are highlighted on your dashboard.',
    ],
  },
  {
    id: 'parent-link',
    question: 'How does parent linking work?',
    searchTerms: 'parent account link parent family monitor children email',
    badge: 'parent',
    category: 'parent',
    answerParagraphs: [
      'Parents create their own TutorHire account and link your student account from My Children using the email on your student profile.',
      'Once linked, a parent can book sessions for you, view your appointments and assignments, and monitor progress. Ask your parent to sign up at tutorhire.ph/register if they have not already.',
    ],
  },
  {
    id: 'report-support',
    question: 'How do I report an issue?',
    searchTerms: 'how do i report contact support ticket help safety',
    category: 'getting-started',
    links: [
      { label: 'Appointments', to: '/student/appointments' },
      { label: 'Settings', to: '/student/settings' },
    ],
    answerParagraphs: [
      'For payment or platform issues, open Help Center → Submit Ticket. To report a tutor or session problem, open Appointments, select the booking, and use Report. You can attach a screenshot when upload is enabled.',
      'Track submitted reports under Settings → Safety → My reports. Our team reviews reports and notifies you when a case is resolved.',
    ],
  },
  {
    id: 'delete-account',
    question: 'Can I delete my account?',
    searchTerms: 'can i delete my account permanently remove data close account',
    category: 'getting-started',
    links: [
      { label: 'Settings', to: '/student/settings' },
      { label: 'Help Center', to: '/student/help' },
    ],
    answerParagraphs: [
      'Self-service account deletion is not available. Only TutorHire administrators can permanently remove accounts.',
      'To request deletion, go to Settings → Request Account Deletion, or Help Center → Submit Ticket and choose Account deletion request. Track requests under Settings → My reports.',
    ],
  },
]

export const STUDENT_HELP_POPULAR_SEARCHES = [
  'book a tutor',
  'cancel booking',
  'parent account',
  'assignment help',
] as const

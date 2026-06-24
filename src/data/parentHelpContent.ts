import {
  BOOKING_DEPOSIT_AMOUNT,
  BOOKING_PAYMENT_DUE_HOURS,
} from '@/constants/bookingPayment'

export type ParentHelpFaqBadge = 'popular' | 'new' | 'urgent'

export interface ParentHelpCategory {
  id: string
  title: string
  description: string
  icon: string
  iconColor: string
  iconBg: string
  articleCount: number
  searchTerms: string
}

export interface ParentHelpFaq {
  id: string
  question: string
  searchTerms: string
  badge?: ParentHelpFaqBadge
  category: string
  answerParagraphs: string[]
  links?: { label: string; to: string }[]
}

export const PARENT_HELP_CATEGORIES: ParentHelpCategory[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    description: 'Create account, link child, first booking',
    icon: 'ph:rocket-launch-fill',
    iconColor: '#06b6d4',
    iconBg: 'rgba(6,182,212,0.1)',
    articleCount: 5,
    searchTerms: 'getting started parent account register link child first booking',
  },
  {
    id: 'children',
    title: 'My Children',
    description: 'Link accounts, manage family',
    icon: 'ph:users-three-fill',
    iconColor: '#8b5cf6',
    iconBg: 'rgba(139,92,246,0.1)',
    articleCount: 4,
    searchTerms: 'my children link student email family manage',
  },
  {
    id: 'finding-booking',
    title: 'Finding & Booking',
    description: 'Search tutors, book for your child',
    icon: 'ph:magnifying-glass-fill',
    iconColor: '#059669',
    iconBg: 'rgba(16,185,129,0.1)',
    articleCount: 8,
    searchTerms: 'find and book search tutor compare schedule child',
  },
  {
    id: 'sessions',
    title: 'Sessions & Video',
    description: 'Join calls, no-shows, cancellations',
    icon: 'ph:video-camera-fill',
    iconColor: '#f43f5e',
    iconBg: 'rgba(244,63,94,0.1)',
    articleCount: 6,
    searchTerms: 'sessions video join call no-show online home cancel',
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
    id: 'assignments',
    title: 'Assignments',
    description: 'View submissions, grades, due dates',
    icon: 'ph:notebook-fill',
    iconColor: '#d97706',
    iconBg: 'rgba(245,158,11,0.1)',
    articleCount: 4,
    searchTerms: 'assignments homework grades child due date submit',
  },
]

export const PARENT_HELP_FAQS: ParentHelpFaq[] = [
  {
    id: 'link-child',
    question: 'How do I link my child’s account?',
    searchTerms: 'how do i link my child student account email my children',
    badge: 'popular',
    category: 'children',
    links: [{ label: 'My Children', to: '/parent/children' }],
    answerParagraphs: [
      'Open My Children and enter the email address on your child’s student account. They must already be registered on TutorHire.',
      'Once linked, you can book tutors for them, view their appointments and assignments, and monitor activity from your parent dashboard.',
    ],
  },
  {
    id: 'find-tutor',
    question: 'How do I find the right tutor?',
    searchTerms: 'how do i find the right tutor search filter compare book verified',
    badge: 'popular',
    category: 'finding-booking',
    links: [{ label: 'Find Tutors', to: '/tutors' }],
    answerParagraphs: [
      'Open Find Tutors to browse tutors by subject, session mode (online or home), hourly rate, and rating. Review their bio, qualifications, and student feedback before booking.',
      'Tutors with a verified badge have completed TutorHire’s document review. Use Messages to ask questions before booking for your child.',
    ],
  },
  {
    id: 'book-for-child',
    question: 'How do I book a session for my child?',
    searchTerms: 'how do i book a session for my child tutor schedule parent',
    category: 'finding-booking',
    links: [
      { label: 'Find Tutors', to: '/tutors' },
      { label: 'Appointments', to: '/parent/appointments' },
    ],
    answerParagraphs: [
      'Link your child first, then open Find Tutors and choose a tutor. When booking, select your child and pick a subject, session mode, date, and time, then accept the payment terms.',
      `Go to Appointments and submit GCash or Maya payment within ${BOOKING_PAYMENT_DUE_HOURS} hours. Online sessions require the full fee; home sessions require a ₱${BOOKING_DEPOSIT_AMOUNT} deposit. The tutor confirms after reviewing your payment screenshot.`,
    ],
  },
  {
    id: 'need-account',
    question: 'Does my child need their own account?',
    searchTerms: 'does child need account student register parent book',
    category: 'getting-started',
    links: [{ label: 'Register', to: '/register' }],
    answerParagraphs: [
      'Yes. Your child needs a student account so tutors can assign work and track sessions. You book on their behalf after linking from My Children.',
      'Create a parent account for yourself and have your child register at tutorhire.ph/register, then link them using their student email.',
    ],
  },
  {
    id: 'tutor-cancels',
    question: 'What if the tutor cancels?',
    searchTerms: 'what if tutor cancels last minute no show refund',
    badge: 'urgent',
    category: 'sessions',
    links: [{ label: 'Appointments', to: '/parent/appointments' }],
    answerParagraphs: [
      'If a tutor declines or misses a session, you receive a notification on your dashboard. Open the appointment to see its updated status.',
      'For payment disputes or tutor no-shows on home sessions, submit a report from the appointment so our team can review refund eligibility. You can book another tutor anytime from Find Tutors.',
    ],
  },
  {
    id: 'online-vs-home',
    question: 'Online vs. home sessions?',
    searchTerms: 'online home face to face session mode video in person',
    category: 'sessions',
    answerParagraphs: [
      'Online sessions run through TutorHire’s built-in video call — no travel needed. Full payment is required before the tutor confirms.',
      `Home sessions take place at your child’s address (add it on their student profile). A ₱${BOOKING_DEPOSIT_AMOUNT} deposit is due within ${BOOKING_PAYMENT_DUE_HOURS} hours; the remaining balance is paid in person when the tutor arrives.`,
    ],
  },
  {
    id: 'payment-how',
    question: 'How do payments work?',
    searchTerms: 'how do payments work gcash maya deposit pay tutor parent',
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
    question: 'How do I check my child’s assignments?',
    searchTerms: 'assignments homework grades child parent view submit',
    category: 'assignments',
    links: [{ label: 'Assignments', to: '/parent/assignments' }],
    answerParagraphs: [
      'Open Assignments to see work tutors have assigned to your linked children, including due dates and submission status.',
      'Tap an assignment for full details, instructions, and grades once the tutor has reviewed the submission. Pending items are highlighted on your dashboard.',
    ],
  },
  {
    id: 'report-support',
    question: 'How do I report an issue?',
    searchTerms: 'how do i report contact support help safety',
    category: 'getting-started',
    links: [
      { label: 'Appointments', to: '/parent/appointments' },
      { label: 'Settings', to: '/parent/settings' },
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
      { label: 'Settings', to: '/parent/settings' },
      { label: 'Help Center', to: '/parent/help' },
    ],
    answerParagraphs: [
      'Self-service account deletion is not available. Only TutorHire administrators can permanently remove accounts. Linked student accounts are not deleted.',
      'To request deletion, go to Settings → Request Account Deletion, or Help Center → Submit Ticket and choose Account deletion request. Track requests under Settings → My reports.',
    ],
  },
]

export const PARENT_HELP_POPULAR_SEARCHES = [
  'link child',
  'book a tutor',
  'cancel booking',
  'payment',
] as const

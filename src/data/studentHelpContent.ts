import {
  BOOKING_HOME_DEPOSIT_PERCENT,
  BOOKING_PAYMENT_DUE_HOURS,
} from '@/constants/bookingPayment'
import {
  STUDENT_CANCELLATION_NOTICE_HOURS,
  STUDENT_NO_SHOW_LATE_MINUTES,
  STUDENT_NO_SHOW_POLICY_PARAGRAPHS,
  STUDENT_NO_SHOW_POLICY_SUMMARY,
} from '@/constants/studentNoShowPolicy'
import {
  ACCOUNT_SUSPENSION_POLICY_PATH,
  ACCOUNT_SUSPENSION_POLICY_SUMMARY,
} from '@/constants/accountSuspensionPolicy'
import {
  SUSPENSION_BAN_REFUND_EFFECT_ANCHOR,
  SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS,
  SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
  SUSPENSION_BAN_REFUND_EFFECT_TITLE,
} from '@/constants/suspensionRefundObligations'
import {
  STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY,
  STUDENT_ELIGIBILITY_POLICY_TITLE,
  STUDENT_ELIGIBILITY_TEEN_AGE_SUMMARY,
} from '@/constants/studentEligibilityPolicy'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import {
  REVIEWS_RATINGS_POLICY_PATH,
  REVIEWS_RATINGS_POLICY_SUMMARY,
  REVIEWS_RATINGS_POLICY_TITLE,
} from '@/constants/reviewsRatingsPolicy'
import {
  SESSION_SAFETY_POLICY_PATH,
  SESSION_SAFETY_POLICY_SUMMARY,
  SESSION_SAFETY_POLICY_TITLE,
} from '@/constants/sessionSafetyPolicy'
import { TUTOR_REFUND_POLICY_SUMMARY } from '@/constants/tutorRefundPolicy'
import { TUTOR_REFUND_POLICY_PATH } from '@/constants/platformPolicies'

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
    articleCount: 7,
    searchTerms: 'sessions video join call no-show online home cancel emergency',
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
    articleCount: 8,
    searchTerms: 'payments booking gcash maya deposit refund cancel payment tutor refund',
  },
  {
    id: 'policies',
    title: 'Policies & Safety',
    description: 'Age rules, refunds, suspensions, session safety, reviews',
    icon: 'ph:scales-fill',
    iconColor: '#6366f1',
    iconBg: 'rgba(99,102,241,0.1)',
    articleCount: 9,
    searchTerms: 'policies age eligibility refund suspension ban accurate birthday terms legal',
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
      `Go to Appointments and submit GCash or Maya payment within ${BOOKING_PAYMENT_DUE_HOURS} hours. Online sessions require 100% of the session fee; home sessions only require a ${BOOKING_HOME_DEPOSIT_PERCENT}% deposit of the session fee (hourly rate × duration). The tutor confirms after reviewing your payment screenshot.`,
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
    id: 'student-no-show',
    question: 'What happens if I miss a session?',
    searchTerms: 'student no show miss session late cancel deposit refund policy',
    badge: 'urgent',
    category: 'sessions',
    links: [{ label: 'Student no-show policy', to: '/booking-payment-terms#student-no-show-policy' }],
    answerParagraphs: [
      STUDENT_NO_SHOW_POLICY_SUMMARY[0],
      `Give at least ${STUDENT_CANCELLATION_NOTICE_HOURS} hours notice to cancel or reschedule unless you and your tutor agree otherwise. Arriving more than ${STUDENT_NO_SHOW_LATE_MINUTES} minutes late without notice may be treated as a no-show.`,
      STUDENT_NO_SHOW_POLICY_PARAGRAPHS[4],
      STUDENT_NO_SHOW_POLICY_SUMMARY[2],
    ],
  },
  {
    id: 'student-age-eligibility',
    question: 'What are the age requirements for students?',
    searchTerms: 'age requirements student 6 14 15 17 18 eligibility minor teen adult',
    badge: 'popular',
    category: 'policies',
    links: [{ label: STUDENT_ELIGIBILITY_POLICY_TITLE, to: STUDENT_ELIGIBILITY_PATH }],
    answerParagraphs: [
      STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY,
      STUDENT_ELIGIBILITY_TEEN_AGE_SUMMARY,
      'If you are 18 or older, you may create and use TutorHire independently and are responsible for all activity on your account.',
      'All users must provide an accurate date of birth. False age information can lead to suspension or permanent removal.',
    ],
  },
  {
    id: 'accurate-age',
    question: 'Why does TutorHire need my real date of birth?',
    searchTerms: 'date of birth accurate age misrepresentation fake birthday verify',
    category: 'policies',
    links: [{ label: STUDENT_ELIGIBILITY_POLICY_TITLE, to: STUDENT_ELIGIBILITY_PATH }],
    answerParagraphs: [
      'Your date of birth determines which features you can use and whether a parent link is required before booking.',
      'Providing false or misleading age information violates our Terms and may result in account suspension or termination. TutorHire may request verification if safety or compliance concerns arise.',
    ],
  },
  {
    id: 'suspension-refund-obligations',
    question: 'If I am suspended or banned, do I still owe refunds or payments?',
    searchTerms: 'suspended banned still owe refund payment obligation deposit ban',
    badge: 'urgent',
    category: 'policies',
    links: [
      { label: SUSPENSION_BAN_REFUND_EFFECT_TITLE, to: SUSPENSION_BAN_REFUND_EFFECT_ANCHOR },
      { label: 'Full suspension policy', to: ACCOUNT_SUSPENSION_POLICY_PATH },
    ],
    answerParagraphs: [...SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS],
  },
  {
    id: 'session-safety',
    question: 'What are the safety rules for home visits and video sessions?',
    searchTerms: 'home visit safety video session recording messaging conduct harassment off platform',
    category: 'policies',
    links: [{ label: SESSION_SAFETY_POLICY_TITLE, to: SESSION_SAFETY_POLICY_PATH }],
    answerParagraphs: [...SESSION_SAFETY_POLICY_SUMMARY],
  },
  {
    id: 'reviews-ratings',
    question: 'How do tutor ratings and reviews work?',
    searchTerms: 'rate tutor review rating feedback fake retaliatory completed session',
    category: 'policies',
    links: [{ label: REVIEWS_RATINGS_POLICY_TITLE, to: REVIEWS_RATINGS_POLICY_PATH }],
    answerParagraphs: [...REVIEWS_RATINGS_POLICY_SUMMARY],
  },
  {
    id: 'tutor-cancels',
    question: 'What if my tutor cancels or no-shows?',
    searchTerms: 'what if my tutor cancels last minute no show refund 48 hours',
    badge: 'urgent',
    category: 'sessions',
    links: [
      { label: 'Appointments', to: '/student/appointments' },
      { label: 'Tutor refund policy', to: TUTOR_REFUND_POLICY_PATH },
    ],
    answerParagraphs: [
      'If a tutor declines or misses a session, you receive a notification on your dashboard. Open the appointment to see its updated status and request a refund when applicable.',
      TUTOR_REFUND_POLICY_SUMMARY[0],
      TUTOR_REFUND_POLICY_SUMMARY[1],
      'If the tutor is overdue or you dispute the refund, submit a report from the appointment or open a Support ticket. TutorHire may investigate but does not hold session funds — the tutor must send the refund directly.',
      SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
    ],
  },
  {
    id: 'online-vs-home',
    question: 'Online vs. home sessions?',
    searchTerms: 'online face to face home session mode video in person',
    category: 'sessions',
    answerParagraphs: [
      'Online sessions run through TutorHire’s built-in video call — no travel needed and easy to schedule regularly. Full payment is required before the tutor confirms.',
      `Home sessions take place at your address (add it on My Profile first). A ${BOOKING_HOME_DEPOSIT_PERCENT}% deposit of the session fee is due within ${BOOKING_PAYMENT_DUE_HOURS} hours; pay the remaining balance in person when the tutor arrives. Online sessions require full payment upfront (no partial deposit).`,
      'Many tutors offer both modes. Pick the format that fits each booking when you schedule.',
    ],
  },
  {
    id: 'payment-how',
    question: 'How do payments work?',
    searchTerms: 'how do payments work gcash maya deposit direct tutor refund',
    badge: 'popular',
    category: 'payments',
    links: [
      { label: 'Payment terms', to: '/booking-payment-terms' },
      { label: 'Tutor refund policy', to: TUTOR_REFUND_POLICY_PATH },
    ],
    answerParagraphs: [
      'Payments go directly to the tutor’s GCash or Maya number shown on the appointment — TutorHire does not hold session funds.',
      `Submit your payment screenshot and reference number on Appointments within ${BOOKING_PAYMENT_DUE_HOURS} hours. Unpaid booking requests are automatically cancelled.`,
      'If a tutor cancels or no-shows, request a refund in Appointments. They must refund within 48 hours and upload proof; you confirm receipt in the app. Admin reviews overdue or disputed cases.',
      SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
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
      'If you are aged 6–14, you may create your own student account and browse tutors, but you cannot book or message tutors until a verified parent links to you and you confirm the link in Account Settings.',
      'Your parent must complete TutorHire parent ID verification, send a link request using your registered email and date of birth, and wait for you to confirm under Settings → Linked parents.',
      'Once linked, your parent can book sessions for you and monitor appointments and progress. Ask them to register at TutorHire if they have not already.',
    ],
    links: [{ label: STUDENT_ELIGIBILITY_POLICY_TITLE, to: STUDENT_ELIGIBILITY_PATH }],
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
      'For app bugs, login issues, or account deletion, open Help Center → Submit support ticket. For tutor no-shows, harassment, or misconduct on a booking, open Appointments and use Report on that session — not a support ticket.',
      'For deposit refund problems, use the refund panel on the appointment first (I did not receive it). Report the tutor only for non-compliance or separate misconduct after that step.',
      'Track everything under Settings → Safety → My reports. Our team reviews cases and posts a resolution update when closed.',
    ],
  },
  {
    id: 'suspension-policy',
    question: 'What happens if I get suspended or banned?',
    searchTerms: 'suspension ban no-show restricted account policy offense',
    badge: 'urgent',
    category: 'sessions',
    links: [{ label: 'Full suspension policy', to: ACCOUNT_SUSPENSION_POLICY_PATH }],
    answerParagraphs: [
      ...ACCOUNT_SUSPENSION_POLICY_SUMMARY,
      'If you miss sessions without notice, a report may lead to a temporary booking ban. Escalation is automatic: 3 days, then 7, then 14 for repeat offenses.',
      'A permanent ban blocks booking and core platform use. Contact Support from Help if you believe a restriction was applied in error.',
      SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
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
  'age requirements',
  'tutor refund',
  'cancel booking',
  'parent account',
] as const

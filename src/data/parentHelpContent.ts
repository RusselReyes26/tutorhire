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
  PARENT_VERIFICATION_TERMS_PATH,
  PARENT_VERIFICATION_TERMS_TITLE,
} from '@/constants/parentVerificationTerms'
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
    articleCount: 7,
    searchTerms: 'sessions video join call no-show online home cancel',
  },
  {
    id: 'payments',
    title: 'Payments & Booking',
    description: 'GCash/Maya, deposits, refunds',
    icon: 'ph:wallet-fill',
    iconColor: '#f59e0b',
    iconBg: 'rgba(245,158,11,0.1)',
    articleCount: 6,
    searchTerms: 'payments booking gcash maya deposit refund cancel payment tutor refund',
  },
  {
    id: 'policies',
    title: 'Policies & Safety',
    description: 'Child age rules, refunds, suspensions, session safety',
    icon: 'ph:scales-fill',
    iconColor: '#6366f1',
    iconBg: 'rgba(99,102,241,0.1)',
    articleCount: 8,
    searchTerms: 'policies age eligibility child refund suspension guardian responsibility',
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
    links: [
      { label: 'Parent verification', to: '/parent/verification' },
      { label: 'My Children', to: '/parent/children' },
    ],
    answerParagraphs: [
      'Complete Parent Verification first (upload your government ID and wait for approval). Unverified parents cannot send link requests.',
      'Then open My Children, enter the email and birthdate on your child’s student account, and send a link request. They must already be registered on TutorHire and confirm the request in Settings.',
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
      `Go to Appointments and submit GCash or Maya payment within ${BOOKING_PAYMENT_DUE_HOURS} hours. Online sessions require 100% of the session fee; home sessions only require a ${BOOKING_HOME_DEPOSIT_PERCENT}% deposit of the session fee (hourly rate × duration). The tutor confirms after reviewing your payment screenshot.`,
    ],
  },
  {
    id: 'need-account',
    question: 'Does my child need their own account?',
    searchTerms: 'does child need account student register parent book',
    category: 'getting-started',
    links: [
      { label: 'Register', to: '/register' },
      { label: STUDENT_ELIGIBILITY_POLICY_TITLE, to: STUDENT_ELIGIBILITY_PATH },
    ],
    answerParagraphs: [
      'Yes. Your child needs a student account so tutors can assign work and track sessions. You book on their behalf after linking from My Children.',
      'Students aged 6–14 may create their own account and browse tutors, but cannot book until you complete parent verification, send a link request, and they confirm in Settings.',
      'Students aged 15–17 may book on their own after confirming parental permission; linking your parent account is optional but recommended for oversight.',
      'Create a parent account for yourself and have your child register at tutorhire.ph/register, then link them using their student email.',
    ],
  },
  {
    id: 'child-age-eligibility',
    question: 'What are the age rules for my child?',
    searchTerms: 'child age 6 14 15 17 18 eligibility student minor teen requirements',
    badge: 'popular',
    category: 'policies',
    links: [{ label: STUDENT_ELIGIBILITY_POLICY_TITLE, to: STUDENT_ELIGIBILITY_PATH }],
    answerParagraphs: [
      STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY,
      'For children 6–14, you must complete parent ID verification, submit a link request with their registered email and date of birth, and wait for them to confirm under Settings → Linked parents before they can book or message tutors.',
      STUDENT_ELIGIBILITY_TEEN_AGE_SUMMARY,
      'Adults aged 18+ manage their own accounts without parental involvement.',
    ],
  },
  {
    id: 'parent-responsibilities',
    question: 'What am I responsible for as a parent?',
    searchTerms: 'parent guardian responsibility supervise payments bookings compliance',
    category: 'policies',
    links: [{ label: STUDENT_ELIGIBILITY_POLICY_TITLE, to: STUDENT_ELIGIBILITY_PATH }],
    answerParagraphs: [
      'When parental involvement is required, you are responsible for supervising your child’s use of TutorHire, ensuring they follow platform rules, managing bookings and payments, and monitoring sessions as appropriate.',
      'You accept Terms and Privacy on your child’s behalf where applicable. Notify TutorHire if you see unauthorized account use or need to update the parent-child link.',
      'Your own parent account can also be restricted or banned for policy violations — while restricted, you cannot book new sessions for linked children.',
    ],
  },
  {
    id: 'suspension-refund-obligations',
    question: 'If my account is suspended or banned, do refunds or payments still apply?',
    searchTerms: 'parent suspended banned still owe refund payment obligation child booking',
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
    question: 'What safety rules apply when a tutor visits our home or joins online?',
    searchTerms: 'home visit safety child supervision video recording messaging conduct parent',
    badge: 'popular',
    category: 'policies',
    links: [{ label: SESSION_SAFETY_POLICY_TITLE, to: SESSION_SAFETY_POLICY_PATH }],
    answerParagraphs: [
      'An adult should be present or immediately available for home sessions with minors. Sessions should take place in a suitable shared area in your home.',
      ...SESSION_SAFETY_POLICY_SUMMARY.slice(1),
    ],
  },
  {
    id: 'parent-verification-terms',
    question: 'What are the parent verification requirements?',
    searchTerms: 'parent verification id government guardian link child terms',
    category: 'policies',
    links: [
      { label: PARENT_VERIFICATION_TERMS_TITLE, to: PARENT_VERIFICATION_TERMS_PATH },
      { label: 'Parent verification', to: '/parent/verification' },
    ],
    answerParagraphs: [
      'Upload a valid government ID so TutorHire can confirm you are the parent or legal guardian. Review typically takes 1–2 business days and is currently free.',
      'Until approved, you cannot book on behalf of linked children aged 6–14. Read the Parent Verification Terms before submitting your application.',
    ],
  },
  {
    id: 'reviews-ratings',
    question: 'Can I rate a tutor after my child’s session?',
    searchTerms: 'rate tutor review rating parent child completed session feedback',
    category: 'policies',
    links: [{ label: REVIEWS_RATINGS_POLICY_TITLE, to: REVIEWS_RATINGS_POLICY_PATH }],
    answerParagraphs: [...REVIEWS_RATINGS_POLICY_SUMMARY],
  },
  {
    id: 'child-no-show',
    question: 'What if my child misses a session?',
    searchTerms: 'child student no show miss session late cancel deposit refund policy',
    badge: 'urgent',
    category: 'sessions',
    links: [{ label: 'Student no-show policy', to: '/booking-payment-terms#student-no-show-policy' }],
    answerParagraphs: [
      'The same rules apply when you book on your child\'s behalf: a no-show means the tutor may keep the deposit.',
      `Cancel or reschedule at least ${STUDENT_CANCELLATION_NOTICE_HOURS} hours ahead unless agreed with the tutor. More than ${STUDENT_NO_SHOW_LATE_MINUTES} minutes late without notice may count as a no-show.`,
      STUDENT_NO_SHOW_POLICY_PARAGRAPHS[4],
      STUDENT_NO_SHOW_POLICY_SUMMARY[2],
    ],
  },
  {
    id: 'tutor-refund-parent',
    question: 'What if the tutor cancels or no-shows?',
    searchTerms: 'tutor cancel no show refund deposit 48 hours parent child',
    badge: 'urgent',
    category: 'payments',
    links: [
      { label: 'Appointments', to: '/parent/appointments' },
      { label: 'Tutor refund policy', to: TUTOR_REFUND_POLICY_PATH },
    ],
    answerParagraphs: [
      'Open the appointment from your parent dashboard to see the updated status and request a refund when you paid on your child\'s behalf.',
      TUTOR_REFUND_POLICY_SUMMARY[0],
      TUTOR_REFUND_POLICY_SUMMARY[1],
      'Confirm receipt in Appointments once the tutor sends GCash/Maya proof. If the refund is overdue or disputed, submit a report or Support ticket for admin review.',
      SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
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
      `Home sessions take place at your child’s address (add it on their student profile). A ${BOOKING_HOME_DEPOSIT_PERCENT}% deposit of the session fee is due within ${BOOKING_PAYMENT_DUE_HOURS} hours; the remaining balance is paid in person when the tutor arrives. Online sessions require full payment upfront (no partial deposit).`,
    ],
  },
  {
    id: 'payment-how',
    question: 'How do payments work?',
    searchTerms: 'how do payments work gcash maya deposit pay tutor parent',
    badge: 'popular',
    category: 'payments',
    links: [
      { label: 'Payment terms', to: '/booking-payment-terms' },
      { label: 'Tutor refund policy', to: TUTOR_REFUND_POLICY_PATH },
    ],
    answerParagraphs: [
      'Payments go directly to the tutor’s GCash or Maya number shown on the appointment — TutorHire does not hold session funds.',
      `Submit your payment screenshot and reference number on Appointments within ${BOOKING_PAYMENT_DUE_HOURS} hours. Unpaid booking requests are automatically cancelled.`,
      'If a tutor cancels or no-shows, request a refund in Appointments. They must refund within 48 hours with proof; you confirm receipt. Admin steps in for overdue or disputed refunds.',
      SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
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
      'For app bugs, login issues, or account deletion, open Help Center → Submit support ticket. For tutor no-shows, harassment, or misconduct on your child’s booking, open Appointments and use Report on that session.',
      'For deposit refund problems, use the refund panel on the appointment first (I did not receive it). Report the tutor only for non-compliance or separate misconduct after that step.',
      'Track everything under Settings → Safety → My reports. Our team reviews cases and posts a resolution update when closed.',
    ],
  },
  {
    id: 'parent-suspension',
    question: 'Can a parent account be suspended?',
    searchTerms: 'parent suspended ban restricted booking children policy',
    badge: 'urgent',
    category: 'children',
    links: [{ label: 'Full suspension policy', to: ACCOUNT_SUSPENSION_POLICY_PATH }],
    answerParagraphs: [
      'Yes. Parent accounts can receive temporary restrictions or permanent bans for policy violations, fraud, or abuse — the same review process as other users.',
      'While restricted, you cannot book new sessions for linked children. Your children’s own student accounts are not automatically suspended unless they are separately disciplined.',
      ...ACCOUNT_SUSPENSION_POLICY_SUMMARY,
      SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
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
  'age requirements',
  'tutor refund',
  'book a tutor',
  'cancel booking',
] as const

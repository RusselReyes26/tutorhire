import { BOOKING_HOME_DEPOSIT_PERCENT } from '@/constants/bookingDeposit'
import { VERIFICATION_FEE } from '@/constants/verification'
import { TUTOR_AGE_REQUIREMENT_SHORT } from '@/constants/tutorEligibility'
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
  STUDENT_CANCELLATION_NOTICE_HOURS,
  STUDENT_NO_SHOW_LATE_MINUTES,
  STUDENT_NO_SHOW_POLICY_PARAGRAPHS,
} from '@/constants/studentNoShowPolicy'
import {
  STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY,
  STUDENT_ELIGIBILITY_POLICY_TITLE,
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
import { TUTOR_REFUND_POLICY_PARAGRAPHS, TUTOR_REFUND_POLICY_SUMMARY } from '@/constants/tutorRefundPolicy'
import { TUTOR_REFUND_POLICY_PATH } from '@/constants/platformPolicies'

export type HelpFaqBadge = 'popular' | 'new' | 'sensitive'

export interface TutorHelpCategory {
  id: string
  title: string
  description: string
  icon: string
  iconColor: string
  iconBg: string
  articleCount: number
  searchTerms: string
}

export interface TutorHelpFaq {
  id: string
  question: string
  searchTerms: string
  badge?: HelpFaqBadge
  category: string
  answerParagraphs: string[]
  links?: { label: string; to: string }[]
}

export const TUTOR_HELP_CATEGORIES: TutorHelpCategory[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    description: 'Create account, set up profile, first session',
    icon: 'ph:rocket-launch-fill',
    iconColor: '#06b6d4',
    iconBg: 'rgba(6,182,212,0.1)',
    articleCount: 5,
    searchTerms: 'getting started profile setup first session account',
  },
  {
    id: 'verification',
    title: 'Verification',
    description: 'Upload docs, review process, badge',
    icon: 'ph:seal-check-fill',
    iconColor: '#059669',
    iconBg: 'rgba(16,185,129,0.1)',
    articleCount: 4,
    searchTerms: 'verification verify badge documents admin',
  },
  {
    id: 'sessions',
    title: 'Sessions',
    description: 'Scheduling, joining, video calls, no-shows',
    icon: 'ph:video-camera-fill',
    iconColor: '#8b5cf6',
    iconBg: 'rgba(139,92,246,0.1)',
    articleCount: 7,
    searchTerms: 'sessions appointments schedule cancel no-show video',
  },
  {
    id: 'assignments',
    title: 'Assignments',
    description: 'Creating, grading, submissions',
    icon: 'ph:notebook-fill',
    iconColor: '#f43f5e',
    iconBg: 'rgba(244,63,94,0.1)',
    articleCount: 4,
    searchTerms: 'assignments grade submit homework',
  },
  {
    id: 'payments',
    title: 'Payments & Earnings',
    description: 'Session rates, earnings overview, payouts',
    icon: 'ph:wallet-fill',
    iconColor: '#f59e0b',
    iconBg: 'rgba(245,158,11,0.1)',
    articleCount: 7,
    searchTerms: 'payments earnings withdraw pricing fees payout refund compliance',
  },
  {
    id: 'policies',
    title: 'Policies & Compliance',
    description: 'Refunds, no-shows, student ages, suspensions, conduct',
    icon: 'ph:scales-fill',
    iconColor: '#6366f1',
    iconBg: 'rgba(99,102,241,0.1)',
    articleCount: 8,
    searchTerms: 'policies refund no-show suspension student age compliance legal',
  },
  {
    id: 'account',
    title: 'Account & Privacy',
    description: 'Edit profile, password, account requests',
    icon: 'ph:user-circle-gear-fill',
    iconColor: '#06b6d4',
    iconBg: 'rgba(6,182,212,0.1)',
    articleCount: 4,
    searchTerms: 'account privacy delete settings password',
  },
]

export const TUTOR_HELP_FAQS: TutorHelpFaq[] = [
  {
    id: 'tutor-age',
    question: 'Do I need to be 18 to register as a tutor?',
    searchTerms: 'tutor age 18 birthdate date of birth eligibility register underage',
    badge: 'popular',
    category: 'verification',
    links: [{ label: 'Get Verified', to: '/tutor/verification' }],
    answerParagraphs: [
      TUTOR_AGE_REQUIREMENT_SHORT,
      'New tutor accounts must enter a date of birth at registration. Once saved, birth date cannot be changed.',
      'Existing tutor accounts that were created before this requirement are not forced to add a birth date.',
    ],
  },
  {
    id: 'verified-tutor',
    question: 'How do I become a verified tutor?',
    searchTerms: 'how do i become a verified tutor verification process requirements documents',
    badge: 'popular',
    category: 'verification',
    links: [{ label: 'Get Verified', to: '/tutor/verification' }],
    answerParagraphs: [
      'Open Get Verified in the sidebar and submit your legal details, government ID (front and back), diploma or transcript, and payment screenshot for the one-time verification fee.',
      `Our admin team typically reviews applications within 24–48 hours. Once approved, you receive a verification badge and students can book sessions with you directly. The verification fee is ₱${VERIFICATION_FEE}.`,
    ],
  },
  {
    id: 'pricing',
    question: 'How much does TutorHire charge tutors?',
    searchTerms: 'how much does tutorhire charge tutors fees pricing cost',
    badge: 'popular',
    category: 'payments',
    answerParagraphs: [
      `Tutors pay a one-time verification fee of ₱${VERIFICATION_FEE} when applying to go live on the platform.`,
      'You set your own hourly rate on your tutor profile. Session earnings are tracked in Earnings based on completed appointments with your students.',
    ],
  },
  {
    id: 'home-deposit',
    question: 'How much do students pay before a session?',
    searchTerms: 'deposit home online payment percent session fee balance gcash maya',
    badge: 'popular',
    category: 'payments',
    links: [{ label: 'Booking & Payment Terms', to: '/booking-payment-terms' }],
    answerParagraphs: [
      'Online sessions: students pay 100% of the session fee (your hourly rate × duration) via GCash or Maya before you confirm.',
      `Home sessions only: students pay a ${BOOKING_HOME_DEPOSIT_PERCENT}% deposit of the session fee within 24 hours; they pay the remaining balance in person when you arrive.`,
      'Refunds follow the amount paid for that booking. Older bookings that used a different deposit amount keep their recorded deposit.',
    ],
  },
  {
    id: 'withdraw',
    question: 'How do I track or withdraw my earnings?',
    searchTerms: 'how do i withdraw earnings payout gcash bank transfer',
    badge: 'new',
    category: 'payments',
    links: [{ label: 'Earnings', to: '/tutor/earnings' }],
    answerParagraphs: [
      'Open Earnings in the Workspace section to review completed session revenue and payment history.',
      'Automated payout methods are rolling out soon. For payout questions today, contact tutorhiresupport@gmail.com and include your registered email.',
    ],
  },
  {
    id: 'deposit-refund',
    question: 'What is the tutor refund policy?',
    searchTerms: 'refund deposit no-show cancellation proof gcash maya policy compliance',
    badge: 'sensitive',
    category: 'payments',
    links: [{ label: 'Tutor Refund Policy', to: TUTOR_REFUND_POLICY_PATH }],
    answerParagraphs: [
      TUTOR_REFUND_POLICY_SUMMARY[0],
      TUTOR_REFUND_POLICY_SUMMARY[1],
      'The student confirms receipt in Appointments. If you miss the 48-hour window, fail to upload proof, or the refund is disputed, TutorHire may investigate and request documents from both parties.',
      TUTOR_REFUND_POLICY_SUMMARY[2],
      TUTOR_REFUND_POLICY_SUMMARY[3],
      TUTOR_REFUND_POLICY_PARAGRAPHS[6],
    ],
  },
  {
    id: 'student-ages',
    question: 'Do I need to know student age rules?',
    searchTerms: 'student age minor parent link 6 14 15 17 eligibility child',
    category: 'policies',
    links: [{ label: STUDENT_ELIGIBILITY_POLICY_TITLE, to: STUDENT_ELIGIBILITY_PATH }],
    answerParagraphs: [
      STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY,
      'Students aged 15–17 may book independently after confirming parental permission; a linked parent is optional.',
      'Younger students may browse tutors before a parent link is complete, but cannot book or message until linking is verified and confirmed.',
      'Report concerns about underage or misrepresented accounts through Appointments or Support.',
    ],
  },
  {
    id: 'suspension-refund-obligations',
    question: 'If I am suspended or banned, do I still owe refunds or payments?',
    searchTerms: 'tutor suspended banned still owe refund payment obligation deposit ban',
    badge: 'sensitive',
    category: 'policies',
    links: [
      { label: SUSPENSION_BAN_REFUND_EFFECT_TITLE, to: SUSPENSION_BAN_REFUND_EFFECT_ANCHOR },
      { label: 'Full suspension policy', to: ACCOUNT_SUSPENSION_POLICY_PATH },
    ],
    answerParagraphs: [...SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS],
  },
  {
    id: 'session-safety',
    question: 'What conduct rules apply during home visits and video sessions?',
    searchTerms: 'home visit safety video recording messaging off platform harassment professional conduct',
    category: 'policies',
    links: [{ label: SESSION_SAFETY_POLICY_TITLE, to: SESSION_SAFETY_POLICY_PATH }],
    answerParagraphs: [...SESSION_SAFETY_POLICY_SUMMARY],
  },
  {
    id: 'reviews-ratings',
    question: 'How are student and parent ratings handled?',
    searchTerms: 'tutor rating review feedback fake retaliatory remove dispute',
    category: 'policies',
    links: [{ label: REVIEWS_RATINGS_POLICY_TITLE, to: REVIEWS_RATINGS_POLICY_PATH }],
    answerParagraphs: [
      'Students and parents may leave one honest review per completed session. Ratings reflect their experience, not a guarantee from TutorHire.',
      ...REVIEWS_RATINGS_POLICY_SUMMARY.slice(1),
    ],
  },
  {
    id: 'student-no-show',
    question: 'What if my student no-shows?',
    searchTerms: 'student no show miss session late deposit keep cancel policy',
    category: 'sessions',
    links: [{ label: 'Student no-show policy', to: '/booking-payment-terms#student-no-show-policy' }],
    answerParagraphs: [
      'If a student paid a deposit or advance and does not attend without notice, you may keep the payment as compensation for your reserved time.',
      `Students should give ${STUDENT_CANCELLATION_NOTICE_HOURS} hours notice to cancel or reschedule. Arriving more than ${STUDENT_NO_SHOW_LATE_MINUTES} minutes late without notice may be treated as a no-show at your discretion.`,
      STUDENT_NO_SHOW_POLICY_PARAGRAPHS[4],
      'Report repeated no-shows from Appointments if you need TutorHire to review the case. Repeated absences can lead to student warnings or suspension.',
    ],
  },
  {
    id: 'cancel-session',
    question: 'Can I cancel a session?',
    searchTerms: 'can i cancel a session no-show decline appointment',
    category: 'sessions',
    links: [{ label: 'Appointments', to: '/tutor/appointments' }],
    answerParagraphs: [
      'Yes. Go to Appointments, open the booking, and update or decline it as early as possible so students are not left waiting.',
      'If you cancel or cannot attend, you must issue a full refund within 48 hours and upload proof — see the Tutor Refund Policy for details.',
      'If a student repeatedly misses sessions without notice, document it in Messages and report from Appointments so our team can review.',
    ],
  },
  {
    id: 'assignments',
    question: 'How do assignments work?',
    searchTerms: 'how do assignments work create grade students',
    category: 'assignments',
    links: [{ label: 'Assignments', to: '/tutor/assignments' }],
    answerParagraphs: [
      'From Assignments you can create work for your students, set due dates, and review submissions.',
      'When a student submits, open the assignment to grade it and leave feedback they can view in their dashboard.',
    ],
  },
  {
    id: 'subjects',
    question: 'What subjects can I teach?',
    searchTerms: 'what subjects can i teach list tutoring',
    category: 'getting-started',
    links: [{ label: 'My Profile', to: '/tutor/profile' }],
    answerParagraphs: [
      'TutorHire covers elementary through senior high subjects — from Reading & Literacy, MAPEH, and Values Education to ICT, Practical Research, and Statistics.',
      'Pick up to 6 subjects you teach on your profile (including up to 3 custom subjects) so you appear when students search for those topics.',
    ],
  },
  {
    id: 'location',
    question: 'Is TutorHire available in my area?',
    searchTerms: 'is tutorhire available rosario batangas location area',
    category: 'getting-started',
    answerParagraphs: [
      'TutorHire is built for Rosario, Batangas and nearby communities. You can offer online, home, or hybrid sessions depending on your profile settings.',
      'Students and parents discover tutors through Find Tutors and book based on your listed subjects, rate, and availability.',
    ],
  },
  {
    id: 'support',
    question: 'How do I contact support?',
    searchTerms: 'how do i contact support report issue help',
    category: 'account',
    answerParagraphs: [
      'For app bugs, verification problems, or account deletion, use Help Center → Submit support ticket or email tutorhiresupport@gmail.com.',
      'To report a student no-show or misconduct, open Appointments and use Report on the booking — not a support ticket. For refund proof, use the refund panel on the appointment.',
      'Track tickets and reports under Settings → Safety → My reports. Include your full name, role, and screenshots when possible.',
    ],
  },
  {
    id: 'suspension-policy',
    question: 'What happens if my tutor account is suspended?',
    searchTerms: 'suspension ban no-show hidden find tutors unverified offense',
    badge: 'sensitive',
    category: 'sessions',
    links: [{ label: 'Full suspension policy', to: ACCOUNT_SUSPENSION_POLICY_PATH }],
    answerParagraphs: [
      'If you miss sessions or violate platform rules, your profile may be hidden from Find Tutors for a temporary period. Repeat offenses escalate: 3, 7, then 14 days. On a third offense you are also unverified.',
      ...ACCOUNT_SUSPENSION_POLICY_SUMMARY.slice(2),
      SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
    ],
  },
  {
    id: 'delete-account',
    question: 'Can I delete my account?',
    searchTerms: 'can i delete my account permanently remove data',
    badge: 'sensitive',
    category: 'account',
    links: [
      { label: 'Settings', to: '/tutor/settings' },
      { label: 'Help Center', to: '/tutor/help' },
    ],
    answerParagraphs: [
      'Self-service account deletion is not available. Only TutorHire administrators can permanently remove accounts.',
      'To request deletion, go to Settings → Request Account Deletion, or Help Center → Submit support ticket and choose Account deletion request. Track requests under Settings → My reports. Include your full name and registered email.',
    ],
  },
]

export const TUTOR_HELP_POPULAR_SEARCHES = ['verify', 'refund policy', 'student no-show', 'cancel session'] as const

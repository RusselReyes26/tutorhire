import { VERIFICATION_FEE } from '@/constants/verification'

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
    articleCount: 6,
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
    articleCount: 4,
    searchTerms: 'payments earnings withdraw pricing fees payout',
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
    id: 'withdraw',
    question: 'How do I track or withdraw my earnings?',
    searchTerms: 'how do i withdraw earnings payout gcash bank transfer',
    badge: 'new',
    category: 'payments',
    links: [{ label: 'Earnings', to: '/tutor/earnings' }],
    answerParagraphs: [
      'Open Earnings in the Workspace section to review completed session revenue and payment history.',
      'Automated payout methods are rolling out soon. For payout questions today, contact support@tutorhire.ph and include your registered email.',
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
      'If a student repeatedly misses sessions without notice, document it in Messages and contact support so our team can review the case.',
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
      'TutorHire supports standard K–12 subjects such as Mathematics, English, Science, Filipino, and Social Studies.',
      'Select every subject you teach on your profile so you appear when students search for those topics.',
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
      'Use Messages for platform conversations, email support@tutorhire.ph for account issues, or submit a ticket from Contact Support on this page.',
      'We aim to respond within one business day. Include your full name, role, and screenshots when reporting a problem.',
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
      'To request deletion, go to Settings → Request Account Deletion, or Help Center → Submit Ticket and choose Account deletion request. Track requests under Settings → My reports. Include your full name and registered email.',
    ],
  },
]

export const TUTOR_HELP_POPULAR_SEARCHES = ['verify', 'withdraw', 'cancel session', 'pricing'] as const

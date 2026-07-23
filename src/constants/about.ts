import { PLATFORM_NAME, PLATFORM_TAGLINE } from '@/constants/platform'

export const ABOUT_PATH = '/about'
export const ABOUT_TITLE = 'About'

export const ABOUT_INTRO = [
  `${PLATFORM_NAME} is a tutoring marketplace built for Rosario, Batangas. We help students and parents find verified local tutors, book online or home sessions, and keep learning organized in one place.`,
  PLATFORM_TAGLINE,
] as const

export const ABOUT_WHAT_IT_IS = [
  `${PLATFORM_NAME} connects three sides of local tutoring: students who need help, parents who manage bookings and payments, and tutors who offer verified subject expertise.`,
  'Sessions can be online (video) or at home within Rosario barangays. Bookings use a GCash/Maya payment flow, with deposits for home visits and clear rules for cancellations, no-shows, and refunds.',
] as const

export const ABOUT_WHO_IT_IS_FOR = [
  {
    title: 'Students',
    icon: 'ph:student-fill',
    color: '#0891b2',
    tint: 'rgba(8, 145, 178, 0.12)',
    body: 'Discover tutors, book sessions, join video classes, submit assignments, track progress, and message your tutor.',
  },
  {
    title: 'Parents',
    icon: 'ph:users-three-fill',
    color: '#0d9488',
    tint: 'rgba(13, 148, 136, 0.12)',
    body: 'Link children, book and pay on their behalf, follow appointments and progress, and complete parent verification when required.',
  },
  {
    title: 'Tutors',
    icon: 'ph:chalkboard-teacher-fill',
    color: '#2563eb',
    tint: 'rgba(37, 99, 235, 0.1)',
    body: 'Publish a profile with subjects and rates, get credentials reviewed, accept bookings, run sessions, assign work, and track earnings.',
  },
] as const

export const ABOUT_PLATFORM_FEATURES = [
  {
    icon: 'ph:magnifying-glass',
    label: 'Tutor discovery by subject, rate, and Rosario barangay',
  },
  {
    icon: 'ph:wallet',
    label: 'GCash / Maya booking with home-session deposits',
  },
  {
    icon: 'ph:video-camera',
    label: 'Online video sessions and home visit workflows',
  },
  {
    icon: 'ph:chat-circle-dots',
    label: 'Messaging, assignments, ratings, and progress',
  },
  {
    icon: 'ph:shield-check',
    label: 'Identity and credential verification',
  },
  {
    icon: 'ph:scales',
    label: 'Admin oversight for safety and policies',
  },
] as const

export const ABOUT_TEAM = [
  { name: 'Rymar Jardin', role: 'Developer', initials: 'RJ' },
  { name: 'Arsel Inandan', role: 'Developer', initials: 'AI' },
  { name: 'Gabriel Lontoc', role: 'Developer', initials: 'GL' },
] as const

export const ABOUT_PROJECT_NOTE =
  `${PLATFORM_NAME} is built for Rosario, Batangas. It is designed as a practical platform for local students, families, and tutors—not a generic nationwide marketplace.`

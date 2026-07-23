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
    body: 'Discover tutors, book sessions, join video classes, submit assignments, track progress, and message your tutor.',
  },
  {
    title: 'Parents',
    body: 'Link children, book and pay on their behalf, follow appointments and progress, and complete parent verification when required.',
  },
  {
    title: 'Tutors',
    body: 'Publish a profile with subjects and rates, get credentials reviewed, accept bookings, run sessions, assign work, and track earnings.',
  },
] as const

export const ABOUT_PLATFORM_FEATURES = [
  'Tutor discovery by subject, rate, and Rosario barangay service area',
  'Appointment booking with GCash/Maya payment and home-session deposits',
  'Online video sessions and home visit workflows',
  'Messaging, assignments, ratings, and progress tracking',
  'Identity and credential verification for tutors and parents',
  'Admin oversight for safety, reports, and platform policies',
] as const

export const ABOUT_TEAM = [
  { name: 'Rymar Jardin', role: 'Developer' },
  { name: 'Arsel Inandan', role: 'Developer' },
  { name: 'Gabriel Lontoc', role: 'Developer' },
] as const

export const ABOUT_PROJECT_NOTE =
  `${PLATFORM_NAME} is a BSIT capstone project from Rosario, Batangas. It is designed as a practical platform for local students, families, and tutors—not a generic nationwide marketplace.`

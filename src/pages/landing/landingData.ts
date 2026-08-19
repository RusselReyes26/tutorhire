/** Honest landing highlights — no inflated user counts or fake live metrics. */
export const IMPACT_STATS = [
  {
    headline: 'Rosario',
    detail: 'Batangas',
    label: 'Local service area',
    icon: 'fa-location-dot',
    backText: 'Tutoring built for students and families across Rosario barangays.',
  },
  {
    headline: 'Verified',
    detail: 'profiles',
    label: 'Admin-reviewed tutor credentials',
    icon: 'fa-shield-halved',
    backText: 'Tutor credentials are uploaded, reviewed, and approved before they go live.',
  },
  {
    headline: 'GCash',
    detail: 'payments',
    label: 'Deposits, verification fees & refunds',
    icon: 'fa-wallet',
    backText: 'Bookings and verification use a clear GCash payment and proof flow.',
  },
  {
    headline: 'Home',
    detail: '& online',
    label: 'In-person or video sessions',
    icon: 'fa-house-laptop',
    backText: 'Students can book home visits or join tutors online from one platform.',
  },
  {
    headline: '3 roles',
    detail: 'one platform',
    label: 'Student, parent & tutor',
    icon: 'fa-users',
    backText: 'Students, parents, and tutors each have their own dashboard and tools.',
  },
] as const

export const TIMELINE_STEPS = [
  { id: 'register', title: 'Register Account', icon: 'fa-user-plus', desc: 'Create your free profile in seconds.' },
  { id: 'find', title: 'Find Perfect Tutor', icon: 'fa-magnifying-glass', desc: 'Filter by subject, rate, and barangay.' },
  { id: 'book', title: 'Book Session', icon: 'fa-calendar-check', desc: 'Pick times that fit your schedule.' },
  { id: 'learn', title: 'Attend Session', icon: 'fa-video', desc: 'Meet online or at an agreed home location.' },
  { id: 'track', title: 'Track Progress', icon: 'fa-chart-line', desc: 'Session history and learning milestones.' },
  { id: 'achieve', title: 'Stay on Track', icon: 'fa-trophy', desc: 'Assignments, ratings, and parent oversight.' },
] as const

export const FEATURES = [
  { title: 'Tutor Discovery', desc: 'Search verified tutors by subject, rate, and place.', icon: 'fa-magnifying-glass' },
  { title: 'Video Sessions', desc: 'Built-in video calls for remote tutoring appointments.', icon: 'fa-video' },
  { title: 'Messaging', desc: 'Chat with tutors and coordinate between sessions.', icon: 'fa-comments' },
  { title: 'Appointment Booking', desc: 'Request sessions, pay deposits, and manage cancellations.', icon: 'fa-calendar-days' },
  { title: 'Progress Dashboards', desc: 'Students and parents view sessions and activity.', icon: 'fa-chart-pie' },
  { title: 'Home Tutoring', desc: 'Book in-person sessions with address shared after confirmation.', icon: 'fa-house' },
] as const

export const PLATFORM_HIGHLIGHTS = [
  {
    title: 'Local tutors',
    desc: 'Profiles scoped to Rosario, Batangas with barangay-based service areas.',
    icon: 'fa-map-location-dot',
  },
  {
    title: 'Safe booking',
    desc: 'GCash deposit flow, session policies, and admin-reviewed verification.',
    icon: 'fa-shield-halved',
  },
  {
    title: 'Family accounts',
    desc: 'Parents link children, manage billing, and view progress in one place.',
    icon: 'fa-people-roof',
  },
  {
    title: 'Platform policies',
    desc: 'Published terms for booking, no-shows, refunds, and session safety.',
    icon: 'fa-scale-balanced',
  },
] as const

export const TESTIMONIALS = [
  { name: 'Ryan Dimaano', role: 'Grade 11 Student', rating: 5, text: 'My math grades went from 72 to 94 in one semester. TutorHire changed everything.', avatar: 'RD' },
  { name: 'Angelo Villanueva', role: 'Parent', rating: 5, text: 'Finding verified tutors for my two kids has never been easier. The platform feels premium.', avatar: 'AV' },
  { name: 'Daniel Mercado', role: 'Chemistry Tutor', rating: 5, text: 'The scheduling and video tools let me focus on teaching, not admin work.', avatar: 'DM' },
  { name: 'Kenneth Gonzales', role: 'College Student', rating: 5, text: 'Progress tracking keeps me motivated. I can literally see my improvement week by week.', avatar: 'KG' },
  { name: 'Patrick Evangelista', role: 'Grade 9 Student', rating: 5, text: 'Booking sessions takes seconds. My tutor is amazing and always prepared.', avatar: 'PE' },
] as const

export const VALUE_HIGHLIGHTS = [
  { title: 'Tutor verification', desc: 'Credential upload, GCash verification fee, and admin approval.', icon: 'fa-id-card' },
  { title: 'Assignments', desc: 'Tutors assign work; students submit files through the platform.', icon: 'fa-file-lines' },
  { title: 'Reviews & ratings', desc: 'Post-session feedback with a published reviews policy.', icon: 'fa-star' },
  { title: 'Admin oversight', desc: 'Reports, suspensions, announcements, revenue, and audit logs.', icon: 'fa-user-shield' },
] as const

export const FLOATING_ICONS = [
  'fa-book', 'fa-graduation-cap', 'fa-lightbulb', 'fa-pencil', 'fa-calculator',
  'fa-flask', 'fa-globe', 'fa-language', 'fa-microscope', 'fa-atom',
] as const

/** Illustrative dashboard previews — sample data only, not live metrics. */
export type DashboardPreviewRole = 'student' | 'parent' | 'tutor'

export const DASHBOARD_PREVIEW_ROLES = [
  { id: 'student' as const, label: 'Student', icon: 'ph:graduation-cap' },
  { id: 'parent' as const, label: 'Parent', icon: 'ph:users-three' },
  { id: 'tutor' as const, label: 'Tutor', icon: 'ph:chalkboard-teacher' },
]

const PREVIEW_META = {
  greeting: 'Good afternoon',
  dateLabel: 'Saturday, Jul 11, 2026',
} as const

export const DASHBOARD_PREVIEW_BY_ROLE = {
  student: {
    ...PREVIEW_META,
    title: 'Welcome back,',
    titleAccent: 'Ana',
    subtitle: 'You have 2 upcoming sessions this week. Keep up the great work!',
    stats: [
      { value: '2', label: 'Upcoming Sessions', icon: 'ph:calendar-check-fill', color: '#06b6d4', bg: 'rgba(6,182,212,0.12)' },
      { value: '1', label: 'Pending Assignments', icon: 'ph:notebook-fill', color: '#f43f5e', bg: 'rgba(244,63,94,0.12)' },
      { value: '3', label: 'Unread Messages', icon: 'ph:chat-circle-dots-fill', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
      { value: '4.8', label: 'Avg. Session Rating', icon: 'ph:star-fill', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
    ],
    upcomingSessions: [
      {
        subject: 'Mathematics',
        withLabel: 'Mr. Dela Cruz',
        when: 'Today, 2:00 PM',
        duration: '1 hr',
        mode: 'online' as const,
        initials: 'DC',
        avatarColor: '#06b6d4',
        avatarBg: 'rgba(6,182,212,0.15)',
        action: 'Join',
      },
      {
        subject: 'English',
        withLabel: 'Ms. Santos',
        when: 'Wed, 4:30 PM',
        duration: '45 min',
        mode: 'face' as const,
        initials: 'MS',
        avatarColor: '#8b5cf6',
        avatarBg: 'rgba(139,92,246,0.15)',
        action: 'Details',
      },
    ],
    calendar: {
      monthLabel: 'July 2026',
      today: 11,
      eventDays: [9, 11, 14, 18] as readonly number[],
      startOffset: 2,
      daysInMonth: 31,
    },
    pendingAssignments: [
      {
        title: 'Essay: Philippine History',
        meta: 'Ms. Santos · English',
        dueLabel: 'Due tomorrow',
        dueColor: '#f59e0b',
        dueBg: 'rgba(245,158,11,0.12)',
        progress: 15,
      },
    ],
    learningProgress: [
      { name: 'Mathematics', pct: 72, color: '#06b6d4', gradient: 'linear-gradient(90deg, #06b6d4, #22d3ee)', label: 'Assignment completion' },
      { name: 'English', pct: 58, color: '#8b5cf6', gradient: 'linear-gradient(90deg, #8b5cf6, #a78bfa)', label: 'Assignment completion' },
    ],
    recentActivity: [
      {
        icon: 'ph:video-camera-fill',
        color: '#8b5cf6',
        bg: 'rgba(139,92,246,0.12)',
        text: 'Completed Science session with Mr. Reyes',
        time: '2 days ago',
      },
    ],
  },
  parent: {
    ...PREVIEW_META,
    title: 'Family dashboard',
    titleAccent: null,
    subtitle: 'Monitoring 2 linked children.',
    stats: [
      { value: '2', label: 'Linked Children', icon: 'ph:users-three-fill', color: '#06b6d4', bg: 'rgba(6,182,212,0.12)' },
      { value: '3', label: 'Upcoming Sessions', icon: 'ph:calendar-check-fill', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
      { value: '1', label: 'Pending Work', icon: 'ph:notebook-fill', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
      { value: '2', label: 'Unread Messages', icon: 'ph:chat-circle-dots-fill', color: '#f43f5e', bg: 'rgba(244,63,94,0.12)' },
    ],
    children: [
      {
        name: 'Ana Reyes',
        email: 'ana.reyes@email.com',
        upcoming: 2,
        pending: 1,
        initials: 'AR',
        avatarColor: '#06b6d4',
        avatarBg: 'rgba(6,182,212,0.15)',
      },
      {
        name: 'Miguel Reyes',
        email: 'miguel.reyes@email.com',
        upcoming: 1,
        pending: 0,
        initials: 'MR',
        avatarColor: '#8b5cf6',
        avatarBg: 'rgba(139,92,246,0.15)',
      },
    ],
    upcomingSessions: [
      {
        subject: 'Mathematics',
        withLabel: 'Ana Reyes',
        when: 'Today, 2:00 PM',
        duration: '1 hr',
        mode: 'online' as const,
        initials: 'AR',
        avatarColor: '#06b6d4',
        avatarBg: 'rgba(6,182,212,0.15)',
        action: 'View',
      },
    ],
  },
  tutor: {
    ...PREVIEW_META,
    title: 'Tutor workspace,',
    titleAccent: 'Mr. Dela Cruz',
    subtitle: '3 upcoming sessions this week.',
    verified: true,
    stats: [
      { value: '3', label: 'Upcoming Sessions', icon: 'ph:calendar-check-fill', color: '#06b6d4', bg: 'rgba(6,182,212,0.12)' },
      { value: '2', label: 'Pending Requests', icon: 'ph:bell-ringing-fill', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
      { value: '1', label: 'To Grade', icon: 'ph:notebook-fill', color: '#f43f5e', bg: 'rgba(244,63,94,0.12)' },
      { value: '4', label: 'Unread Messages', icon: 'ph:chat-circle-dots-fill', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
    ],
    upcomingSessions: [
      {
        subject: 'Mathematics',
        withLabel: 'Ana Reyes',
        when: 'Today, 2:00 PM',
        duration: '1 hr',
        mode: 'online' as const,
        initials: 'AR',
        avatarColor: '#06b6d4',
        avatarBg: 'rgba(6,182,212,0.15)',
        action: 'Join',
      },
      {
        subject: 'Science',
        withLabel: 'Kenji Tanaka',
        when: 'Fri, 10:00 AM',
        duration: '1 hr',
        mode: 'face' as const,
        initials: 'KT',
        avatarColor: '#10b981',
        avatarBg: 'rgba(16,185,129,0.15)',
        action: 'Details',
      },
    ],
    bookingRequests: [
      {
        subject: 'English',
        withLabel: 'Miguel Reyes',
        when: 'Sat, 3:00 PM',
        action: 'Review',
      },
      {
        subject: 'Filipino',
        withLabel: 'Sofia Mendoza',
        when: 'Mon, 5:30 PM',
        action: 'Review',
      },
    ],
  },
} as const

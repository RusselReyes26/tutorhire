export const IMPACT_STATS = [
  { value: 500, suffix: '+', label: 'Verified Tutors', icon: 'fa-chalkboard-user' },
  { value: 5000, suffix: '+', label: 'Students Learning', icon: 'fa-user-graduate' },
  { value: 25000, suffix: '+', label: 'Completed Lessons', icon: 'fa-book-open' },
  { value: 98, suffix: '%', label: 'Satisfaction Rate', icon: 'fa-star' },
  { value: 24, suffix: '/7', label: 'Platform Availability', icon: 'fa-clock' },
] as const

export const TIMELINE_STEPS = [
  { id: 'register', title: 'Register Account', icon: 'fa-user-plus', desc: 'Create your free profile in seconds.' },
  { id: 'find', title: 'Find Perfect Tutor', icon: 'fa-magnifying-glass', desc: 'Smart matching by subject & style.' },
  { id: 'book', title: 'Book Session', icon: 'fa-calendar-check', desc: 'Pick times that fit your schedule.' },
  { id: 'learn', title: 'Learn Online', icon: 'fa-video', desc: 'HD video classes with real-time tools.' },
  { id: 'track', title: 'Track Progress', icon: 'fa-chart-line', desc: 'Analytics that show your growth.' },
  { id: 'achieve', title: 'Achieve Success', icon: 'fa-trophy', desc: 'Earn badges and reach your goals.' },
] as const

export const FEATURES = [
  { emoji: '🎓', title: 'Smart Tutor Matching', desc: 'AI-powered recommendations based on learning style and goals.', icon: 'fa-brain' },
  { emoji: '📹', title: 'Secure Video Classes', desc: 'Crystal-clear HD sessions with end-to-end encryption.', icon: 'fa-shield-halved' },
  { emoji: '💬', title: 'Real-Time Messaging', desc: 'Chat instantly with tutors between sessions.', icon: 'fa-comments' },
  { emoji: '📅', title: 'Easy Scheduling', desc: 'Book, reschedule, and manage sessions effortlessly.', icon: 'fa-calendar-days' },
  { emoji: '📊', title: 'Progress Analytics', desc: 'Visual dashboards tracking every milestone.', icon: 'fa-chart-pie' },
  { emoji: '🏆', title: 'Achievement System', desc: 'Earn badges and celebrate learning wins.', icon: 'fa-medal' },
] as const

export const LIVE_METRICS = [
  { label: 'Users Currently Online', value: 847, icon: 'fa-circle', pulse: true },
  { label: 'Active Tutors', value: 124, icon: 'fa-chalkboard-user' },
  { label: 'Active Students', value: 623, icon: 'fa-user-graduate' },
  { label: 'Ongoing Sessions', value: 38, icon: 'fa-video' },
] as const

export const TESTIMONIALS = [
  { name: 'Maria Santos', role: 'Grade 11 Student', rating: 5, text: 'My math grades went from 72 to 94 in one semester. TutorHire changed everything.', avatar: 'MS' },
  { name: 'James Rivera', role: 'Parent', rating: 5, text: 'Finding verified tutors for my two kids has never been easier. The platform feels premium.', avatar: 'JR' },
  { name: 'Dr. Elena Cruz', role: 'Chemistry Tutor', rating: 5, text: 'The scheduling and video tools let me focus on teaching, not admin work.', avatar: 'EC' },
  { name: 'Kenji Tanaka', role: 'College Student', rating: 5, text: 'Progress tracking keeps me motivated. I can literally see my improvement week by week.', avatar: 'KT' },
  { name: 'Sofia Mendoza', role: 'Grade 9 Student', rating: 5, text: 'Booking sessions takes seconds. My tutor is amazing and always prepared.', avatar: 'SM' },
] as const

export const ACHIEVEMENTS = [
  { value: 3200, suffix: '+', label: 'Students Improved Grades', icon: 'fa-arrow-trend-up' },
  { value: 25000, suffix: '+', label: 'Lessons Completed', icon: 'fa-check-double' },
  { value: 890, suffix: '+', label: 'Success Stories', icon: 'fa-heart' },
  { value: 4500, suffix: '+', label: 'Certificates Earned', icon: 'fa-certificate' },
] as const

export const FLOATING_ICONS = [
  'fa-book', 'fa-graduation-cap', 'fa-lightbulb', 'fa-pencil', 'fa-calculator',
  'fa-flask', 'fa-globe', 'fa-language', 'fa-microscope', 'fa-atom',
] as const

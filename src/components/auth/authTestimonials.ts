export interface AuthTestimonial {
  id: string
  quote: string
  initials: string
  name: string
  role: string
  stars: number
}

export const AUTH_TESTIMONIALS: AuthTestimonial[] = [
  {
    id: 'john-mark',
    quote:
      'TutorHire made it easy to find a math tutor for my daughter. Booking and messaging are all in one place.',
    initials: 'JS',
    name: 'John Mark Santos',
    role: 'Parent · Rosario, Batangas',
    stars: 5,
  },
  {
    id: 'carlo',
    quote:
      'I found a science tutor within a day. Evening slots fit my school schedule, and sessions are easy to join online.',
    initials: 'CM',
    name: 'Carlo Mendoza',
    role: 'Student · Grade 10',
    stars: 5,
  },
  {
    id: 'joshua',
    quote:
      'As a tutor, the verified badge helped parents trust me quickly. Scheduling and student messages stay organized here.',
    initials: 'JR',
    name: 'Joshua Reyes',
    role: 'Tutor · English & Filipino',
    stars: 5,
  },
  {
    id: 'adrian',
    quote:
      'We booked a tutor for my son’s entrance exam review. Clear rates, real profiles, and no back-and-forth on Facebook.',
    initials: 'AD',
    name: 'Adrian Dela Cruz',
    role: 'Parent · Rosario, Batangas',
    stars: 4,
  },
  {
    id: 'mark-anthony',
    quote:
      'My tutor explains math step by step. I like seeing ratings and completed sessions before I book.',
    initials: 'MR',
    name: 'Mark Anthony Ramos',
    role: 'Student · Grade 8',
    stars: 5,
  },
]

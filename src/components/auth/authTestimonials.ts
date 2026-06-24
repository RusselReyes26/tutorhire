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
    id: 'maria',
    quote:
      'TutorHire made it easy to find a math tutor for my daughter. Booking and messaging are all in one place.',
    initials: 'MR',
    name: 'Maria Reyes',
    role: 'Parent · Rosario, Batangas',
    stars: 5,
  },
  {
    id: 'joshua',
    quote:
      'I found a science tutor within a day. Evening slots fit my school schedule, and sessions are easy to join online.',
    initials: 'JT',
    name: 'Joshua Tan',
    role: 'Student · Grade 10',
    stars: 5,
  },
  {
    id: 'elena',
    quote:
      'As a tutor, the verified badge helped parents trust me quickly. Scheduling and student messages stay organized here.',
    initials: 'EC',
    name: 'Elena Cruz',
    role: 'Tutor · English & Filipino',
    stars: 5,
  },
  {
    id: 'robert',
    quote:
      'We booked a tutor for my son’s entrance exam review. Clear rates, real profiles, and no back-and-forth on Facebook.',
    initials: 'RM',
    name: 'Robert Mendoza',
    role: 'Parent · Rosario, Batangas',
    stars: 4,
  },
  {
    id: 'aina',
    quote:
      'My tutor explains math step by step. I like seeing ratings and completed sessions before I book.',
    initials: 'AL',
    name: 'Aina Lopez',
    role: 'Student · Grade 8',
    stars: 5,
  },
]

export const SUBJECTS = [
  // Core academics
  'Mathematics',
  'English',
  'Filipino',
  'Science',
  'Reading & Literacy',
  'Social Studies',
  'History',
  'Values Education',
  'MAPEH',
  'Technology and Livelihood Education (TLE)',
  // Sciences (often separate in upper levels)
  'Physics',
  'Chemistry',
  'Biology',
  // Senior high / ICT / STEM
  'Computer Science',
  'Information and Communications Technology (ICT)',
  'Computer Programming',
  'Practical Research',
  'Statistics',
  'Accounting',
  'Economics',
  'Entrepreneurship',
] as const

export const DAYS_OF_WEEK = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' },
] as const

export const TUTORING_MODES = [
  { value: 'online', label: 'Online' },
  { value: 'home', label: 'Home-based' },
  { value: 'both', label: 'Online & Home-based' },
] as const

export function formatTutoringMode(mode: string): string {
  return TUTORING_MODES.find((m) => m.value === mode)?.label ?? mode
}

export function formatDay(day: string): string {
  return DAYS_OF_WEEK.find((d) => d.value === day)?.label ?? day
}

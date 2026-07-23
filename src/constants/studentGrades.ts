/** Student grade / year levels for profiles (Philippine K–12 + college). */
export const STUDENT_GRADE_OPTIONS = [
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'College — 1st Year',
  'College — 2nd Year',
  'College — 3rd Year',
  'College — 4th Year',
  'College — 5th Year+',
] as const

export type StudentGradeOption = (typeof STUDENT_GRADE_OPTIONS)[number]

export const DEFAULT_STUDENT_GRADE: StudentGradeOption = 'Grade 10'

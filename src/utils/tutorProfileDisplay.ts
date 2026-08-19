import { formatEducationalAttainment } from '@/constants/tutorProfile'
import type { Appointment } from '@/types/appointment'
import type { TutorCredential } from '@/types/tutorCredential'
import type { TutorProfile, TutoringMode } from '@/types/tutor'
import { getSubjectColor } from '@/utils/assignmentDisplay'

const SUBJECT_ICONS: Record<string, string> = {
  Mathematics: 'ph:calculator',
  Math: 'ph:calculator',
  English: 'ph:book-open',
  Filipino: 'ph:translate',
  Science: 'ph:flask',
  'Reading & Literacy': 'ph:book-open-text',
  'Social Studies': 'ph:globe-hemisphere-west',
  History: 'ph:hourglass',
  'Values Education': 'ph:heart',
  MAPEH: 'ph:music-notes',
  PE: 'ph:person-simple-run',
  'Physical Education': 'ph:person-simple-run',
  'Technology and Livelihood Education (TLE)': 'ph:wrench',
  Physics: 'ph:atom',
  Chemistry: 'ph:flask',
  Biology: 'ph:leaf',
  'Computer Science': 'ph:code',
  'Information and Communications Technology (ICT)': 'ph:devices',
  'Computer Programming': 'ph:code',
  'Practical Research': 'ph:microscope',
  Statistics: 'ph:chart-bar',
  Accounting: 'ph:currency-circle-dollar',
  Economics: 'ph:chart-line-up',
  Entrepreneurship: 'ph:briefcase',
}

const DOC_ICON_STYLES = [
  { bg: 'rgba(6,182,212,0.1)', color: '#06b6d4' },
  { bg: 'rgba(244,63,94,0.1)', color: '#f43f5e' },
  { bg: 'rgba(139,92,246,0.1)', color: '#8b5cf6' },
  { bg: 'rgba(245,158,11,0.1)', color: '#f59e0b' },
]

export function getSubjectIcon(subject: string): string {
  return SUBJECT_ICONS[subject] ?? 'ph:book'
}

export function getSubjectTagColor(subject: string): string {
  return getSubjectColor(subject).color
}

export function getDocIconStyle(index: number) {
  return DOC_ICON_STYLES[index % DOC_ICON_STYLES.length]
}

export function formatTutorEducationLine(tutor: TutorProfile): string {
  const attainment = tutor.educationalAttainment
    ? formatEducationalAttainment(tutor.educationalAttainment)
    : ''
  const degree = tutor.degreeProgram.trim()
  const school = tutor.school.trim()

  if (degree && school) return `${degree} — ${school}`
  if (attainment && school) return `${attainment} — ${school}`
  if (degree) return degree
  if (attainment) return attainment
  if (school) return school
  return 'Add your qualifications in edit profile'
}

export function sumCompletedTeachingHours(appointments: Appointment[]): number {
  const totalMinutes = appointments
    .filter((appt) => appt.status === 'completed')
    .reduce((sum, appt) => sum + appt.durationMinutes, 0)
  return Math.round((totalMinutes / 60) * 10) / 10
}

export function estimateMonthlyIncome(hourlyRate: number, sessionsPerMonth = 12): number {
  return hourlyRate * sessionsPerMonth
}

export function credentialDocStatusClass(status: TutorCredential['status']): string {
  switch (status) {
    case 'approved':
      return 'tutor-prof-doc-verified'
    case 'pending':
      return 'tutor-prof-doc-pending'
    case 'rejected':
      return 'tutor-prof-doc-rejected'
  }
}

export function credentialDocStatusLabel(status: TutorCredential['status']): string {
  switch (status) {
    case 'approved':
      return 'Verified'
    case 'pending':
      return 'Pending'
    case 'rejected':
      return 'Rejected'
  }
}

export function credentialDocStatusIcon(status: TutorCredential['status']): string {
  switch (status) {
    case 'approved':
      return 'ph:seal-check-fill'
    case 'pending':
      return 'ph:clock'
    case 'rejected':
      return 'ph:x-circle'
  }
}

export function isModeActive(mode: TutoringMode, target: 'online' | 'home'): boolean {
  if (mode === 'both') return true
  return mode === target
}

export function primarySubjectForStudent(
  studentId: string,
  appointments: Appointment[],
): string | undefined {
  const relevant = appointments
    .filter(
      (appt) =>
        appt.studentId === studentId &&
        (appt.status === 'confirmed' || appt.status === 'completed'),
    )
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
  return relevant[0]?.subject
}

/** Trimmed public bio, or null when empty. */
export function getDisplayableTutorBio(bio: string | null | undefined): string | null {
  const trimmed = bio?.trim() ?? ''
  return trimmed.length > 0 ? trimmed : null
}

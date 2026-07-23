import type { Appointment } from '@/types/appointment'
import type { Assignment } from '@/types/assignment'
import type { TutorRating } from '@/types/rating'
import { parseGradeDisplay } from '@/utils/assignmentDisplay'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'

export type TutorStudentFilter = 'all' | 'online' | 'math' | 'english' | 'science' | 'filipino'

export interface TutorStudentRecentSession {
  subject: string
  label: string
  scheduledAt: string
  durationMinutes: number
  color: string
}

export interface TutorStudentSummary {
  uid: string
  displayName: string
  initials: string
  avatarStyle: { background: string; color: string }
  grade: string
  parentName: string | null
  location: string
  phone: string
  joinedAt: string
  subjects: string[]
  canShowProgress: boolean
  canShowProfile: boolean
  completionPct: number | null
  avgGradePct: number | null
  avgGradeLabel: string | null
  completedSessions: number
  totalSessions: number
  sessionRating: number | null
  recentSessions: TutorStudentRecentSession[]
  isNewThisMonth: boolean
  searchName: string
}

const SESSION_COLORS = ['#06b6d4', '#8b5cf6', '#f59e0b', '#10b981', '#f43f5e']

const FILTER_SUBJECT_MAP: Record<Exclude<TutorStudentFilter, 'all' | 'online'>, string[]> = {
  math: ['mathematics', 'math'],
  english: ['english'],
  science: ['science', 'physics', 'chemistry', 'biology'],
  filipino: ['filipino'],
}

function isActiveStudentAppointment(appointment: Appointment): boolean {
  return appointment.status === 'confirmed' || appointment.status === 'completed'
}

function subjectMatchesFilter(subjects: string[], filter: TutorStudentFilter): boolean {
  if (filter === 'all' || filter === 'online') return true
  const needles = FILTER_SUBJECT_MAP[filter]
  return subjects.some((subject) => {
    const normalized = subject.toLowerCase()
    return needles.some((needle) => normalized.includes(needle))
  })
}

function uniqueSubjects(appointments: Appointment[]): string[] {
  return [...new Set(appointments.map((item) => item.subject).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  )
}

function computeAssignmentProgress(assignments: Assignment[]): {
  completionPct: number | null
  avgGradePct: number | null
  avgGradeLabel: string | null
} {
  if (assignments.length === 0) {
    return { completionPct: null, avgGradePct: null, avgGradeLabel: null }
  }

  const doneCount = assignments.filter(
    (item) => item.status === 'submitted' || item.status === 'graded',
  ).length
  const completionPct = Math.round((doneCount / assignments.length) * 100)

  const gradedPercents = assignments
    .filter((item) => item.status === 'graded' && item.grade)
    .map((item) => parseGradeDisplay(item.grade).percent)
    .filter((value): value is number => value !== null)

  if (gradedPercents.length === 0) {
    return { completionPct, avgGradePct: null, avgGradeLabel: null }
  }

  const avgGradePct = Math.round(
    gradedPercents.reduce((sum, value) => sum + value, 0) / gradedPercents.length,
  )

  return {
    completionPct,
    avgGradePct,
    avgGradeLabel: `${avgGradePct}/100`,
  }
}

function averageRating(ratings: TutorRating[]): number | null {
  if (ratings.length === 0) return null
  const total = ratings.reduce((sum, item) => sum + item.rating, 0)
  return Math.round((total / ratings.length) * 10) / 10
}

function formatJoinedDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function isFirstConnectionThisMonth(joinedAt: string): boolean {
  const joined = new Date(joinedAt)
  const now = new Date()
  return (
    joined.getFullYear() === now.getFullYear() && joined.getMonth() === now.getMonth()
  )
}

export function buildTutorStudentSummaries(input: {
  tutorId: string
  appointments: Appointment[]
  assignments: Assignment[]
  ratingsByAppointment: Record<string, TutorRating>
  profiles: Record<
    string,
    {
      displayName: string
      grade: string
      location: string
      phone: string
      canShowProfile: boolean
      canShowProgress: boolean
    }
  >
  parentNames: Record<string, string>
}): TutorStudentSummary[] {
  const { appointments, assignments, ratingsByAppointment, profiles, parentNames } = input

  const studentIds = [
    ...new Set(
      appointments.filter(isActiveStudentAppointment).map((appointment) => appointment.studentId),
    ),
  ]

  return studentIds
    .map((studentId) => {
      const studentAppointments = appointments
        .filter((appointment) => appointment.studentId === studentId)
        .filter(isActiveStudentAppointment)
      const studentAssignments = assignments.filter(
        (assignment) => assignment.studentId === studentId,
      )

      const profile = profiles[studentId]
      const displayName =
        profile?.displayName ??
        studentAppointments[0]?.studentName ??
        'Student'

      const joinedAt = studentAppointments.reduce((earliest, appointment) => {
        if (!earliest || appointment.createdAt < earliest) return appointment.createdAt
        return earliest
      }, '')

      const completedAppointments = studentAppointments.filter(
        (appointment) => appointment.status === 'completed',
      )
      const sessionRatings = completedAppointments
        .map((appointment) => ratingsByAppointment[appointment.id])
        .filter((rating): rating is TutorRating => Boolean(rating))

      const parentId = studentAppointments.find((appointment) => appointment.parentId)?.parentId
      const parentName = parentId ? (parentNames[parentId] ?? null) : null

      const progress = computeAssignmentProgress(studentAssignments)
      const canShowProgress = profile?.canShowProgress ?? true
      const canShowProfile = profile?.canShowProfile ?? true

      const recentSessions = [...completedAppointments]
        .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
        .slice(0, 3)
        .map((appointment, index) => ({
          subject: appointment.subject,
          label: appointment.notes.trim() || `${appointment.subject} Session`,
          scheduledAt: appointment.scheduledAt,
          durationMinutes: appointment.durationMinutes,
          color: SESSION_COLORS[index % SESSION_COLORS.length],
        }))

      return {
        uid: studentId,
        displayName,
        initials: getInitials(displayName),
        avatarStyle: getAvatarStyle(studentId),
        grade: canShowProfile && canShowProgress ? (profile?.grade ?? '') : '',
        parentName,
        location: canShowProfile ? (profile?.location ?? '') : '',
        phone: canShowProfile ? (profile?.phone ?? '') : '',
        joinedAt,
        subjects: uniqueSubjects(studentAppointments),
        canShowProgress,
        canShowProfile,
        completionPct: canShowProgress ? progress.completionPct : null,
        avgGradePct: canShowProgress ? progress.avgGradePct : null,
        avgGradeLabel: canShowProgress ? progress.avgGradeLabel : null,
        completedSessions: completedAppointments.length,
        totalSessions: studentAppointments.length,
        sessionRating: averageRating(sessionRatings),
        recentSessions,
        isNewThisMonth: joinedAt ? isFirstConnectionThisMonth(joinedAt) : false,
        searchName: displayName.toLowerCase(),
      }
    })
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}

export function filterTutorStudents(
  students: TutorStudentSummary[],
  options: {
    filter: TutorStudentFilter
    query: string
    onlineIds: Set<string>
    sortAsc: boolean
  },
): TutorStudentSummary[] {
  const query = options.query.trim().toLowerCase()

  let result = students.filter((student) => {
    if (options.filter === 'online' && !options.onlineIds.has(student.uid)) return false
    if (!subjectMatchesFilter(student.subjects, options.filter)) return false
    if (query && !student.searchName.includes(query)) return false
    return true
  })

  result = [...result].sort((a, b) => {
    const cmp = a.displayName.localeCompare(b.displayName)
    return options.sortAsc ? cmp : -cmp
  })

  return result
}

export function countTutorStudentStats(
  students: TutorStudentSummary[],
  onlineIds: Set<string>,
): { total: number; online: number; newThisMonth: number } {
  return {
    total: students.length,
    online: students.filter((student) => onlineIds.has(student.uid)).length,
    newThisMonth: students.filter((student) => student.isNewThisMonth).length,
  }
}

export function progressRingOffset(percent: number, radius = 14): number {
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, percent))
  return circumference * (1 - clamped / 100)
}

export function progressRingColor(percent: number): string {
  if (percent >= 90) return '#10b981'
  if (percent >= 75) return '#06b6d4'
  if (percent >= 60) return '#f59e0b'
  return '#f43f5e'
}

export function formatStudentSessionDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function formatJoinedLabel(iso: string): string {
  return formatJoinedDate(iso)
}

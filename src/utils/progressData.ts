import type { Appointment } from '@/types/appointment'
import type { Assignment } from '@/types/assignment'
import { parseGradeDisplay } from '@/utils/assignmentDisplay'

export interface SubjectProgress {
  name: string
  /** 0–100. Meaning depends on `metricLabel`. */
  pct: number
  /** Honest label for what `pct` measures. */
  metricLabel: 'Assignment completion' | 'Session activity'
  color: string
  gradient: string
  sessions: number
  hrs: number
  grade: number | null
  /** Most frequent tutor name for this subject, if any. */
  tutorName: string | null
  /** Graded assignment percents (newest first), for mini score bars. */
  assignmentScores: number[]
  /** Assignment titles for this subject (not curriculum topics). */
  topics: string[]
  /** Assignment titles with a score ≥ 75% (not true mastery). */
  mastered: string[]
}

export interface GradeHistoryItem {
  id: string
  title: string
  subject: string
  score: number
  total: number
  date: string
}

export interface SessionLogItem {
  id: string
  subject: string
  tutor: string
  date: string
  time: string
  dur: string
  mode: 'Online' | 'Face-to-Face'
}

export interface AchievementItem {
  icon: string
  name: string
  desc: string
  unlocked: boolean
  bg: string
  accent: string
  tier: 'spark' | 'glow' | 'blaze' | 'legend'
  /** Progress toward unlock when still locked (optional). */
  progressCurrent?: number
  progressTarget?: number
  progressUnit?: string
}

const SUBJECT_META: Record<string, { color: string; gradient: string }> = {
  Mathematics: { color: '#f43f5e', gradient: 'linear-gradient(90deg,#f43f5e,#fb923c)' },
  Science: { color: '#10b981', gradient: 'linear-gradient(90deg,#10b981,#06b6d4)' },
  English: { color: '#8b5cf6', gradient: 'linear-gradient(90deg,#8b5cf6,#ec4899)' },
  Filipino: { color: '#f59e0b', gradient: 'linear-gradient(90deg,#f59e0b,#f43f5e)' },
  Physics: { color: '#06b6d4', gradient: 'linear-gradient(90deg,#06b6d4,#3b82f6)' },
  Chemistry: { color: '#10b981', gradient: 'linear-gradient(90deg,#10b981,#06b6d4)' },
  Biology: { color: '#22c55e', gradient: 'linear-gradient(90deg,#22c55e,#10b981)' },
  'Reading & Literacy': { color: '#a855f7', gradient: 'linear-gradient(90deg,#a855f7,#ec4899)' },
  'Social Studies': { color: '#3b82f6', gradient: 'linear-gradient(90deg,#3b82f6,#06b6d4)' },
  History: { color: '#d97706', gradient: 'linear-gradient(90deg,#d97706,#f59e0b)' },
  'Values Education': { color: '#14b8a6', gradient: 'linear-gradient(90deg,#14b8a6,#22c55e)' },
  MAPEH: { color: '#ec4899', gradient: 'linear-gradient(90deg,#ec4899,#f43f5e)' },
  PE: { color: '#22c55e', gradient: 'linear-gradient(90deg,#22c55e,#84cc16)' },
  'Physical Education': { color: '#22c55e', gradient: 'linear-gradient(90deg,#22c55e,#84cc16)' },
  'Technology and Livelihood Education (TLE)': {
    color: '#0ea5e9',
    gradient: 'linear-gradient(90deg,#0ea5e9,#6366f1)',
  },
  'Computer Science': { color: '#6366f1', gradient: 'linear-gradient(90deg,#6366f1,#8b5cf6)' },
  'Information and Communications Technology (ICT)': {
    color: '#0284c7',
    gradient: 'linear-gradient(90deg,#0284c7,#06b6d4)',
  },
  'Computer Programming': { color: '#7c3aed', gradient: 'linear-gradient(90deg,#7c3aed,#a855f7)' },
  'Practical Research': { color: '#0891b2', gradient: 'linear-gradient(90deg,#0891b2,#14b8a6)' },
  Statistics: { color: '#e11d48', gradient: 'linear-gradient(90deg,#e11d48,#f97316)' },
  Accounting: { color: '#059669', gradient: 'linear-gradient(90deg,#059669,#10b981)' },
  Economics: { color: '#ca8a04', gradient: 'linear-gradient(90deg,#ca8a04,#eab308)' },
  Entrepreneurship: { color: '#db2777', gradient: 'linear-gradient(90deg,#db2777,#f43f5e)' },
}

const SUBJECT_COLOR_FALLBACKS: { color: string; gradient: string }[] = [
  { color: '#06b6d4', gradient: 'linear-gradient(90deg,#06b6d4,#3b82f6)' },
  { color: '#8b5cf6', gradient: 'linear-gradient(90deg,#8b5cf6,#ec4899)' },
  { color: '#f59e0b', gradient: 'linear-gradient(90deg,#f59e0b,#f43f5e)' },
  { color: '#10b981', gradient: 'linear-gradient(90deg,#10b981,#06b6d4)' },
  { color: '#f43f5e', gradient: 'linear-gradient(90deg,#f43f5e,#fb923c)' },
  { color: '#3b82f6', gradient: 'linear-gradient(90deg,#3b82f6,#8b5cf6)' },
  { color: '#ec4899', gradient: 'linear-gradient(90deg,#ec4899,#a855f7)' },
  { color: '#14b8a6', gradient: 'linear-gradient(90deg,#14b8a6,#22c55e)' },
]

const ACHIEVEMENT_DEFS: Omit<AchievementItem, 'unlocked'>[] = [
  { icon: 'ph:chalkboard-teacher-fill', name: 'First Session', desc: 'Complete your first tutoring session', bg: 'rgba(245,158,11,.14)', accent: '#f59e0b', tier: 'spark' },
  { icon: 'ph:plant-fill', name: 'Early Bird', desc: 'Complete 3 tutoring sessions', bg: 'rgba(34,197,94,.14)', accent: '#22c55e', tier: 'spark' },
  { icon: 'ph:books-fill', name: 'Bookworm', desc: 'Complete 10 tutoring sessions', bg: 'rgba(6,182,212,.14)', accent: '#06b6d4', tier: 'glow' },
  { icon: 'ph:compass-fill', name: 'Session Pro', desc: 'Complete 25 tutoring sessions', bg: 'rgba(59,130,246,.14)', accent: '#3b82f6', tier: 'glow' },
  { icon: 'ph:diamond-fill', name: 'Diamond Learner', desc: 'Complete 50 tutoring sessions', bg: 'rgba(14,165,233,.14)', accent: '#0ea5e9', tier: 'blaze' },
  { icon: 'ph:graduation-cap-fill', name: 'Century Scholar', desc: 'Complete 100 tutoring sessions', bg: 'rgba(99,102,241,.14)', accent: '#6366f1', tier: 'blaze' },
  { icon: 'ph:pencil-simple-fill', name: 'First Submission', desc: 'Submit your first assignment', bg: 'rgba(244,63,94,.14)', accent: '#f43f5e', tier: 'spark' },
  { icon: 'ph:note-pencil-fill', name: 'Assignment Ace', desc: 'Submit 5 assignments', bg: 'rgba(249,115,22,.14)', accent: '#f97316', tier: 'glow' },
  { icon: 'ph:package-fill', name: 'Homework Hero', desc: 'Submit 15 assignments', bg: 'rgba(234,88,12,.14)', accent: '#ea580c', tier: 'glow' },
  { icon: 'ph:lightning-fill', name: 'Deadline Destroyer', desc: 'Submit 30 assignments', bg: 'rgba(234,179,8,.14)', accent: '#eab308', tier: 'blaze' },
  { icon: 'ph:thumbs-up-fill', name: 'Feedback Fan', desc: 'Rate a tutor after a session', bg: 'rgba(168,85,247,.14)', accent: '#a855f7', tier: 'spark' },
  { icon: 'ph:star-fill', name: 'Top Rater', desc: 'Rate 5 tutors after sessions', bg: 'rgba(139,92,246,.14)', accent: '#8b5cf6', tier: 'glow' },
  { icon: 'ph:chat-circle-text-fill', name: 'Review Champion', desc: 'Rate 10 tutors after sessions', bg: 'rgba(217,70,239,.14)', accent: '#d946ef', tier: 'blaze' },
  { icon: 'ph:calendar-check-fill', name: 'Consistent', desc: 'Complete sessions on 3 days in a row', bg: 'rgba(14,165,233,.14)', accent: '#0ea5e9', tier: 'spark' },
  { icon: 'ph:flame-fill', name: 'Week Warrior', desc: 'Complete sessions on 7 days in a row', bg: 'rgba(244,63,94,.14)', accent: '#f43f5e', tier: 'glow' },
  { icon: 'ph:target-fill', name: 'Streak Master', desc: 'Complete sessions on 30 days in a row', bg: 'rgba(239,68,68,.14)', accent: '#ef4444', tier: 'blaze' },
  { icon: 'ph:seal-check-fill', name: 'Perfect Score', desc: 'Earn 100% on a graded assignment', bg: 'rgba(16,185,129,.14)', accent: '#10b981', tier: 'glow' },
  { icon: 'ph:sparkle-fill', name: 'High Achiever', desc: 'Score 90%+ on 3 graded assignments', bg: 'rgba(34,197,94,.14)', accent: '#22c55e', tier: 'glow' },
  { icon: 'ph:trend-up-fill', name: 'Grade Climber', desc: 'Reach an 80%+ average grade', bg: 'rgba(6,182,212,.14)', accent: '#06b6d4', tier: 'glow' },
  { icon: 'ph:medal-fill', name: 'Honor Roll', desc: 'Reach a 90%+ average grade', bg: 'rgba(245,158,11,.14)', accent: '#f59e0b', tier: 'blaze' },
  {
    icon: 'ph:trophy-fill',
    name: 'Strong Results',
    desc: 'Score ≥75% on every graded assignment in one subject',
    bg: 'rgba(16,185,129,.14)',
    accent: '#059669',
    tier: 'blaze',
  },
  { icon: 'ph:magnifying-glass-fill', name: 'Subject Explorer', desc: 'Study 2 or more subjects', bg: 'rgba(20,184,166,.14)', accent: '#14b8a6', tier: 'spark' },
  { icon: 'ph:palette-fill', name: 'Multi-Subject Star', desc: 'Study 3 or more subjects', bg: 'rgba(59,130,246,.14)', accent: '#3b82f6', tier: 'glow' },
  { icon: 'ph:hourglass-fill', name: 'Time Investor', desc: 'Log 20+ hours of tutoring', bg: 'rgba(100,116,139,.14)', accent: '#64748b', tier: 'glow' },
  { icon: 'ph:crown-simple-fill', name: 'TutorHire Legend', desc: 'Unlock all other achievements', bg: 'rgba(245,158,11,.18)', accent: '#f59e0b', tier: 'legend' },
]

export const ACHIEVEMENT_TOTAL = ACHIEVEMENT_DEFS.length
export const ACHIEVEMENT_PREVIEW_COUNT = 10

function buildAchievements(input: {
  sessionsCompleted: number
  submittedCount: number
  ratingsGiven: number
  dayStreak: number
  gradePercents: number[]
  subjects: SubjectProgress[]
  avgGrade: number | null
  totalHrs: number
}): AchievementItem[] {
  const perfectScore = input.gradePercents.some((p) => p >= 100)
  const highAchiever = input.gradePercents.filter((p) => p >= 90).length >= 3
  const subjectMaster = input.subjects.some(
    (s) => s.topics.length > 0 && s.mastered.length >= s.topics.length,
  )
  const subjectCount = input.subjects.length
  const avg = input.avgGrade ?? 0

  const unlockedByName: Record<string, boolean> = {
    'First Session': input.sessionsCompleted >= 1,
    'Early Bird': input.sessionsCompleted >= 3,
    Bookworm: input.sessionsCompleted >= 10,
    'Session Pro': input.sessionsCompleted >= 25,
    'Diamond Learner': input.sessionsCompleted >= 50,
    'Century Scholar': input.sessionsCompleted >= 100,
    'First Submission': input.submittedCount >= 1,
    'Assignment Ace': input.submittedCount >= 5,
    'Homework Hero': input.submittedCount >= 15,
    'Deadline Destroyer': input.submittedCount >= 30,
    'Feedback Fan': input.ratingsGiven >= 1,
    'Top Rater': input.ratingsGiven >= 5,
    'Review Champion': input.ratingsGiven >= 10,
    Consistent: input.dayStreak >= 3,
    'Week Warrior': input.dayStreak >= 7,
    'Streak Master': input.dayStreak >= 30,
    'Perfect Score': perfectScore,
    'High Achiever': highAchiever,
    'Grade Climber': input.avgGrade !== null && avg >= 80,
    'Honor Roll': input.avgGrade !== null && avg >= 90,
    'Strong Results': subjectMaster,
    'Subject Explorer': subjectCount >= 2,
    'Multi-Subject Star': subjectCount >= 3,
    'Time Investor': input.totalHrs >= 20,
  }

  const progressByName: Record<string, { current: number; target: number; unit: string }> = {
    'First Session': { current: input.sessionsCompleted, target: 1, unit: 'sessions' },
    'Early Bird': { current: input.sessionsCompleted, target: 3, unit: 'sessions' },
    Bookworm: { current: input.sessionsCompleted, target: 10, unit: 'sessions' },
    'Session Pro': { current: input.sessionsCompleted, target: 25, unit: 'sessions' },
    'Diamond Learner': { current: input.sessionsCompleted, target: 50, unit: 'sessions' },
    'Century Scholar': { current: input.sessionsCompleted, target: 100, unit: 'sessions' },
    'First Submission': { current: input.submittedCount, target: 1, unit: 'submissions' },
    'Assignment Ace': { current: input.submittedCount, target: 5, unit: 'submissions' },
    'Homework Hero': { current: input.submittedCount, target: 15, unit: 'submissions' },
    'Deadline Destroyer': { current: input.submittedCount, target: 30, unit: 'submissions' },
    'Feedback Fan': { current: input.ratingsGiven, target: 1, unit: 'ratings' },
    'Top Rater': { current: input.ratingsGiven, target: 5, unit: 'ratings' },
    'Review Champion': { current: input.ratingsGiven, target: 10, unit: 'ratings' },
    Consistent: { current: input.dayStreak, target: 3, unit: 'day streak' },
    'Week Warrior': { current: input.dayStreak, target: 7, unit: 'day streak' },
    'Streak Master': { current: input.dayStreak, target: 30, unit: 'day streak' },
    'High Achiever': {
      current: input.gradePercents.filter((p) => p >= 90).length,
      target: 3,
      unit: '90%+ scores',
    },
    'Subject Explorer': { current: subjectCount, target: 2, unit: 'subjects' },
    'Multi-Subject Star': { current: subjectCount, target: 3, unit: 'subjects' },
    'Time Investor': { current: Math.floor(input.totalHrs), target: 20, unit: 'hours' },
  }

  const base = ACHIEVEMENT_DEFS.map((def) => {
    const unlocked = unlockedByName[def.name] ?? false
    const progress = progressByName[def.name]
    return {
      ...def,
      unlocked,
      ...(progress && !unlocked
        ? {
            progressCurrent: Math.min(progress.current, progress.target),
            progressTarget: progress.target,
            progressUnit: progress.unit,
          }
        : {}),
    }
  })

  const othersUnlocked = base
    .filter((a) => a.name !== 'TutorHire Legend')
    .every((a) => a.unlocked)

  const othersCount = base.filter((a) => a.name !== 'TutorHire Legend').length
  const othersDone = base.filter((a) => a.name !== 'TutorHire Legend' && a.unlocked).length

  return base.map((a) => {
    if (a.name !== 'TutorHire Legend') return a
    return {
      ...a,
      unlocked: othersUnlocked,
      ...(!othersUnlocked
        ? {
            progressCurrent: othersDone,
            progressTarget: othersCount,
            progressUnit: 'badges',
          }
        : {}),
    }
  })
}

function buildSubjectTopics(
  name: string,
  subjectAppts: Appointment[],
  subjectAssigns: Assignment[],
): { topics: string[]; mastered: string[] } {
  // Topics here are assignment titles — not a formal curriculum map.
  const topics = [...new Set(subjectAssigns.map((a) => a.title).filter(Boolean))]

  if (topics.length === 0 && subjectAppts.length > 0) {
    topics.push(`${name} sessions completed`)
  }

  const mastered = subjectAssigns
    .filter((a) => a.status === 'graded')
    .filter((a) => {
      if (typeof a.score === 'number' && typeof a.maxScore === 'number' && a.maxScore > 0) {
        return (a.score / a.maxScore) * 100 >= 75
      }
      return (parseGradeDisplay(a.grade).percent ?? 0) >= 75
    })
    .map((a) => a.title)

  return { topics, mastered: [...new Set(mastered)] }
}

/** Session activity score from completed sessions (capped). Not learning mastery. */
export function sessionActivityPct(sessionsCompleted: number): number {
  return Math.min(100, Math.max(0, sessionsCompleted * 5))
}

export const ASSIGNMENT_COMPLETION_HINT =
  'Share of assigned work that is submitted or graded'

export const SESSION_ACTIVITY_HINT =
  'Based on completed tutoring sessions (5% per session, capped at 100%)'

export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

function startOfWeekMonday(date: Date): Date {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return d
}

export function buildWeeklyStudyHours(appointments: Appointment[]): {
  thisWeek: number[]
  lastWeek: number[]
} {
  const completed = appointments.filter((a) => a.status === 'completed')
  const thisWeekStart = startOfWeekMonday(new Date())
  const lastWeekStart = new Date(thisWeekStart)
  lastWeekStart.setDate(lastWeekStart.getDate() - 7)

  const thisWeek = WEEK_DAYS.map(() => 0)
  const lastWeek = WEEK_DAYS.map(() => 0)

  for (const appt of completed) {
    const d = new Date(appt.scheduledAt)
    d.setHours(0, 0, 0, 0)
    const hours = appt.durationMinutes / 60
    const dayIndex = (d.getDay() + 6) % 7

    if (d >= thisWeekStart) {
      thisWeek[dayIndex] += hours
    } else if (d >= lastWeekStart && d < thisWeekStart) {
      lastWeek[dayIndex] += hours
    }
  }

  return {
    thisWeek: thisWeek.map((h) => Math.round(h * 10) / 10),
    lastWeek: lastWeek.map((h) => Math.round(h * 10) / 10),
  }
}

function computeDayStreak(completed: Appointment[]): number {
  if (completed.length === 0) return 0

  const days = new Set(
    completed.map((a) => {
      const d = new Date(a.scheduledAt)
      d.setHours(0, 0, 0, 0)
      return d.getTime()
    }),
  )

  let streak = 0
  const cursor = new Date()
  cursor.setHours(0, 0, 0, 0)

  while (days.has(cursor.getTime())) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  return streak
}

function subjectMeta(name: string) {
  const known = SUBJECT_META[name]
  if (known) return known
  let hash = 0
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return SUBJECT_COLOR_FALLBACKS[hash % SUBJECT_COLOR_FALLBACKS.length]
}

export function getSubjectAccent(name: string): string {
  return subjectMeta(name).color
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function gradeLetter(pct: number): string {
  // Informal TutorHire bands aligned to DepEd K–12 descriptors (not an official report card).
  if (pct >= 90) return 'O'
  if (pct >= 85) return 'VS'
  if (pct >= 80) return 'S'
  if (pct >= 75) return 'FS'
  return 'NI'
}

export function gradeBandLabel(pct: number): string {
  if (pct >= 90) return 'Outstanding'
  if (pct >= 85) return 'Very Satisfactory'
  if (pct >= 80) return 'Satisfactory'
  if (pct >= 75) return 'Fairly Satisfactory'
  return 'Needs Improvement'
}

export function gradeColor(pct: number): string {
  if (pct >= 90) return '#10b981'
  if (pct >= 75) return '#06b6d4'
  if (pct >= 60) return '#f59e0b'
  return '#f43f5e'
}

export { gradeLetter }

export function buildHeatmapLevels(appointments: Appointment[]): number[] {
  const levels: number[] = []
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const start = new Date(now)
  start.setDate(start.getDate() - 12 * 7 + 1)

  const counts = new Map<string, number>()
  for (const appt of appointments) {
    if (appt.status !== 'completed') continue
    const d = new Date(appt.scheduledAt)
    d.setHours(0, 0, 0, 0)
    if (d < start || d > now) continue
    const key = d.toISOString().slice(0, 10)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  for (let w = 0; w < 12; w++) {
    for (let d = 0; d < 7; d++) {
      const cell = new Date(start)
      cell.setDate(start.getDate() + w * 7 + d)
      if (cell > now) {
        levels.push(0)
        continue
      }
      const count = counts.get(cell.toISOString().slice(0, 10)) ?? 0
      if (count === 0) levels.push(0)
      else if (count === 1) levels.push(1)
      else if (count === 2) levels.push(2)
      else if (count === 3) levels.push(3)
      else levels.push(4)
    }
  }

  if (levels.every((l) => l === 0)) {
    return levels
  }

  return levels
}

export function buildStudentProgress(
  appointments: Appointment[],
  assignments: Assignment[],
  givenRatings: number[] = [],
) {
  const completed = appointments.filter((a) => a.status === 'completed')
  const sessionsCompleted = completed.length
  const totalMinutes = completed.reduce((sum, a) => sum + a.durationMinutes, 0)
  const totalHrs = totalMinutes > 0 ? Math.round((totalMinutes / 60) * 10) / 10 : 0

  const graded = assignments.filter((a) => a.status === 'graded' && (a.grade || a.score !== null))
  const gradePercents = graded
    .map((a) => {
      if (typeof a.score === 'number' && typeof a.maxScore === 'number' && a.maxScore > 0) {
        return Math.round((a.score / a.maxScore) * 100)
      }
      return parseGradeDisplay(a.grade).percent
    })
    .filter((p): p is number => p !== null)
  const avgGrade = gradePercents.length
    ? Math.round(gradePercents.reduce((a, b) => a + b, 0) / gradePercents.length)
    : null

  const submittedCount = assignments.filter(
    (a) => a.status === 'graded' || a.status === 'submitted',
  ).length
  const assignmentsLabel =
    assignments.length > 0 ? `${submittedCount}/${assignments.length}` : '0/0'

  const assignmentCompletionPct =
    assignments.length > 0 ? Math.round((submittedCount / assignments.length) * 100) : 0
  const sessionActivity = sessionActivityPct(sessionsCompleted)

  const now = new Date()
  const sessionsThisMonth = completed.filter((a) => {
    const d = new Date(a.scheduledAt)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length

  const subjectNames = [
    ...new Set([
      ...assignments.map((a) => a.subject),
      ...completed.map((a) => a.subject),
    ]),
  ].filter(Boolean)

  const subjects: SubjectProgress[] = subjectNames.map((name) => {
    const meta = subjectMeta(name)
    const subjectAppts = completed.filter((a) => a.subject === name)
    const subjectAssigns = assignments.filter((a) => a.subject === name)
    const subjectGraded = subjectAssigns.filter((a) => a.status === 'graded')
    const subjectGrades = subjectGraded
      .map((a) => {
        if (typeof a.score === 'number' && typeof a.maxScore === 'number' && a.maxScore > 0) {
          return Math.round((a.score / a.maxScore) * 100)
        }
        return parseGradeDisplay(a.grade).percent
      })
      .filter((p): p is number => p !== null)
    const avgSubjectGrade =
      subjectGrades.length > 0
        ? Math.round(subjectGrades.reduce((a, b) => a + b, 0) / subjectGrades.length)
        : null
    const doneAssigns = subjectAssigns.filter(
      (a) => a.status === 'graded' || a.status === 'submitted',
    ).length
    const hasAssignments = subjectAssigns.length > 0
    const pct = hasAssignments
      ? Math.round((doneAssigns / subjectAssigns.length) * 100)
      : subjectAppts.length > 0
        ? Math.min(100, subjectAppts.length * 10)
        : 0
    const metricLabel: SubjectProgress['metricLabel'] = hasAssignments
      ? 'Assignment completion'
      : 'Session activity'
    const hrs = Math.round((subjectAppts.reduce((s, a) => s + a.durationMinutes, 0) / 60) * 10) / 10
    const { topics, mastered } = buildSubjectTopics(name, subjectAppts, subjectAssigns)

    const tutorCounts = new Map<string, number>()
    for (const appt of subjectAppts) {
      const tutor = appt.tutorName?.trim()
      if (!tutor) continue
      tutorCounts.set(tutor, (tutorCounts.get(tutor) ?? 0) + 1)
    }
    let tutorName: string | null = null
    let tutorBest = 0
    for (const [tutor, count] of tutorCounts) {
      if (count > tutorBest) {
        tutorBest = count
        tutorName = tutor
      }
    }

    const assignmentScores = [...subjectGraded]
      .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime())
      .map((a) => {
        if (typeof a.score === 'number' && typeof a.maxScore === 'number' && a.maxScore > 0) {
          return Math.round((a.score / a.maxScore) * 100)
        }
        return parseGradeDisplay(a.grade).percent
      })
      .filter((p): p is number => p !== null)
      .slice(0, 6)

    return {
      name,
      pct: Math.min(100, pct),
      metricLabel,
      color: meta.color,
      gradient: meta.gradient,
      sessions: subjectAppts.length,
      hrs,
      grade: avgSubjectGrade,
      tutorName,
      assignmentScores,
      topics,
      mastered,
    }
  })

  const gradeHistory: GradeHistoryItem[] = graded
    .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime())
    .slice(0, 5)
    .map((a) => {
      const parsed = parseGradeDisplay(a.grade)
      const score =
        typeof a.score === 'number'
          ? a.score
          : (parsed.score ?? parsed.percent ?? 0)
      const total =
        typeof a.maxScore === 'number' && a.maxScore > 0
          ? a.maxScore
          : (parsed.max ?? 100)
      return {
        id: a.id,
        title: a.title,
        subject: a.subject,
        score,
        total,
        date: formatShortDate(a.dueDate),
      }
    })

  const recentSessions: SessionLogItem[] = [...completed]
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
    .slice(0, 6)
    .map((a) => ({
      id: a.id,
      subject: a.subject,
      tutor: a.tutorName,
      date: formatShortDate(a.scheduledAt),
      time: formatTime(a.scheduledAt),
      dur: `${a.durationMinutes} min`,
      mode: a.mode === 'home' ? 'Face-to-Face' : 'Online',
    }))

  const achievements = buildAchievements({
    sessionsCompleted,
    submittedCount,
    ratingsGiven: givenRatings.length,
    dayStreak: computeDayStreak(completed),
    gradePercents,
    subjects,
    avgGrade,
    totalHrs,
  })

  const unlockedCount = achievements.filter((a) => a.unlocked).length

  const avgRatingGiven =
    givenRatings.length > 0
      ? Math.round((givenRatings.reduce((a, b) => a + b, 0) / givenRatings.length) * 10) / 10
      : null

  return {
    sessionsCompleted,
    totalHrs,
    avgGrade,
    dayStreak: computeDayStreak(completed),
    avgRatingGiven,
    /** @deprecated Prefer assignmentCompletionPct + sessionActivityPct shown separately */
    overallPct: assignmentCompletionPct,
    assignmentCompletionPct,
    hasAssignments: assignments.length > 0,
    sessionActivityPct: sessionActivity,
    assignmentsLabel,
    sessionsThisMonth,
    subjects,
    gradeHistory,
    recentSessions,
    achievements,
    unlockedCount,
    heatmap: buildHeatmapLevels(appointments),
  }
}

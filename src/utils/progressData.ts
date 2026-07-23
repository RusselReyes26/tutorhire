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
}

const SUBJECT_META: Record<string, { color: string; gradient: string }> = {
  Mathematics: { color: '#f43f5e', gradient: 'linear-gradient(90deg,#f43f5e,#fb923c)' },
  Science: { color: '#10b981', gradient: 'linear-gradient(90deg,#10b981,#06b6d4)' },
  English: { color: '#8b5cf6', gradient: 'linear-gradient(90deg,#8b5cf6,#ec4899)' },
  Filipino: { color: '#f59e0b', gradient: 'linear-gradient(90deg,#f59e0b,#f43f5e)' },
  Physics: { color: '#06b6d4', gradient: 'linear-gradient(90deg,#06b6d4,#3b82f6)' },
  Chemistry: { color: '#10b981', gradient: 'linear-gradient(90deg,#10b981,#06b6d4)' },
  Biology: { color: '#22c55e', gradient: 'linear-gradient(90deg,#22c55e,#10b981)' },
}

const DEFAULT_META = { color: '#71717a', gradient: 'linear-gradient(90deg,#71717a,#a1a1aa)' }

const ACHIEVEMENT_DEFS: Omit<AchievementItem, 'unlocked'>[] = [
  { icon: '🔥', name: 'First Session', desc: 'Complete your first tutoring session', bg: 'rgba(245,158,11,.12)' },
  { icon: '📚', name: 'Bookworm', desc: 'Complete 10 tutoring sessions', bg: 'rgba(6,182,212,.12)' },
  { icon: '⭐', name: 'Top Rater', desc: 'Rate 5 tutors after sessions', bg: 'rgba(139,92,246,.12)' },
  { icon: '💯', name: 'Perfect Score', desc: 'Earn 100% on a graded assignment', bg: 'rgba(16,185,129,.12)' },
  { icon: '🔥', name: 'Week Warrior', desc: 'Complete sessions on 7 days in a row', bg: 'rgba(244,63,94,.12)' },
  { icon: '📝', name: 'Assignment Ace', desc: 'Submit 5 assignments', bg: 'rgba(245,158,11,.12)' },
  {
    icon: '🏆',
    name: 'Strong Results',
    desc: 'Score ≥75% on every graded assignment in one subject',
    bg: 'rgba(16,185,129,.12)',
  },
  { icon: '🎯', name: 'Streak Master', desc: 'Complete sessions on 30 days in a row', bg: 'rgba(139,92,246,.12)' },
  { icon: '💎', name: 'Diamond Learner', desc: 'Complete 50 tutoring sessions', bg: 'rgba(6,182,212,.12)' },
  { icon: '👑', name: 'TutorHire Legend', desc: 'Unlock all other achievements', bg: 'rgba(245,158,11,.12)' },
]

function buildAchievements(input: {
  sessionsCompleted: number
  submittedCount: number
  ratingsGiven: number
  dayStreak: number
  gradePercents: number[]
  subjects: SubjectProgress[]
}): AchievementItem[] {
  const perfectScore = input.gradePercents.some((p) => p >= 100)
  const subjectMaster = input.subjects.some(
    (s) => s.topics.length > 0 && s.mastered.length >= s.topics.length,
  )

  const unlockedByName: Record<string, boolean> = {
    'First Session': input.sessionsCompleted >= 1,
    Bookworm: input.sessionsCompleted >= 10,
    'Top Rater': input.ratingsGiven >= 5,
    'Perfect Score': perfectScore,
    'Week Warrior': input.dayStreak >= 7,
    'Assignment Ace': input.submittedCount >= 5,
    'Strong Results': subjectMaster,
    'Streak Master': input.dayStreak >= 30,
    'Diamond Learner': input.sessionsCompleted >= 50,
  }

  const base = ACHIEVEMENT_DEFS.map((def) => ({
    ...def,
    unlocked: unlockedByName[def.name] ?? false,
  }))

  const othersUnlocked = base
    .filter((a) => a.name !== 'TutorHire Legend')
    .every((a) => a.unlocked)

  return base.map((a) =>
    a.name === 'TutorHire Legend' ? { ...a, unlocked: othersUnlocked } : a,
  )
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
  return SUBJECT_META[name] ?? DEFAULT_META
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

    return {
      name,
      pct: Math.min(100, pct),
      metricLabel,
      color: meta.color,
      gradient: meta.gradient,
      sessions: subjectAppts.length,
      hrs,
      grade: avgSubjectGrade,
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

import type { Assignment } from '@/types/assignment'

export type AssignmentDisplayStatus =
  | 'overdue'
  | 'pending'
  | 'returned'
  | 'submitted'
  | 'graded'

export type AssignmentTab = 'all' | 'active' | 'completed'

export const SUBJECT_COLORS: Record<string, { dot: string; gradient: string; color: string }> = {
  Mathematics: {
    dot: '#f43f5e',
    gradient: 'linear-gradient(135deg, rgba(244,63,94,0.12), rgba(251,146,60,0.06))',
    color: '#f43f5e',
  },
  Math: {
    dot: '#f43f5e',
    gradient: 'linear-gradient(135deg, rgba(244,63,94,0.12), rgba(251,146,60,0.06))',
    color: '#f43f5e',
  },
  Science: {
    dot: '#10b981',
    gradient: 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(6,182,212,0.06))',
    color: '#10b981',
  },
  Biology: {
    dot: '#10b981',
    gradient: 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(6,182,212,0.06))',
    color: '#10b981',
  },
  Chemistry: {
    dot: '#06b6d4',
    gradient: 'linear-gradient(135deg, rgba(6,182,212,0.12), rgba(59,130,246,0.06))',
    color: '#06b6d4',
  },
  History: {
    dot: '#f59e0b',
    gradient: 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(244,63,94,0.06))',
    color: '#f59e0b',
  },
  English: {
    dot: '#8b5cf6',
    gradient: 'linear-gradient(135deg, rgba(139,92,246,0.12), rgba(236,72,153,0.06))',
    color: '#8b5cf6',
  },
  Filipino: {
    dot: '#f59e0b',
    gradient: 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(244,63,94,0.06))',
    color: '#f59e0b',
  },
  Art: {
    dot: '#ec4899',
    gradient: 'linear-gradient(135deg, rgba(236,72,153,0.12), rgba(139,92,246,0.06))',
    color: '#ec4899',
  },
}

const SUBJECT_ICONS: Record<string, string> = {
  Mathematics: 'ph:calculator',
  Math: 'ph:calculator',
  Science: 'ph:atom',
  Biology: 'ph:dna',
  Chemistry: 'ph:flask',
  History: 'ph:book-open',
  English: 'ph:pen-nib',
  Filipino: 'ph:book-bookmark',
  Art: 'ph:palette',
}

export function getSubjectIcon(subject: string): string {
  return SUBJECT_ICONS[subject] ?? 'ph:book-open'
}

const DEFAULT_SUBJECT_COLOR = SUBJECT_COLORS.Mathematics

export function getSubjectColor(subject: string) {
  return SUBJECT_COLORS[subject] ?? DEFAULT_SUBJECT_COLOR
}

export function getAssignmentDisplayStatus(assignment: Assignment): AssignmentDisplayStatus {
  if (assignment.status === 'graded') return 'graded'
  if (assignment.status === 'submitted') return 'submitted'
  if (
    (assignment.status === 'assigned' || assignment.status === 'returned') &&
    new Date(assignment.dueDate) < new Date()
  ) {
    return 'overdue'
  }
  if (assignment.status === 'returned') return 'returned'
  return 'pending'
}

/** Prefer structured score/maxScore; fall back to legacy grade string. */
export function getAssignmentGradePercent(assignment: Assignment): number | null {
  if (
    typeof assignment.score === 'number' &&
    typeof assignment.maxScore === 'number' &&
    assignment.maxScore > 0
  ) {
    return Math.round((assignment.score / assignment.maxScore) * 100)
  }
  return parseGradeDisplay(assignment.grade).percent
}

export function formatAssignmentScore(assignment: Assignment): string | null {
  if (typeof assignment.score === 'number' && typeof assignment.maxScore === 'number') {
    return `${assignment.score}/${assignment.maxScore}`
  }
  return assignment.grade
}

export function daysUntilDue(dueDate: string): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const due = new Date(dueDate)
  due.setHours(0, 0, 0, 0)
  return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

export function formatAssignmentDueDate(dueDate: string): string {
  return new Date(dueDate).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatSubmittedAt(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  return `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
}

export function countAssignmentsByDisplayStatus(assignments: Assignment[]) {
  return assignments.reduce(
    (counts, assignment) => {
      const status = getAssignmentDisplayStatus(assignment)
      counts[status] += 1
      return counts
    },
    { overdue: 0, pending: 0, returned: 0, submitted: 0, graded: 0 },
  )
}

export function isActiveAssignment(assignment: Assignment): boolean {
  return assignment.status !== 'graded'
}

export function matchesAssignmentTab(assignment: Assignment, tab: AssignmentTab): boolean {
  if (tab === 'all') return true
  if (tab === 'completed') return assignment.status === 'graded'
  return isActiveAssignment(assignment)
}

export interface ParsedGrade {
  score: number | null
  max: number | null
  percent: number | null
  letter: string | null
}

export function parseGradeDisplay(grade: string | null): ParsedGrade {
  if (!grade) return { score: null, max: null, percent: null, letter: null }

  const slashMatch = grade.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/)
  if (slashMatch) {
    const score = Number(slashMatch[1])
    const max = Number(slashMatch[2])
    return {
      score,
      max,
      percent: max > 0 ? Math.round((score / max) * 100) : null,
      letter: null,
    }
  }

  const numeric = Number(grade)
  if (!Number.isNaN(numeric)) {
    return { score: numeric, max: 100, percent: Math.round(numeric), letter: null }
  }

  return { score: null, max: null, percent: null, letter: grade }
}

export function gradeColor(percent: number | null): string {
  if (percent === null) return 'var(--text-muted)'
  if (percent >= 90) return 'var(--assign-grade-a)'
  if (percent >= 75) return 'var(--assign-grade-b)'
  if (percent >= 60) return 'var(--assign-grade-c)'
  return 'var(--assign-grade-d)'
}

export function gradeLetter(percent: number | null): string {
  if (percent === null) return '—'
  if (percent >= 90) return 'A'
  if (percent >= 80) return 'B+'
  if (percent >= 75) return 'B'
  if (percent >= 70) return 'C+'
  if (percent >= 60) return 'C'
  if (percent >= 50) return 'D'
  return 'F'
}

export interface AssignmentFilters {
  search: string
  subject: string
  status: AssignmentDisplayStatus | ''
  tutor: string
}

export function filterAssignments(
  assignments: Assignment[],
  filters: AssignmentFilters,
  tab: AssignmentTab,
): Assignment[] {
  const search = filters.search.trim().toLowerCase()

  return assignments.filter((assignment) => {
    if (!matchesAssignmentTab(assignment, tab)) return false

    const displayStatus = getAssignmentDisplayStatus(assignment)
    const haystack =
      `${assignment.title} ${assignment.subject} ${assignment.tutorName} ${assignment.studentName}`.toLowerCase()

    if (search && !haystack.includes(search)) return false
    if (filters.subject && assignment.subject !== filters.subject) return false
    if (filters.status && displayStatus !== filters.status) return false
    if (filters.tutor && assignment.tutorName !== filters.tutor) return false
    return true
  })
}

export function getUniqueTutors(assignments: Assignment[]): string[] {
  return [...new Set(assignments.map((a) => a.tutorName))].sort((a, b) => a.localeCompare(b))
}

export function getUniqueSubjects(assignments: Assignment[]): string[] {
  return [...new Set(assignments.map((a) => a.subject))].sort((a, b) => a.localeCompare(b))
}

export function canSubmitAssignment(
  assignment: Assignment,
  role: 'student' | 'parent',
): boolean {
  return (
    role === 'student' &&
    (assignment.status === 'assigned' || assignment.status === 'returned')
  )
}

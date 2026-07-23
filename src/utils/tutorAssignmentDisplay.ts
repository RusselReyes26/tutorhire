import type { Assignment, AssignmentStatus } from '@/types/assignment'

export type TutorAssignmentTab = 'all' | 'pending' | 'submitted' | 'graded'
export type TutorGroupStatus = 'pending' | 'submitted' | 'graded'

export interface AssignmentGroup {
  key: string
  title: string
  description: string
  subject: string
  dueDate: string
  points: number
  items: Assignment[]
}

export function getEffectiveAssignmentStatus(assignment: Assignment): AssignmentStatus {
  if (assignment.status === 'graded') return 'graded'
  if (assignment.status === 'returned') return 'returned'
  if (assignment.status === 'submitted') return 'submitted'
  // Legacy docs may have a grade string without status=graded
  if (assignment.grade) return 'graded'
  return assignment.status
}

export function isAssignmentGraded(assignment: Assignment): boolean {
  return getEffectiveAssignmentStatus(assignment) === 'graded'
}

export function isAssignmentSubmitted(assignment: Assignment): boolean {
  return getEffectiveAssignmentStatus(assignment) === 'submitted'
}

export function isAssignmentPending(assignment: Assignment): boolean {
  const status = getEffectiveAssignmentStatus(assignment)
  return status === 'assigned' || status === 'returned'
}

export function isAssignmentReturned(assignment: Assignment): boolean {
  return getEffectiveAssignmentStatus(assignment) === 'returned'
}

export function getAssignmentGroupKey(assignment: Assignment): string {
  const day = assignment.dueDate.slice(0, 10)
  return `${assignment.title.trim().toLowerCase()}|${assignment.subject}|${day}`
}

export function groupTutorAssignments(assignments: Assignment[]): AssignmentGroup[] {
  const map = new Map<string, AssignmentGroup>()

  for (const assignment of assignments) {
    const key = getAssignmentGroupKey(assignment)
    const existing = map.get(key)
    if (existing) {
      existing.items.push(assignment)
    } else {
      map.set(key, {
        key,
        title: assignment.title,
        description: assignment.description,
        subject: assignment.subject,
        dueDate: assignment.dueDate,
        points: assignment.points,
        items: [assignment],
      })
    }
  }

  return [...map.values()]
    .map((group) => ({
      ...group,
      items: [...group.items].sort((a, b) => a.studentName.localeCompare(b.studentName)),
    }))
    .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime())
}

export function getGroupStatus(group: AssignmentGroup): TutorGroupStatus {
  const statuses = group.items.map(getEffectiveAssignmentStatus)
  if (statuses.every((status) => status === 'graded')) return 'graded'
  if (statuses.some((status) => status === 'submitted' || status === 'graded')) return 'submitted'
  return 'pending'
}

export function getGroupSubmittedCount(group: AssignmentGroup): number {
  return group.items.filter(
    (item) =>
      getEffectiveAssignmentStatus(item) === 'submitted' ||
      getEffectiveAssignmentStatus(item) === 'graded',
  ).length
}

export function matchesTutorTab(group: AssignmentGroup, tab: TutorAssignmentTab): boolean {
  if (tab === 'all') return true
  return group.items.some((item) => {
    const status = getEffectiveAssignmentStatus(item)
    if (tab === 'graded') return status === 'graded'
    if (tab === 'submitted') return status === 'submitted'
    if (tab === 'pending') return status === 'assigned' || status === 'returned'
    return false
  })
}

export function countTutorAssignmentStats(assignments: Assignment[]) {
  const groups = groupTutorAssignments(assignments)
  return groups.reduce(
    (counts, group) => {
      counts.total += 1
      const status = getGroupStatus(group)
      if (status === 'graded') counts.graded += 1
      else if (status === 'submitted') counts.submitted += 1
      else counts.pending += 1
      return counts
    },
    { total: 0, pending: 0, submitted: 0, graded: 0 },
  )
}

export function countTutorTabGroups(groups: AssignmentGroup[], tab: TutorAssignmentTab): number {
  if (tab === 'all') return groups.length
  return groups.filter((group) => matchesTutorTab(group, tab)).length
}

export function getSubjectIcon(subject: string): string {
  switch (subject) {
    case 'Mathematics':
      return 'ph:calculator-fill'
    case 'Science':
      return 'ph:flask-fill'
    case 'English':
      return 'ph:book-text-fill'
    case 'Filipino':
      return 'ph:book-open-fill'
    default:
      return 'ph:notebook-fill'
  }
}

export function getGradeTagClass(grade: string | null): 'a' | 'b' | 'c' | 'd' {
  if (!grade) return 'c'
  const slash = grade.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/)
  if (slash) {
    const score = Number(slash[1])
    const max = Number(slash[2])
    const percent = max > 0 ? (score / max) * 100 : 0
    if (percent >= 90) return 'a'
    if (percent >= 75) return 'b'
    return 'c'
  }
  const numeric = Number(grade)
  if (!Number.isNaN(numeric)) {
    if (numeric >= 90) return 'a'
    if (numeric >= 75) return 'b'
    if (numeric >= 60) return 'c'
    return 'd'
  }
  const letter = grade.trim().toUpperCase()
  if (letter.startsWith('A')) return 'a'
  if (letter.startsWith('B')) return 'b'
  if (letter.startsWith('C')) return 'c'
  return 'd'
}

export function formatGroupGradedDate(group: AssignmentGroup): string {
  const graded = group.items
    .filter((item) => isAssignmentGraded(item))
    .map((item) => new Date(item.updatedAt))
    .sort((a, b) => b.getTime() - a.getTime())[0]
  if (!graded) return ''
  return graded.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function findAssignmentNeedingGrade(group: AssignmentGroup): Assignment | null {
  return group.items.find((item) => isAssignmentSubmitted(item)) ?? null
}

export function findPrimaryAssignment(group: AssignmentGroup): Assignment {
  return (
    findAssignmentNeedingGrade(group) ??
    group.items.find((item) => isAssignmentPending(item)) ??
    group.items[0]
  )
}

export function isAssignmentOverdue(assignment: Assignment): boolean {
  return isAssignmentPending(assignment) && new Date(assignment.dueDate).getTime() < Date.now()
}

export function groupHasOverdue(group: AssignmentGroup): boolean {
  return group.items.some(isAssignmentOverdue)
}

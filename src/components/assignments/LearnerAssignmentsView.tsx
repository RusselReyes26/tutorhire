import { Icon } from '@iconify/react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AssignmentDetailModal } from '@/components/assignments/AssignmentDetailModal'
import { AssignmentSubmitModal } from '@/components/assignments/AssignmentSubmitModal'
import { AssignmentSummaryStats } from '@/components/assignments/AssignmentSummaryStats'
import { ElevatedAssignmentCard } from '@/components/assignments/ElevatedAssignmentCard'
import { TutorHireRobot } from '@/components/tutorial/TutorHireRobot'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import type { Assignment } from '@/types/assignment'
import type { UiVariant } from '@/types/ui'
import { shellPrefix } from '@/types/ui'
import {
  canSubmitAssignment,
  filterAssignments,
  getUniqueSubjects,
  getUniqueTutors,
  isActiveAssignment,
  type AssignmentDisplayStatus,
  type AssignmentFilters,
  type AssignmentTab,
} from '@/utils/assignmentDisplay'

const DEFAULT_FILTERS: AssignmentFilters = {
  search: '',
  subject: '',
  status: '',
  tutor: '',
}

interface LearnerAssignmentsViewProps {
  assignments: Assignment[]
  loading: boolean
  error: string
  uiVariant: Extract<UiVariant, 'student' | 'parent'>
  dashboardPath: string
  detailPathFor: (assignmentId: string) => string
  subtitleFor: (assignment: Assignment) => string
  role: 'student' | 'parent'
  studentUid?: string
  onAssignmentUpdated?: (assignment: Assignment) => void
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
}

export function LearnerAssignmentsView({
  assignments,
  loading,
  error,
  uiVariant,
  dashboardPath,
  detailPathFor,
  subtitleFor,
  role,
  studentUid,
  onAssignmentUpdated,
  emptyTitle = 'No assignments found',
  emptyDescription = 'Try adjusting your filters or check back later.',
  emptyAction,
}: LearnerAssignmentsViewProps) {
  const [tab, setTab] = useState<AssignmentTab>('all')
  const [filters, setFilters] = useState<AssignmentFilters>(DEFAULT_FILTERS)
  const [viewAssignment, setViewAssignment] = useState<Assignment | null>(null)
  const [submitAssignment, setSubmitAssignment] = useState<Assignment | null>(null)
  const shell = shellPrefix(uiVariant)!

  // Only subjects that appear on real assignments (tutor-declared work).
  const subjects = useMemo(() => getUniqueSubjects(assignments), [assignments])
  const tutors = useMemo(() => getUniqueTutors(assignments), [assignments])

  const filtered = useMemo(
    () => filterAssignments(assignments, filters, tab),
    [assignments, filters, tab],
  )

  const activeCount = useMemo(
    () => assignments.filter((assignment) => isActiveAssignment(assignment)).length,
    [assignments],
  )
  const completedCount = useMemo(
    () => assignments.filter((assignment) => assignment.status === 'graded').length,
    [assignments],
  )

  function handleAssignmentUpdated(updated: Assignment) {
    onAssignmentUpdated?.(updated)
    if (viewAssignment?.id === updated.id) setViewAssignment(updated)
  }

  return (
    <>
      <div className={`${shell}-page-header assign-page-header`}>
        <div className="assign-page-header-copy">
          <div className="assign-page-breadcrumb">
            <Link to={dashboardPath} className="assign-page-breadcrumb-muted">
              Dashboard
            </Link>
            <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
            <span className="assign-page-breadcrumb-active">Assignments</span>
          </div>

          <h1 className={`${shell}-page-title`}>Assignments</h1>
          <p className="assign-page-subtitle">
            {role === 'parent'
              ? "Track your children's homework, submissions, and tutor feedback"
              : 'Track homework, submit work, and view tutor feedback'}
          </p>
        </div>
        <div className="assign-page-header-robot" aria-hidden>
          <TutorHireRobot className="tutorhire-robot--assignments" />
        </div>
      </div>

      {!loading && !error && <AssignmentSummaryStats assignments={assignments} />}

      <div className="glass-card assign-filters">
        <div className="assign-filter-grid">
          <div>
            <label htmlFor="assign-search" className="assign-field-label">
              Search
            </label>
            <div className="assign-input-wrap">
              <Icon icon="ph:magnifying-glass" width={15} className="assign-input-icon" />
              <input
                id="assign-search"
                type="text"
                className="assign-input with-icon"
                placeholder="Title, subject, tutor..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="assign-subject" className="assign-field-label">
              Subject
            </label>
            <select
              id="assign-subject"
              className="assign-select"
              value={filters.subject}
              onChange={(e) => setFilters({ ...filters, subject: e.target.value })}
            >
              <option value="">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assign-status" className="assign-field-label">
              Status
            </label>
            <select
              id="assign-status"
              className="assign-select"
              value={filters.status}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  status: e.target.value as AssignmentDisplayStatus | '',
                })
              }
            >
              <option value="">All Status</option>
              <option value="overdue">Overdue</option>
              <option value="pending">Pending</option>
              <option value="submitted">Submitted</option>
              <option value="returned">Returned</option>
              <option value="graded">Graded</option>
            </select>
          </div>

          <div>
            <label htmlFor="assign-tutor" className="assign-field-label">
              Tutor
            </label>
            <select
              id="assign-tutor"
              className="assign-select"
              value={filters.tutor}
              onChange={(e) => setFilters({ ...filters, tutor: e.target.value })}
            >
              <option value="">All Tutors</option>
              {tutors.map((tutor) => (
                <option key={tutor} value={tutor}>
                  {tutor}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="assign-tabs" role="tablist" aria-label="Assignment views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'all'}
          className={`assign-tab-btn${tab === 'all' ? ' active' : ''}`}
          onClick={() => setTab('all')}
        >
          <Icon icon="ph:layers" width={15} />
          All
          <span className="assign-tab-count">{assignments.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'active'}
          className={`assign-tab-btn${tab === 'active' ? ' active' : ''}`}
          onClick={() => setTab('active')}
        >
          <Icon icon="ph:clock" width={15} />
          Active
          <span className="assign-tab-count">{activeCount}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'completed'}
          className={`assign-tab-btn${tab === 'completed' ? ' active' : ''}`}
          onClick={() => setTab('completed')}
        >
          <Icon icon="ph:check-circle" width={15} />
          Completed
          <span className="assign-tab-count">{completedCount}</span>
        </button>
      </div>

      {loading && <LoadingSpinner label="Loading assignments..." size="sm" variant={uiVariant} />}

      {error && <div className={`${shell}-alert-error`}>{error}</div>}

      {!loading && !error && assignments.length === 0 && (
        <div className="assign-empty">
          <Icon icon="ph:notebook" className="assign-empty-icon" />
          <p className="assign-empty-title">{emptyTitle}</p>
          <p className="assign-empty-desc">{emptyDescription}</p>
          {emptyAction}
        </div>
      )}

      {!loading && !error && assignments.length > 0 && filtered.length === 0 && (
        <div className="assign-empty">
          <Icon icon="ph:notebook" className="assign-empty-icon" />
          <p className="assign-empty-title">No assignments found</p>
          <p className="assign-empty-desc">{emptyDescription}</p>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="assign-grid">
          {filtered.map((assignment) => (
            <ElevatedAssignmentCard
              key={assignment.id}
              assignment={assignment}
              subtitle={subtitleFor(assignment)}
              role={role}
              onView={() => setViewAssignment(assignment)}
              onSubmit={
                canSubmitAssignment(assignment, role) && studentUid
                  ? () => setSubmitAssignment(assignment)
                  : undefined
              }
            />
          ))}
        </div>
      )}

      <AssignmentDetailModal
        assignment={viewAssignment}
        role={role}
        onClose={() => setViewAssignment(null)}
        fullPagePath={viewAssignment ? detailPathFor(viewAssignment.id) : undefined}
      />

      {studentUid && (
        <AssignmentSubmitModal
          assignment={submitAssignment}
          studentUid={studentUid}
          onClose={() => setSubmitAssignment(null)}
          onSubmitted={handleAssignmentUpdated}
        />
      )}
    </>
  )
}

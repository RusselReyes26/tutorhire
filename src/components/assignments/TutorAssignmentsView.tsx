import { Icon } from '@iconify/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { TutorAssignmentGroupCard } from '@/components/assignments/TutorAssignmentGroupCard'
import { TutorAssignmentSummaryStats } from '@/components/assignments/TutorAssignmentSummaryStats'
import { UnverifiedTutorBanner } from '@/components/UnverifiedTutorBanner'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { SUBJECTS } from '@/constants/tutors'
import { useTutorShell } from '@/context/TutorShellContext'
import type { StudentOption } from '@/services/assignments'
import type { Assignment } from '@/types/assignment'
import type { TutorProfile } from '@/types/tutor'
import { isTutorVerified } from '@/utils/verification'
import {
  countTutorTabGroups,
  groupTutorAssignments,
  matchesTutorTab,
  type TutorAssignmentTab,
} from '@/utils/tutorAssignmentDisplay'

const TABS: { id: TutorAssignmentTab; label: string; icon: string }[] = [
  { id: 'all', label: 'All', icon: 'ph:notebook' },
  { id: 'pending', label: 'Pending', icon: 'ph:clock' },
  { id: 'submitted', label: 'Submitted', icon: 'ph:paper-plane-tilt' },
  { id: 'graded', label: 'Graded', icon: 'ph:check-circle' },
]

interface TutorAssignmentsViewProps {
  assignments: Assignment[]
  students: StudentOption[]
  loading: boolean
  error: string
  tutorProfile: TutorProfile | null
  creating: boolean
  onCreate: (input: {
    title: string
    description: string
    subject: string
    dueDate: string
    points: number
    studentIds: string[]
  }) => Promise<void>
}

export function TutorAssignmentsView({
  assignments,
  students,
  loading,
  error,
  tutorProfile,
  creating,
  onCreate,
}: TutorAssignmentsViewProps) {
  const { showToast } = useTutorShell()
  const [tab, setTab] = useState<TutorAssignmentTab>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [subject, setSubject] = useState<string>(SUBJECTS[0])
  const [dueDate, setDueDate] = useState('')
  const [points, setPoints] = useState('100')
  const [studentId, setStudentId] = useState('')

  const verified = tutorProfile ? isTutorVerified(tutorProfile) : false
  const groups = useMemo(() => groupTutorAssignments(assignments), [assignments])
  const filteredGroups = useMemo(
    () => groups.filter((group) => matchesTutorTab(group, tab)),
    [groups, tab],
  )

  const tabCounts = useMemo(
    () =>
      TABS.reduce(
        (acc, item) => {
          acc[item.id] = countTutorTabGroups(groups, item.id)
          return acc
        },
        {} as Record<TutorAssignmentTab, number>,
      ),
    [groups],
  )

  function resetForm() {
    setTitle('')
    setDescription('')
    setSubject(SUBJECTS[0])
    setDueDate('')
    setPoints('100')
    setStudentId(students[0]?.uid ?? '')
  }

  function toggleCreate() {
    setCreateOpen((open) => {
      if (!open && students[0] && !studentId) setStudentId(students[0].uid)
      return !open
    })
  }

  async function handlePublish() {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      showToast('Please enter an assignment title', 'ph:warning-circle')
      return
    }
    if (!subject) {
      showToast('Please select a subject', 'ph:warning-circle')
      return
    }
    if (!dueDate) {
      showToast('Please choose a due date', 'ph:warning-circle')
      return
    }

    const parsedPoints = Number(points)
    if (!Number.isFinite(parsedPoints) || parsedPoints <= 0) {
      showToast('Points must be a positive number', 'ph:warning-circle')
      return
    }

    const targetIds =
      studentId === 'all' ? students.map((student) => student.uid) : studentId ? [studentId] : []

    if (targetIds.length === 0) {
      showToast('Select at least one student', 'ph:warning-circle')
      return
    }

    try {
      await onCreate({
        title: trimmedTitle,
        description: description.trim(),
        subject,
        dueDate: new Date(dueDate).toISOString(),
        points: parsedPoints,
        studentIds: targetIds,
      })
      showToast(
        targetIds.length > 1
          ? `Assignment published to ${targetIds.length} students`
          : 'Assignment published successfully',
        'ph:check-circle-fill',
      )
      resetForm()
      setCreateOpen(false)
    } catch {
      /* parent surfaces error */
    }
  }

  return (
    <div className="tutor-assignments-scope">
      <div className="tutor-asgn-page-header">
        <div>
          <div className="tutor-asgn-breadcrumb">
            <Link to="/tutor" className="tutor-asgn-breadcrumb-muted">
              Dashboard
            </Link>
            <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
            <span className="tutor-asgn-breadcrumb-active">Assignments</span>
          </div>
          <h1 className="tutor-asgn-page-title">Assignments</h1>
          <p className="tutor-asgn-page-subtitle">Create and grade student assignments</p>
        </div>
        <button
          type="button"
          className={`btn-primary tutor-asgn-new-btn${createOpen ? ' is-cancel' : ''}`}
          onClick={toggleCreate}
          disabled={!verified || students.length === 0}
        >
          <Icon icon={createOpen ? 'ph:x' : 'ph:plus'} width={14} />
          {createOpen ? 'Cancel' : 'New Assignment'}
        </button>
      </div>

      <UnverifiedTutorBanner tutor={tutorProfile} variant="tutor" />

      {students.length === 0 && !loading && verified && (
        <div className="tutor-asgn-notice">
          You need at least one <strong>confirmed</strong> appointment with a student before you can
          assign work. Confirm a booking first in Appointments.
        </div>
      )}

      {error && <div className="tutor-alert-error">{error}</div>}

      <TutorAssignmentSummaryStats assignments={assignments} />

      <div className={`tutor-create-panel${createOpen ? ' open' : ' closed'}`}>
        <div className="tutor-create-panel-head">
          <span className="tutor-create-panel-title">
            <Icon icon="ph:plus-circle-fill" style={{ color: '#06b6d4', fontSize: 18 }} />
            Create New Assignment
          </span>
          <button type="button" className="tutor-create-panel-close" onClick={toggleCreate} aria-label="Close">
            <Icon icon="ph:x" width={18} />
          </button>
        </div>
        <div className="tutor-create-panel-body">
          <div className="tutor-create-grid tutor-create-grid--2">
            <div>
              <label className="tutor-create-label" htmlFor="tutor-asgn-title">
                Assignment Title
              </label>
              <input
                id="tutor-asgn-title"
                className="tutor-create-input"
                placeholder="e.g. Chapter 7 Practice Problems"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="tutor-create-label" htmlFor="tutor-asgn-subject">
                Subject
              </label>
              <select
                id="tutor-asgn-subject"
                className="tutor-create-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {SUBJECTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="tutor-create-field">
            <label className="tutor-create-label" htmlFor="tutor-asgn-desc">
              Description
            </label>
            <textarea
              id="tutor-asgn-desc"
              className="tutor-create-input"
              rows={3}
              placeholder="Describe the assignment instructions, requirements, and any resources..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="tutor-create-grid tutor-create-grid--3">
            <div>
              <label className="tutor-create-label" htmlFor="tutor-asgn-due">
                Due Date
              </label>
              <input
                id="tutor-asgn-due"
                type="datetime-local"
                className="tutor-create-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div>
              <label className="tutor-create-label" htmlFor="tutor-asgn-student">
                Assign To
              </label>
              <select
                id="tutor-asgn-student"
                className="tutor-create-input"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
              >
                <option value="">Select student</option>
                <option value="all">All Students</option>
                {students.map((student) => (
                  <option key={student.uid} value={student.uid}>
                    {student.displayName}
                    {student.grade ? ` · ${student.grade}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="tutor-create-label" htmlFor="tutor-asgn-points">
                Points
              </label>
              <input
                id="tutor-asgn-points"
                type="number"
                min={1}
                className="tutor-create-input"
                placeholder="100"
                value={points}
                onChange={(e) => setPoints(e.target.value)}
              />
            </div>
          </div>

          <div className="tutor-create-actions">
            <button type="button" className="btn-secondary" onClick={toggleCreate}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={creating}
              onClick={() => void handlePublish()}
            >
              <Icon icon="ph:paper-plane-tilt" width={13} />
              {creating ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </div>
      </div>

      <div className="tutor-asgn-tab-bar-wrap">
        <div className="tutor-asgn-tab-bar">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`tutor-asgn-tab-btn${tab === item.id ? ' active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon icon={item.icon} width={14} />
              <span className="tutor-asgn-tab-label">{item.label}</span>
              <span className="tutor-asgn-tab-count">{tabCounts[item.id]}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading assignments..." size="sm" variant="tutor" />
      ) : filteredGroups.length === 0 ? (
        <div className="tutor-asgn-empty">
          <Icon icon="ph:notebook" width={40} style={{ color: 'var(--text-ghost)' }} />
          <div className="tutor-asgn-empty-title">
            {tab === 'all' ? 'No assignments yet' : `No ${tab} assignments`}
          </div>
          <div className="tutor-asgn-empty-desc">
            {tab === 'all'
              ? 'Create your first assignment for a student with a confirmed session.'
              : 'Assignments will appear here when they match this status.'}
          </div>
        </div>
      ) : (
        <div className="tutor-asgn-grid">
          {filteredGroups.map((group) => (
            <TutorAssignmentGroupCard
              key={group.key}
              group={group}
              detailPathFor={(id) => `/tutor/assignments/${id}`}
            />
          ))}
        </div>
      )}
    </div>
  )
}

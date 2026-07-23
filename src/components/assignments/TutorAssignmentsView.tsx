import { Icon } from '@iconify/react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TutorAssignmentGroupCard } from '@/components/assignments/TutorAssignmentGroupCard'
import { TutorAssignmentSummaryStats } from '@/components/assignments/TutorAssignmentSummaryStats'
import { UnverifiedTutorBanner } from '@/components/UnverifiedTutorBanner'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useTutorShell } from '@/context/TutorShellContext'
import type { StudentOption } from '@/services/assignments'
import { isUploadConfigured, uploadAssignmentMaterialFile, validateAssignmentFile } from '@/services/storage'
import type { Assignment } from '@/types/assignment'
import type { TutorProfile } from '@/types/tutor'
import { toDatetimeLocalValue } from '@/utils/scheduling'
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

const TITLE_MIN = 3
const TITLE_MAX = 80
const POINTS_MIN = 1
const POINTS_MAX = 1000

type CreateField = 'title' | 'subject' | 'dueDate' | 'studentId' | 'points' | 'material'
type FieldErrors = Partial<Record<CreateField, string>>

function RequiredMark() {
  return (
    <span className="tutor-create-required" aria-hidden>
      *
    </span>
  )
}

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
    materialFileUrl?: string | null
    materialFileName?: string | null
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
  const [subject, setSubject] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [points, setPoints] = useState('100')
  const [studentId, setStudentId] = useState('')
  const [materialFile, setMaterialFile] = useState<File | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [publishing, setPublishing] = useState(false)
  const publishingLock = useRef(false)

  const verified = tutorProfile ? isTutorVerified(tutorProfile) : false
  const teachableSubjects = useMemo(() => {
    const seen = new Set<string>()
    const list: string[] = []
    for (const raw of tutorProfile?.subjects ?? []) {
      const name = raw.trim()
      const key = name.toLowerCase()
      if (!name || seen.has(key)) continue
      seen.add(key)
      list.push(name)
    }
    return list
  }, [tutorProfile?.subjects])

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

  function clearFieldError(field: CreateField) {
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function validateCreateForm(): FieldErrors {
    const next: FieldErrors = {}
    const trimmedTitle = title.trim()

    if (!trimmedTitle) next.title = 'Title is required.'
    else if (trimmedTitle.length < TITLE_MIN) {
      next.title = `Title must be at least ${TITLE_MIN} characters.`
    } else if (trimmedTitle.length > TITLE_MAX) {
      next.title = `Title must be at most ${TITLE_MAX} characters.`
    }

    if (teachableSubjects.length === 0) {
      next.subject = 'Add subjects on your profile before creating assignments.'
    } else if (!subject) {
      next.subject = 'Subject is required.'
    }

    if (!dueDate) {
      next.dueDate = 'Due date is required.'
    } else {
      const due = new Date(dueDate)
      if (Number.isNaN(due.getTime())) next.dueDate = 'Enter a valid due date.'
      else if (due.getTime() < Date.now()) next.dueDate = 'Due date must be in the future.'
    }

    if (!studentId) next.studentId = 'Select a student.'

    const parsedPoints = Number(points)
    if (!Number.isFinite(parsedPoints) || !Number.isInteger(parsedPoints)) {
      next.points = 'Points must be a whole number.'
    } else if (parsedPoints < POINTS_MIN || parsedPoints > POINTS_MAX) {
      next.points = `Points must be between ${POINTS_MIN} and ${POINTS_MAX}.`
    }

    if (materialFile) {
      const fileError = validateAssignmentFile(materialFile)
      if (fileError) next.material = fileError
    }

    return next
  }

  function resetForm() {
    setTitle('')
    setDescription('')
    setSubject(teachableSubjects[0] ?? '')
    setDueDate('')
    setPoints('100')
    setStudentId(students[0]?.uid ?? '')
    setMaterialFile(null)
    setFieldErrors({})
  }

  function toggleCreate() {
    setCreateOpen((open) => {
      if (!open) {
        if (students[0] && !studentId) setStudentId(students[0].uid)
        if (!subject && teachableSubjects[0]) setSubject(teachableSubjects[0])
        setFieldErrors({})
      }
      return !open
    })
  }

  async function handlePublish() {
    if (creating || publishing || publishingLock.current) return

    const errors = validateCreateForm()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      showToast('Please fix the highlighted fields.', 'ph:warning-circle')
      return
    }

    const targetIds = [
      ...new Set(
        studentId === 'all' ? students.map((student) => student.uid) : studentId ? [studentId] : [],
      ),
    ]
    if (targetIds.length === 0) {
      setFieldErrors({ studentId: 'Select at least one student.' })
      showToast('Select at least one student', 'ph:warning-circle')
      return
    }

    publishingLock.current = true
    setPublishing(true)
    try {
      let materialFileUrl: string | null = null
      let materialFileName: string | null = null
      if (materialFile) {
        if (!isUploadConfigured) {
          setFieldErrors({ material: 'File uploads are not configured.' })
          showToast('File uploads are not configured', 'ph:warning-circle')
          return
        }
        const uploaded = await uploadAssignmentMaterialFile(materialFile)
        materialFileUrl = uploaded.url
        materialFileName = uploaded.fileName
      }

      await onCreate({
        title: title.trim(),
        description: description.trim(),
        subject,
        dueDate: new Date(dueDate).toISOString(),
        points: Number(points),
        studentIds: targetIds,
        materialFileUrl,
        materialFileName,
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
    } finally {
      publishingLock.current = false
      setPublishing(false)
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
                <RequiredMark />
              </label>
              <input
                id="tutor-asgn-title"
                className={`tutor-create-input${fieldErrors.title ? ' is-invalid' : ''}`}
                placeholder="e.g. Chapter 7 Practice Problems"
                value={title}
                maxLength={TITLE_MAX}
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? 'tutor-asgn-title-error' : undefined}
                onChange={(e) => {
                  setTitle(e.target.value)
                  clearFieldError('title')
                }}
              />
              {fieldErrors.title ? (
                <p id="tutor-asgn-title-error" className="tutor-create-field-error" role="alert">
                  {fieldErrors.title}
                </p>
              ) : null}
            </div>
            <div>
              <label className="tutor-create-label" htmlFor="tutor-asgn-subject">
                Subject
                <RequiredMark />
              </label>
              <select
                id="tutor-asgn-subject"
                className={`tutor-create-input${fieldErrors.subject ? ' is-invalid' : ''}`}
                value={subject}
                disabled={teachableSubjects.length === 0}
                aria-invalid={Boolean(fieldErrors.subject)}
                aria-describedby={fieldErrors.subject ? 'tutor-asgn-subject-error' : undefined}
                onChange={(e) => {
                  setSubject(e.target.value)
                  clearFieldError('subject')
                }}
              >
                {teachableSubjects.length === 0 ? (
                  <option value="">Add subjects on your profile first</option>
                ) : (
                  teachableSubjects.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))
                )}
              </select>
              {fieldErrors.subject ? (
                <p id="tutor-asgn-subject-error" className="tutor-create-field-error" role="alert">
                  {fieldErrors.subject}
                </p>
              ) : null}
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
                <RequiredMark />
              </label>
              <input
                id="tutor-asgn-due"
                type="datetime-local"
                className={`tutor-create-input${fieldErrors.dueDate ? ' is-invalid' : ''}`}
                value={dueDate}
                min={toDatetimeLocalValue(new Date())}
                aria-invalid={Boolean(fieldErrors.dueDate)}
                aria-describedby={fieldErrors.dueDate ? 'tutor-asgn-due-error' : undefined}
                onChange={(e) => {
                  setDueDate(e.target.value)
                  clearFieldError('dueDate')
                }}
              />
              {fieldErrors.dueDate ? (
                <p id="tutor-asgn-due-error" className="tutor-create-field-error" role="alert">
                  {fieldErrors.dueDate}
                </p>
              ) : null}
            </div>
            <div>
              <label className="tutor-create-label" htmlFor="tutor-asgn-student">
                Assign To
                <RequiredMark />
              </label>
              <select
                id="tutor-asgn-student"
                className={`tutor-create-input${fieldErrors.studentId ? ' is-invalid' : ''}`}
                value={studentId}
                aria-invalid={Boolean(fieldErrors.studentId)}
                aria-describedby={fieldErrors.studentId ? 'tutor-asgn-student-error' : undefined}
                onChange={(e) => {
                  setStudentId(e.target.value)
                  clearFieldError('studentId')
                }}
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
              {fieldErrors.studentId ? (
                <p id="tutor-asgn-student-error" className="tutor-create-field-error" role="alert">
                  {fieldErrors.studentId}
                </p>
              ) : null}
            </div>
            <div>
              <label className="tutor-create-label" htmlFor="tutor-asgn-points">
                Points
              </label>
              <input
                id="tutor-asgn-points"
                type="number"
                min={POINTS_MIN}
                max={POINTS_MAX}
                step={1}
                className={`tutor-create-input${fieldErrors.points ? ' is-invalid' : ''}`}
                placeholder="100"
                value={points}
                aria-invalid={Boolean(fieldErrors.points)}
                aria-describedby={fieldErrors.points ? 'tutor-asgn-points-error' : undefined}
                onChange={(e) => {
                  setPoints(e.target.value)
                  clearFieldError('points')
                }}
              />
              {fieldErrors.points ? (
                <p id="tutor-asgn-points-error" className="tutor-create-field-error" role="alert">
                  {fieldErrors.points}
                </p>
              ) : null}
            </div>
          </div>

          <div className="tutor-create-field">
            <label className="tutor-create-label" htmlFor="tutor-asgn-material">
              Attachment (optional)
            </label>
            <input
              id="tutor-asgn-material"
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,text/plain"
              className={`tutor-create-input${fieldErrors.material ? ' is-invalid' : ''}`}
              aria-invalid={Boolean(fieldErrors.material)}
              aria-describedby={fieldErrors.material ? 'tutor-asgn-material-error' : 'tutor-asgn-material-hint'}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null
                if (!file) {
                  setMaterialFile(null)
                  clearFieldError('material')
                  return
                }
                const fileError = validateAssignmentFile(file)
                if (fileError) {
                  setMaterialFile(null)
                  e.target.value = ''
                  setFieldErrors((current) => ({ ...current, material: fileError }))
                  return
                }
                setMaterialFile(file)
                clearFieldError('material')
              }}
            />
            {fieldErrors.material ? (
              <p id="tutor-asgn-material-error" className="tutor-create-field-error" role="alert">
                {fieldErrors.material}
              </p>
            ) : (
              <p id="tutor-asgn-material-hint" className="tutor-create-hint">
                Optional handout for students (PDF, Word, JPG, PNG, or TXT — max 10MB)
                {materialFile ? ` · Selected: ${materialFile.name}` : ''}
              </p>
            )}
          </div>

          <div className="tutor-create-actions">
            <button type="button" className="btn-secondary" onClick={toggleCreate}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={creating || publishing}
              onClick={() => void handlePublish()}
            >
              <Icon icon="ph:paper-plane-tilt" width={13} />
              {creating || publishing ? 'Publishing...' : 'Publish'}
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

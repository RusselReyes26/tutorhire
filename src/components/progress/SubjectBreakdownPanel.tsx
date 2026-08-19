import { Icon } from '@iconify/react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { ProgressRing } from '@/components/progress/ProgressRing'
import { usePortalShellTheme } from '@/hooks/usePortalShellTheme'
import {
  gradeColor,
  gradeLetter,
  type SubjectProgress,
} from '@/utils/progressData'
import { getSubjectIcon } from '@/utils/tutorProfileDisplay'

const SUBJECT_PREVIEW_LIMIT = 4

type SortMode = 'name' | 'completion-desc' | 'completion-asc' | 'avg-desc' | 'avg-asc'

function completionColor(pct: number): string {
  if (pct >= 80) return '#10b981'
  if (pct >= 60) return '#06b6d4'
  if (pct >= 40) return '#f59e0b'
  return '#f43f5e'
}

function scoreBarColor(score: number): string {
  if (score >= 75) return 'var(--success-text, #10b981)'
  if (score >= 60) return 'var(--warning-text, #f59e0b)'
  return 'var(--danger-text, #f43f5e)'
}

function sortSubjects(subjects: SubjectProgress[], mode: SortMode): SubjectProgress[] {
  const arr = subjects.slice()
  switch (mode) {
    case 'completion-desc':
      return arr.sort((a, b) => b.pct - a.pct || a.name.localeCompare(b.name))
    case 'completion-asc':
      return arr.sort((a, b) => a.pct - b.pct || a.name.localeCompare(b.name))
    case 'avg-desc':
      return arr.sort(
        (a, b) => (b.grade ?? -1) - (a.grade ?? -1) || a.name.localeCompare(b.name),
      )
    case 'avg-asc':
      return arr.sort(
        (a, b) => (a.grade ?? 999) - (b.grade ?? 999) || a.name.localeCompare(b.name),
      )
    default:
      return arr.sort((a, b) => a.name.localeCompare(b.name))
  }
}

function subjectCounts(subject: SubjectProgress) {
  const highScoreCount = subject.mastered.filter((t) => !t.endsWith('sessions completed')).length
  const assignmentCount = subject.topics.filter((t) => !t.endsWith('sessions completed')).length
  return { highScoreCount, assignmentCount }
}

function assignmentsHref(pathname: string): string {
  if (pathname.startsWith('/parent')) return '/parent/assignments'
  return '/student/assignments'
}

function portalShellClass(): string {
  if (document.querySelector('.parent-shell')) return 'parent-shell'
  return 'student-shell'
}

function SubjectProgressCard({
  subject,
  animate,
  delay = 600,
}: {
  subject: SubjectProgress
  animate: boolean
  delay?: number
}) {
  const [barWidth, setBarWidth] = useState('0%')
  const navigate = useNavigate()
  const location = useLocation()
  const { highScoreCount, assignmentCount } = subjectCounts(subject)
  const ringColor = completionColor(subject.pct)
  const avgColor = subject.grade !== null ? gradeColor(subject.grade) : undefined

  useEffect(() => {
    if (!animate) return
    const t = setTimeout(() => setBarWidth(`${subject.pct}%`), delay)
    return () => clearTimeout(t)
  }, [animate, subject.pct, delay])

  const metaParts = [
    subject.tutorName,
    `${subject.sessions} sess · ${subject.hrs}hrs`,
  ].filter(Boolean)

  return (
    <div
      className="progress-subject-item progress-subject-item--elevated"
      style={{ ['--subject-accent' as string]: subject.color }}
    >
      <div className="progress-subject-head">
        <span
          className="progress-subject-icon"
          style={{
            color: subject.color,
            background: `color-mix(in srgb, ${subject.color} 14%, transparent)`,
          }}
        >
          <Icon icon={getSubjectIcon(subject.name)} width={16} />
        </span>
        <div className="progress-subject-copy">
          <div className="progress-subject-name">{subject.name}</div>
          <div className="progress-subject-meta">{metaParts.join(' · ')}</div>
        </div>
        <ProgressRing
          percent={subject.pct}
          size={40}
          strokeWidth={4}
          color={ringColor}
          delay={delay}
          living={false}
          label={
            <span className="progress-subject-pct-label" style={{ color: ringColor }}>
              {subject.pct}%
            </span>
          }
        />
      </div>
      <div className="progress-bar-track">
        <div
          className="progress-bar-fill"
          style={{ width: barWidth, background: subject.gradient }}
        />
      </div>
      <div className="progress-subject-foot">
        <span className="progress-subject-topics">
          {assignmentCount > 0
            ? `${highScoreCount}/${assignmentCount} scored ≥75%`
            : subject.grade !== null
              ? `Avg ${subject.grade}%`
              : 'No assignments yet'}
          {subject.grade !== null && assignmentCount > 0 ? (
            <span style={{ color: avgColor }}> · Avg {subject.grade}%</span>
          ) : null}
        </span>
        <button
          type="button"
          className="progress-subject-link"
          onClick={() => navigate(assignmentsHref(location.pathname))}
        >
          Assignments
        </button>
      </div>
    </div>
  )
}

function SubjectRichCard({
  subject,
  animate,
  delay,
  index,
  onOpenAssignments,
}: {
  subject: SubjectProgress
  animate: boolean
  delay: number
  index: number
  onOpenAssignments: () => void
}) {
  const [tierWidth, setTierWidth] = useState('0%')
  const { highScoreCount, assignmentCount } = subjectCounts(subject)
  const ringColor = completionColor(subject.pct)
  const avg = subject.grade
  const avgColor = avg !== null ? gradeColor(avg) : 'var(--text-ghost)'
  const letter = avg !== null ? gradeLetter(avg) : '—'
  const highRatio =
    assignmentCount > 0 ? Math.round((highScoreCount / assignmentCount) * 100) : 0

  useEffect(() => {
    if (!animate || avg === null) {
      setTierWidth('0%')
      return
    }
    const t = setTimeout(() => setTierWidth(`${avg}%`), delay)
    return () => clearTimeout(t)
  }, [animate, avg, delay])

  const metaLine = [
    subject.tutorName,
    `${subject.sessions} session${subject.sessions === 1 ? '' : 's'}`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <article
      className="sb-card"
      style={
        {
          ['--subject-accent' as string]: subject.color,
          ['--row-delay' as string]: `${60 + index * 40}ms`,
        } as CSSProperties
      }
    >
      <div className="sb-card__accent" style={{ background: subject.color }} />
      <div className="sb-card__body">
        <div className="sb-card__top">
          <div className="sb-card__identity">
            <span
              className="sb-card__icon"
              style={{
                color: subject.color,
                background: `color-mix(in srgb, ${subject.color} 12%, transparent)`,
              }}
            >
              <Icon icon={getSubjectIcon(subject.name)} width={18} />
            </span>
            <div className="sb-card__titles">
              <h3 className="sb-card__name">{subject.name}</h3>
              <p className="sb-card__meta">{metaLine || `${subject.hrs}hrs logged`}</p>
            </div>
          </div>
          <div className="sb-card__ring">
            <ProgressRing
              percent={subject.pct}
              size={64}
              strokeWidth={5}
              color={ringColor}
              delay={delay}
              living={false}
              label={
                <span className="sb-card__ring-label">
                  <span className="sb-card__ring-pct" style={{ color: ringColor }}>
                    {subject.pct}%
                  </span>
                  <span className="sb-card__ring-done">done</span>
                </span>
              }
            />
          </div>
        </div>

        <div className="sb-card__pills">
          <span className="sb-pill">
            <span className="sb-pill__key">AVG</span>
            <span className="sb-pill__val" style={{ color: avgColor }}>
              {avg !== null ? `${avg}%` : '—'}
            </span>
          </span>
          <span className="sb-pill">
            <span className="sb-pill__key">
              {assignmentCount > 0 ? `${highScoreCount}/${assignmentCount}` : '0/0'}
            </span>
            <span
              className="sb-pill__val"
              style={{
                color:
                  highScoreCount > 0 ? completionColor(highRatio) : 'var(--text-ghost)',
              }}
            >
              ≥75%
            </span>
          </span>
        </div>

        <div className="sb-card__grade">
          <div className="sb-card__grade-head">
            <span className="sb-card__section-label">Grade</span>
            <span className="sb-card__letter" style={{ color: avgColor }}>
              {letter}
            </span>
          </div>
          <div className="sb-tier">
            <div
              className="sb-tier__fill"
              style={{
                width: tierWidth,
                background:
                  avg !== null
                    ? `linear-gradient(90deg, ${avgColor}, color-mix(in srgb, ${avgColor} 55%, transparent))`
                    : undefined,
              }}
            />
            <span className="sb-tier__marker" style={{ left: '75%' }} />
          </div>
          <div className="sb-tier__labels">
            <span>0</span>
            <span>75</span>
            <span>100</span>
          </div>
        </div>

        <div className="sb-card__scores">
          <div className="sb-card__section-label">Assignments</div>
          {subject.assignmentScores.length > 0 ? (
            subject.assignmentScores.map((score, j) => (
              <div key={`${subject.name}-score-${j}`} className="sb-score-row">
                <span className="sb-score-row__idx">{j + 1}</span>
                <div className="sb-score-row__track">
                  <div
                    className="sb-score-row__fill"
                    style={{
                      width: `${Math.min(100, Math.max(0, score))}%`,
                      background: scoreBarColor(score),
                    }}
                  />
                </div>
                <span className="sb-score-row__val" style={{ color: scoreBarColor(score) }}>
                  {score}
                </span>
              </div>
            ))
          ) : (
            <p className="sb-card__empty-scores">No graded assignments yet</p>
          )}
        </div>

        <div className="sb-card__actions">
          <button type="button" className="sb-action sb-action--grow" onClick={onOpenAssignments}>
            <Icon icon="ph:file-text" width={12} />
            Assignments
          </button>
          <button
            type="button"
            className="sb-action"
            onClick={onOpenAssignments}
            aria-label={`View ${subject.name} assignments`}
          >
            <Icon icon="ph:eye" width={12} />
          </button>
        </div>
      </div>
    </article>
  )
}

function SubjectBreakdownModal({
  subjects,
  open,
  onClose,
  animate,
  assignmentsPath,
}: {
  subjects: SubjectProgress[]
  open: boolean
  onClose: () => void
  animate: boolean
  assignmentsPath: string
}) {
  const theme = usePortalShellTheme(open)
  const navigate = useNavigate()
  const [sortMode, setSortMode] = useState<SortMode>('name')
  const [shellClass, setShellClass] = useState('student-shell')
  const sorted = useMemo(() => sortSubjects(subjects, sortMode), [subjects, sortMode])

  useEffect(() => {
    if (open) setShellClass(portalShellClass())
  }, [open])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (open) setSortMode('name')
  }, [open])

  if (!open) return null

  function openAssignments() {
    onClose()
    navigate(assignmentsPath)
  }

  const sortButtons: { mode: SortMode; icon: string; label: string }[] = [
    { mode: 'name', icon: 'ph:arrow-down-a-z', label: 'Name' },
    { mode: 'completion-desc', icon: 'ph:sort-descending', label: 'Comp ↓' },
    { mode: 'completion-asc', icon: 'ph:sort-ascending', label: 'Comp ↑' },
    { mode: 'avg-desc', icon: 'ph:sort-descending', label: 'Avg ↓' },
    { mode: 'avg-asc', icon: 'ph:sort-ascending', label: 'Avg ↑' },
  ]

  return createPortal(
    <div
      className={`progress-subjects-modal-backdrop ${shellClass}`}
      data-theme={theme}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="progress-subjects-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="progress-subjects-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="progress-subjects-modal__chrome" aria-hidden />
        <div className="progress-subjects-modal__header">
          <div className="progress-subjects-modal__heading">
            <span className="progress-subjects-modal__badge">
              <Icon icon="ph:chart-bar" width={16} />
            </span>
            <div>
              <h2 id="progress-subjects-modal-title" className="progress-subjects-modal__title">
                Subject breakdown
              </h2>
              <p className="progress-subjects-modal__subtitle">
                {subjects.length} subjects · completion & grade activity
              </p>
            </div>
          </div>
          <button
            type="button"
            className="progress-subjects-modal__close"
            onClick={onClose}
            aria-label="Close"
          >
            <Icon icon="ph:x" width={18} />
          </button>
        </div>

        <div className="progress-subjects-modal__toolbar">
          {sortButtons.map((btn) => (
            <button
              key={btn.mode}
              type="button"
              className={`sb-sort-btn${sortMode === btn.mode ? ' is-active' : ''}`}
              onClick={() => setSortMode(btn.mode)}
            >
              <Icon icon={btn.icon} width={11} />
              {btn.label}
            </button>
          ))}
        </div>

        <div className="progress-subjects-modal__body">
          <div className="progress-subjects-modal__stack">
            {sorted.map((subject, index) => (
              <SubjectRichCard
                key={subject.name}
                subject={subject}
                animate={animate}
                delay={280 + index * 45}
                index={index}
                onOpenAssignments={openAssignments}
              />
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

interface SubjectBreakdownPanelProps {
  subjects: SubjectProgress[]
  animate: boolean
  emptyMessage?: string
}

export function SubjectBreakdownPanel({
  subjects,
  animate,
  emptyMessage,
}: SubjectBreakdownPanelProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const location = useLocation()
  const preview = subjects.slice(0, SUBJECT_PREVIEW_LIMIT)
  const hiddenCount = Math.max(0, subjects.length - SUBJECT_PREVIEW_LIMIT)

  if (subjects.length === 0) {
    return (
      <p className="progress-subjects-empty">
        {emptyMessage ?? 'No subject activity yet. Book a session to get started.'}
      </p>
    )
  }

  return (
    <>
      <div className="progress-subject-grid progress-equal-card-body">
        {preview.map((subject) => (
          <SubjectProgressCard key={subject.name} subject={subject} animate={animate} />
        ))}
      </div>
      {hiddenCount > 0 ? (
        <button
          type="button"
          className="progress-subjects-see-more"
          onClick={() => setModalOpen(true)}
        >
          <span>See more</span>
          <span className="progress-subjects-see-more__count">+{hiddenCount}</span>
          <Icon icon="ph:arrow-up-right" width={14} />
        </button>
      ) : (
        <button
          type="button"
          className="progress-subjects-see-more"
          onClick={() => setModalOpen(true)}
        >
          <span>View full breakdown</span>
          <Icon icon="ph:arrow-up-right" width={14} />
        </button>
      )}
      <SubjectBreakdownModal
        subjects={subjects}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        animate={animate}
        assignmentsPath={assignmentsHref(location.pathname)}
      />
    </>
  )
}

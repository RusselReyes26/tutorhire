import { Icon } from '@iconify/react'
import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { ProgressRing } from '@/components/progress/ProgressRing'
import type { SubjectProgress } from '@/utils/progressData'

const SUBJECT_PREVIEW_LIMIT = 4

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

  useEffect(() => {
    if (!animate) return
    const t = setTimeout(() => setBarWidth(`${subject.pct}%`), delay)
    return () => clearTimeout(t)
  }, [animate, subject.pct, delay])

  const highScoreCount = subject.mastered.filter((t) => !t.endsWith('sessions completed')).length
  const assignmentCount = subject.topics.filter((t) => !t.endsWith('sessions completed')).length

  return (
    <div className="progress-subject-item" style={{ ['--subject-accent' as string]: subject.color }}>
      <div className="progress-subject-head">
        <ProgressRing
          percent={subject.pct}
          size={40}
          strokeWidth={4}
          color={subject.color}
          delay={delay}
          living={false}
          label={
            <span className="progress-subject-pct-label" style={{ color: subject.color }}>
              {subject.pct}%
            </span>
          }
        />
        <div className="progress-subject-copy">
          <div className="progress-subject-name">{subject.name}</div>
          <div className="progress-subject-meta">
            {subject.sessions} sess · {subject.hrs}hrs
            {subject.grade !== null ? ` · Avg ${subject.grade}%` : ''}
          </div>
        </div>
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
            : 'No assignments yet'}
        </span>
        <span className="progress-subject-grade" style={{ color: subject.color }}>
          {subject.metricLabel === 'Assignment completion' ? 'Assignments' : 'Sessions'}
        </span>
      </div>
    </div>
  )
}

function SubjectModalRow({
  subject,
  animate,
  delay,
  index,
}: {
  subject: SubjectProgress
  animate: boolean
  delay: number
  index: number
}) {
  const [barWidth, setBarWidth] = useState('0%')

  useEffect(() => {
    if (!animate) return
    const t = setTimeout(() => setBarWidth(`${subject.pct}%`), delay)
    return () => clearTimeout(t)
  }, [animate, subject.pct, delay])

  const highScoreCount = subject.mastered.filter((t) => !t.endsWith('sessions completed')).length
  const assignmentCount = subject.topics.filter((t) => !t.endsWith('sessions completed')).length
  const metric =
    subject.metricLabel === 'Assignment completion' ? 'Assignments' : 'Sessions'
  const scoreLabel =
    assignmentCount > 0
      ? `${highScoreCount}/${assignmentCount} scored ≥75%`
      : 'No assignments yet'

  return (
    <article
      className="progress-subjects-modal-tile"
      style={
        {
          ['--subject-accent' as string]: subject.color,
          ['--row-delay' as string]: `${60 + index * 40}ms`,
        } as CSSProperties
      }
    >
      <div className="progress-subjects-modal-tile__top">
        <ProgressRing
          percent={subject.pct}
          size={48}
          strokeWidth={4.5}
          color={subject.color}
          delay={delay}
          living={false}
          label={
            <span className="progress-subjects-modal-tile__pct" style={{ color: subject.color }}>
              {subject.pct}%
            </span>
          }
        />
        <div className="progress-subjects-modal-tile__identity">
          <h3 className="progress-subjects-modal-tile__name">{subject.name}</h3>
          <p className="progress-subjects-modal-tile__meta">
            {subject.sessions} sess · {subject.hrs}hrs
          </p>
        </div>
        <div className="progress-subjects-modal-tile__aside">
          <span className="progress-subjects-modal-tile__avg" style={{ color: subject.color }}>
            {subject.grade !== null ? `${subject.grade}%` : '—'}
          </span>
          <span className="progress-subjects-modal-tile__avg-label">avg</span>
        </div>
      </div>

      <div className="progress-subjects-modal-tile__track">
        <div
          className="progress-subjects-modal-tile__fill"
          style={{ width: barWidth, background: subject.gradient }}
        />
      </div>

      <div className="progress-subjects-modal-tile__foot">
        <span className="progress-subjects-modal-tile__stat">{scoreLabel}</span>
        <span className="progress-subjects-modal-tile__chip">{metric}</span>
      </div>
    </article>
  )
}

function SubjectBreakdownModal({
  subjects,
  open,
  onClose,
  animate,
}: {
  subjects: SubjectProgress[]
  open: boolean
  onClose: () => void
  animate: boolean
}) {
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

  if (!open) return null

  return createPortal(
    <div className="progress-subjects-modal-backdrop" onClick={onClose} role="presentation">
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
              <Icon icon="ph:books-fill" width={16} />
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
        <div className="progress-subjects-modal__body">
          <div className="progress-subjects-modal__stack">
            {subjects.map((subject, index) => (
              <SubjectModalRow
                key={subject.name}
                subject={subject}
                animate={animate}
                delay={280 + index * 45}
                index={index}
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
      ) : null}
      <SubjectBreakdownModal
        subjects={subjects}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        animate={animate}
      />
    </>
  )
}

import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ParentChildAddressForm } from '@/components/parent/ParentChildAddressForm'
import { ParentRelationshipBadge } from '@/components/parent/ParentRelationshipBadge'
import type { ParentStudentRelationship } from '@/constants/parentStudentRelationship'

export interface ParentStudentCardData {
  uid: string
  displayName: string
  email: string
  relationship?: ParentStudentRelationship | null
  gradeLabel: string
  school: string
  initials: string
  color: string
  colorAlt: string
  assignmentCompletionPct: number
  sessionActivityPct: number
  hasAssignments: boolean
  sessions: number
  totalHrs: number
  avgGrade: number | null
  streak: number
  subjects: string[]
  tutors: string[]
}

interface ParentStudentCardProps {
  student: ParentStudentCardData
  onUnlink: () => void
  animate: boolean
}

export function ParentStudentCard({ student, onUnlink, animate }: ParentStudentCardProps) {
  const [assignWidth, setAssignWidth] = useState('0%')
  const [sessionWidth, setSessionWidth] = useState('0%')

  useEffect(() => {
    if (!animate) return
    const t = setTimeout(() => {
      setAssignWidth(`${student.hasAssignments ? student.assignmentCompletionPct : 0}%`)
      setSessionWidth(`${student.sessionActivityPct}%`)
    }, 300)
    return () => clearTimeout(t)
  }, [
    animate,
    student.hasAssignments,
    student.assignmentCompletionPct,
    student.sessionActivityPct,
  ])

  return (
    <article className="parent-student-card">
      <div className="parent-student-card-top">
        <div
          className="parent-student-avatar"
          style={{
            background: `linear-gradient(135deg, ${student.color}, ${student.colorAlt})`,
          }}
        >
          {student.initials}
        </div>

        <div className="parent-student-info">
          <div className="parent-student-name-row">
            <div className="parent-student-name">{student.displayName}</div>
            {student.relationship ? (
              <ParentRelationshipBadge relationship={student.relationship} />
            ) : null}
          </div>
          <div className="parent-student-meta">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Icon icon="ph:envelope-simple" width={11} />
              {student.email}
            </span>
            {student.gradeLabel && (
              <>
                <span style={{ color: 'var(--text-ghost)' }}>·</span>
                <span>{student.gradeLabel}</span>
              </>
            )}
            {student.school && (
              <>
                <span style={{ color: 'var(--text-ghost)' }}>·</span>
                <span>{student.school}</span>
              </>
            )}
          </div>
        </div>

        <div className="parent-student-actions">
          <Link
            to={`/parent/progress?child=${student.uid}`}
            className="btn-ghost"
            style={{ padding: '7px 12px', fontSize: 11 }}
          >
            <Icon icon="ph:chart-line-up" width={13} />
            Progress
          </Link>
          <button type="button" className="btn-danger-ghost" onClick={onUnlink}>
            <Icon icon="ph:link-break" width={13} />
            Unlink
          </button>
        </div>
      </div>

      <div className="parent-student-dual-scores">
        <div className="parent-student-dual-score">
          <div className="parent-student-progress-head">
            <span className="parent-student-progress-label">Assignment completion</span>
            <span className="parent-student-progress-pct" style={{ color: '#8b5cf6' }}>
              {student.hasAssignments ? `${student.assignmentCompletionPct}%` : '—'}
            </span>
          </div>
          <div className="parent-student-bar-track">
            <div
              className="parent-student-bar-fill"
              style={{ width: assignWidth, background: 'linear-gradient(90deg, #8b5cf6, #a78bfa)' }}
            />
          </div>
        </div>
        <div className="parent-student-dual-score">
          <div className="parent-student-progress-head">
            <span className="parent-student-progress-label">Session activity</span>
            <span className="parent-student-progress-pct" style={{ color: '#06b6d4' }}>
              {student.sessionActivityPct}%
            </span>
          </div>
          <div className="parent-student-bar-track">
            <div
              className="parent-student-bar-fill"
              style={{ width: sessionWidth, background: 'linear-gradient(90deg, #06b6d4, #22d3ee)' }}
            />
          </div>
        </div>
      </div>

      <div className="parent-student-pills">
        <span className="parent-student-pill">
          <Icon icon="ph:video-camera" style={{ color: '#06b6d4' }} width={13} />
          {student.sessions} sessions
        </span>
        <span className="parent-student-pill">
          <Icon icon="ph:clock" style={{ color: '#8b5cf6' }} width={13} />
          {student.totalHrs}hrs
        </span>
        <span className="parent-student-pill">
          <Icon icon="ph:trophy" style={{ color: '#10b981' }} width={13} />
          {student.avgGrade !== null ? `${student.avgGrade}%` : '—'} avg
        </span>
        <span className="parent-student-pill">
          <Icon icon="ph:fire" style={{ color: '#f59e0b' }} width={13} />
          {student.streak}d streak
        </span>
      </div>

      <div className="parent-student-tags-section">
        <div className="parent-student-tags-col">
          <div className="parent-student-tags-label">Subjects</div>
          {student.subjects.length === 0 ? (
            <span className="parent-student-tag muted">None yet</span>
          ) : (
            student.subjects.map((s) => (
              <span key={s} className="parent-student-tag">
                {s}
              </span>
            ))
          )}
        </div>
        <div className="parent-student-tags-col">
          <div className="parent-student-tags-label">Tutors</div>
          {student.tutors.length === 0 ? (
            <span className="parent-student-tag muted">None yet</span>
          ) : (
            student.tutors.map((t) => (
              <span key={t} className="parent-student-tag">
                {t}
              </span>
            ))
          )}
        </div>
      </div>

      <div className="parent-student-address-slot">
        <ParentChildAddressForm studentId={student.uid} studentName={student.displayName} />
      </div>
    </article>
  )
}

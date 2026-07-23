import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { RequestSessionButton } from '@/components/tutor/RequestSessionButton'
import { getConversationId } from '@/services/messages'
import {
  formatJoinedLabel,
  formatStudentSessionDate,
  type TutorStudentSummary,
} from '@/utils/tutorStudentsDisplay'

interface TutorStudentDetailPanelProps {
  tutorId: string
  student: TutorStudentSummary | null
  open: boolean
  onClose: () => void
}

function renderStars(rating: number | null) {
  if (rating === null) return '—'
  const full = Math.floor(rating)
  const hasHalf = rating - full >= 0.5
  const stars = []

  for (let i = 0; i < 5; i += 1) {
    if (i < full) {
      stars.push(<Icon key={i} icon="ph:star-fill" className="tutor-stu-star" />)
    } else if (i === full && hasHalf) {
      stars.push(<Icon key={i} icon="ph:star-half-fill" className="tutor-stu-star" />)
    } else {
      stars.push(<Icon key={i} icon="ph:star-fill" className="tutor-stu-star is-empty" />)
    }
  }

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      {stars}
      {rating.toFixed(1)}
    </span>
  )
}

export function TutorStudentDetailPanel({
  tutorId,
  student,
  open,
  onClose,
}: TutorStudentDetailPanelProps) {
  if (!student) {
    return <div className={`tutor-stu-detail-panel${open ? ' open' : ''}`} id="tutorStudentDetail" />
  }

  const conversationId = getConversationId(tutorId, student.uid)
  const subjectsLabel = student.subjects.length > 0 ? student.subjects.join(', ') : '—'

  return (
    <div className={`tutor-stu-detail-panel${open ? ' open' : ''}`} id="tutorStudentDetail">
      <div className="tutor-stu-detail-head">
        <span
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              fontWeight: 600,
              background: student.avatarStyle.background,
              color: student.avatarStyle.color,
            }}
          >
            {student.initials}
          </span>
          {student.displayName}
        </span>
        <button
          type="button"
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-faint)',
            cursor: 'pointer',
            padding: 4,
          }}
          onClick={onClose}
          aria-label="Close student details"
        >
          <Icon icon="ph:x" width={18} />
        </button>
      </div>

      <div className="tutor-stu-detail-grid">
        <div className="tutor-stu-detail-section">
          <div className="tutor-stu-detail-label">Information</div>
          {student.canShowProfile ? (
            <>
              {student.canShowProgress ? (
                <div className="tutor-stu-detail-row">
                  <span className="tutor-stu-detail-key">Grade Level</span>
                  <span className="tutor-stu-detail-val">{student.grade || '—'}</span>
                </div>
              ) : null}
              <div className="tutor-stu-detail-row">
                <span className="tutor-stu-detail-key">Subjects</span>
                <span className="tutor-stu-detail-val">{subjectsLabel}</span>
              </div>
              <div className="tutor-stu-detail-row">
                <span className="tutor-stu-detail-key">Parent</span>
                <span className="tutor-stu-detail-val">
                  {student.parentName ?? 'No parent linked'}
                </span>
              </div>
              <div className="tutor-stu-detail-row">
                <span className="tutor-stu-detail-key">Joined</span>
                <span className="tutor-stu-detail-val">
                  {student.joinedAt ? formatJoinedLabel(student.joinedAt) : '—'}
                </span>
              </div>
              <div className="tutor-stu-detail-row">
                <span className="tutor-stu-detail-key">Location</span>
                <span className="tutor-stu-detail-val">{student.location || '—'}</span>
              </div>
              {student.phone ? (
                <div className="tutor-stu-detail-row">
                  <span className="tutor-stu-detail-key">Contact</span>
                  <span className="tutor-stu-detail-val">{student.phone}</span>
                </div>
              ) : null}
            </>
          ) : (
            <p className="tutor-stu-privacy-note">
              This student has limited their profile visibility.
            </p>
          )}
        </div>

        {student.canShowProgress ? (
          <div className="tutor-stu-detail-section">
            <div className="tutor-stu-detail-label">Performance</div>
            <div style={{ marginBottom: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: 4,
                }}
              >
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Assignment Completion
                </span>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {student.completionPct !== null ? `${student.completionPct}%` : '—'}
                </span>
              </div>
              <div className="tutor-stu-progress-bar">
                <div
                  className="tutor-stu-progress-fill"
                  style={{
                    width: `${student.completionPct ?? 0}%`,
                    background: 'linear-gradient(90deg, #06b6d4, #8b5cf6)',
                  }}
                />
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: 4,
                }}
              >
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Average Grade</span>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {student.avgGradeLabel ?? '—'}
                </span>
              </div>
              <div className="tutor-stu-progress-bar">
                <div
                  className="tutor-stu-progress-fill"
                  style={{
                    width: `${student.avgGradePct ?? 0}%`,
                    background: 'linear-gradient(90deg, #10b981, #06b6d4)',
                  }}
                />
              </div>
            </div>

            <div className="tutor-stu-detail-row">
              <span className="tutor-stu-detail-key">Sessions Attended</span>
              <span className="tutor-stu-detail-val">
                {student.completedSessions}/{student.totalSessions}
              </span>
            </div>
            <div className="tutor-stu-detail-row">
              <span className="tutor-stu-detail-key">Avg. Session Rating</span>
              <span className="tutor-stu-detail-val">{renderStars(student.sessionRating)}</span>
            </div>
          </div>
        ) : (
          <div className="tutor-stu-detail-section">
            <div className="tutor-stu-detail-label">Performance</div>
            <p className="tutor-stu-privacy-note">
              This student has hidden academic progress from tutors.
            </p>
            <div className="tutor-stu-detail-row" style={{ marginTop: 12 }}>
              <span className="tutor-stu-detail-key">Sessions Attended</span>
              <span className="tutor-stu-detail-val">
                {student.completedSessions}/{student.totalSessions}
              </span>
            </div>
            <div className="tutor-stu-detail-row">
              <span className="tutor-stu-detail-key">Avg. Session Rating</span>
              <span className="tutor-stu-detail-val">{renderStars(student.sessionRating)}</span>
            </div>
          </div>
        )}

        <div className="tutor-stu-detail-section">
          <div className="tutor-stu-detail-label">Recent Sessions</div>
          {student.recentSessions.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {student.recentSessions.map((session) => (
                <div key={`${session.scheduledAt}-${session.label}`} className="tutor-stu-session-mini">
                  <div
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: session.color,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--text-primary)',
                        fontWeight: 500,
                      }}
                    >
                      {session.subject} — {session.label}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-ghost)' }}>
                      {formatStudentSessionDate(session.scheduledAt)} · {session.durationMinutes} min
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="tutor-stu-privacy-note">No completed sessions yet.</p>
          )}
        </div>
      </div>

      <div className="tutor-stu-detail-actions">
        <Link to={`/messages/${conversationId}`} className="tutor-prof-btn-ghost-sm">
          <Icon icon="ph:chat-circle-dots" width={13} />
          Message
        </Link>
        <Link to="/tutor/assignments" className="tutor-prof-btn-ghost-sm">
          <Icon icon="ph:notebook" width={13} />
          Assignments
        </Link>
        <Link
          to={`/tutor/students/${student.uid}`}
          className="tutor-prof-btn-ghost-sm"
        >
          <Icon icon="ph:user-circle" width={13} />
          Student profile
        </Link>
        <RequestSessionButton
          studentId={student.uid}
          studentName={student.displayName}
          style={{ fontSize: 11, padding: '8px 14px' }}
        />
      </div>
    </div>
  )
}

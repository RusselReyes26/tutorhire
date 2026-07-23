import { Icon } from '@iconify/react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { RequestSessionButton } from '@/components/tutor/RequestSessionButton'
import { useUserPresence } from '@/hooks/useUserPresence'
import { getConversationId } from '@/services/messages'
import { getSubjectColor } from '@/utils/assignmentDisplay'
import {
  progressRingColor,
  progressRingOffset,
  type TutorStudentSummary,
} from '@/utils/tutorStudentsDisplay'
import { ONLINE_STATUS_LABEL } from '@/utils/onlineStatus'

const SUBJECT_ICONS: Record<string, string> = {
  Mathematics: 'ph:calculator',
  English: 'ph:book-text',
  Filipino: 'ph:book-open',
  Science: 'ph:flask',
}

function subjectIcon(subject: string): string {
  if (subject in SUBJECT_ICONS) return SUBJECT_ICONS[subject]
  if (subject.toLowerCase().includes('math')) return 'ph:calculator'
  if (subject.toLowerCase().includes('english')) return 'ph:book-text'
  if (subject.toLowerCase().includes('filipino')) return 'ph:book-open'
  return 'ph:book'
}

interface TutorStudentCardProps {
  tutorId: string
  student: TutorStudentSummary
  selected: boolean
  onSelect: () => void
  onOnlineChange: (studentId: string, isOnline: boolean) => void
}

export function TutorStudentCard({
  tutorId,
  student,
  selected,
  onSelect,
  onOnlineChange,
}: TutorStudentCardProps) {
  const presence = useUserPresence(student.uid)
  const isOnline = presence === 'online'
  const conversationId = getConversationId(tutorId, student.uid)

  useEffect(() => {
    onOnlineChange(student.uid, isOnline)
  }, [student.uid, isOnline, onOnlineChange])

  const gradeLine = [
    student.grade || null,
    student.parentName ? `Parent: ${student.parentName}` : 'No parent linked',
  ]
    .filter(Boolean)
    .join(' · ')

  const showProgressRing =
    student.canShowProgress && student.completionPct !== null && student.completionPct >= 0
  const ringPercent = student.completionPct ?? 0

  return (
    <article className={`tutor-stu-card${selected ? ' selected' : ''}`}>
      <div className="tutor-stu-card-inner">
        <div className="tutor-stu-card-top">
          <button
            type="button"
            className="tutor-stu-avatar-btn"
            onClick={onSelect}
            aria-label={`Open details for ${student.displayName}`}
          >
            <span
              className="tutor-stu-avatar"
              style={{
                background: student.avatarStyle.background,
                color: student.avatarStyle.color,
              }}
            >
              {student.initials}
              {isOnline && <span className="tutor-stu-online-dot" aria-hidden />}
            </span>
          </button>

          <div style={{ flex: 1, minWidth: 0 }}>
            <button type="button" className="tutor-stu-name" onClick={onSelect}>
              {student.displayName}
            </button>
            <div className="tutor-stu-grade-line">{gradeLine}</div>
            <div className="tutor-stu-subjects">
              {student.subjects.map((subject) => {
                const color = getSubjectColor(subject).color
                return (
                  <span key={subject} className="tutor-subject-tag">
                    <Icon icon={subjectIcon(subject)} width={9} style={{ color }} />
                    {subject}
                  </span>
                )
              })}
            </div>
          </div>

          {showProgressRing && (
            <button
              type="button"
              className="tutor-stu-progress-ring"
              onClick={onSelect}
              aria-label={`View progress for ${student.displayName}`}
            >
              <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden>
                <circle className="tutor-stu-progress-ring-bg" cx="18" cy="18" r="14" />
                <circle
                  className="tutor-stu-progress-ring-fill"
                  cx="18"
                  cy="18"
                  r="14"
                  stroke={progressRingColor(ringPercent)}
                  strokeDasharray="87.96"
                  strokeDashoffset={progressRingOffset(ringPercent)}
                />
              </svg>
              <div className="tutor-stu-progress-ring-text">{ringPercent}%</div>
            </button>
          )}
        </div>

        <button type="button" className="tutor-stu-stats-hit" onClick={onSelect}>
          <div
            className={`tutor-stu-stats-row${!student.canShowProgress ? ' is-compact' : ''}`}
          >
            <div className="tutor-stu-stat">
              <div className="tutor-stu-stat-val">{student.completedSessions}</div>
              <div className="tutor-stu-stat-label">Sessions</div>
            </div>

            {student.canShowProgress && (
              <div className="tutor-stu-stat">
                <div className="tutor-stu-stat-val">
                  {student.avgGradePct !== null ? (
                    <>
                      {student.avgGradePct}
                      <span className="tutor-stu-stat-unit">/100</span>
                    </>
                  ) : (
                    '—'
                  )}
                </div>
                <div className="tutor-stu-stat-label">Avg Grade</div>
              </div>
            )}

            <div className="tutor-stu-stat">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1,
                }}
              >
                <Icon
                  icon="ph:star-fill"
                  className={`tutor-stu-star${student.sessionRating ? '' : ' is-empty'}`}
                />
                <span className="tutor-stu-stat-val" style={{ fontSize: 14 }}>
                  {student.sessionRating !== null ? student.sessionRating.toFixed(1) : '—'}
                </span>
              </div>
              <div className="tutor-stu-stat-label">Rating</div>
            </div>
          </div>
        </button>
      </div>

      <div className="tutor-stu-card-footer">
        <div className={`tutor-stu-last-seen${isOnline ? ' is-online' : ''}`}>
          {isOnline ? (
            <>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: 'var(--online-color, #10b981)',
                  display: 'inline-block',
                }}
              />
              Online now
            </>
          ) : (
            <>
              <Icon icon="ph:clock" width={11} />
              {ONLINE_STATUS_LABEL[presence]}
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <Link
            to={`/messages/${conversationId}`}
            className="tutor-prof-btn-ghost-sm"
            style={{ fontSize: 10, padding: '4px 10px' }}
          >
            <Icon icon="ph:chat-circle-dots" width={12} />
            Chat
          </Link>
          <RequestSessionButton
            studentId={student.uid}
            studentName={student.displayName}
            className="tutor-prof-btn-ghost-sm"
            style={{ fontSize: 10, padding: '4px 10px' }}
            compact
          />
        </div>
      </div>
    </article>
  )
}

import { Icon } from '@iconify/react'
import { ProfileNameLink } from '@/components/ProfileNameLink'
import type { TutorSessionHistoryItem } from '@/utils/tutorSessionHistoryDisplay'
import { tutorStudentWorkspacePath } from '@/utils/profilePaths'

interface TutorSessionHistoryCardProps {
  item: TutorSessionHistoryItem
  onDetails: (item: TutorSessionHistoryItem) => void
}

function SessionStars({ rating }: { rating: number }) {
  const full = Math.floor(rating)
  const hasHalf = rating - full >= 0.5

  return (
    <>
      {Array.from({ length: 5 }).map((_, index) => {
        if (index < full) {
          return <Icon key={index} icon="ph:star-fill" className="tutor-sess-star" />
        }
        if (index === full && hasHalf) {
          return <Icon key={index} icon="ph:star-half-fill" className="tutor-sess-star" />
        }
        return <Icon key={index} icon="ph:star-fill" className="tutor-sess-star is-empty" />
      })}
    </>
  )
}

export function TutorSessionHistoryCard({ item, onDetails }: TutorSessionHistoryCardProps) {
  return (
    <article className="tutor-sess-card">
      <div className={`tutor-sess-inner${item.dimmed ? ' is-dimmed' : ''}`}>
        <div className="tutor-sess-date-block">
          <div className="tutor-sess-date-month">{item.month}</div>
          <div className="tutor-sess-date-day">{item.day}</div>
        </div>

        <div className="tutor-sess-info">
          <div className="tutor-sess-student-row">
            <div
              className="tutor-sess-avatar"
              style={{
                background: item.avatarStyle.background,
                color: item.avatarStyle.color,
                opacity: item.dimmed ? 0.6 : 1,
              }}
            >
              {item.initials}
            </div>
            <div>
              <div
                className="tutor-sess-student-name"
                style={item.dimmed ? { color: 'var(--text-muted)' } : undefined}
              >
                <ProfileNameLink to={tutorStudentWorkspacePath(item.studentId)}>
                  {item.studentName}
                </ProfileNameLink>
              </div>
              {item.studentGrade && (
                <div className="tutor-sess-student-grade">{item.studentGrade}</div>
              )}
            </div>
          </div>

          <div
            className="tutor-sess-topic"
            style={item.dimmed ? { color: 'var(--text-muted)' } : undefined}
          >
            {item.topic}
          </div>

          <div className="tutor-sess-schedule">
            <Icon icon="ph:clock" width={12} />
            {item.time} · {item.durationMinutes} min
          </div>

          <div className="tutor-sess-meta">
            <span className="tutor-subject-tag" style={item.dimmed ? { opacity: 0.6 } : undefined}>
              <Icon icon={item.subjectIcon} width={9} style={{ color: item.subjectColor }} />
              {item.subject}
            </span>
            <span
              className={`tutor-sess-mode ${item.mode}`}
              style={item.dimmed ? { opacity: 0.6 } : undefined}
            >
              <Icon
                icon={item.mode === 'online' ? 'ph:video-camera' : 'ph:map-pin'}
                width={10}
              />
              {item.modeLabel}
            </span>
          </div>
        </div>

        <div className="tutor-sess-actions" style={item.dimmed ? { opacity: 0.5 } : undefined}>
          {item.historyStatus === 'completed' && item.rating !== null ? (
            <div className="tutor-sess-rating">
              <SessionStars rating={item.rating} />
              <span className="tutor-sess-rating-val">{item.rating.toFixed(1)}</span>
            </div>
          ) : (
            <div className="tutor-sess-no-rating">No rating</div>
          )}

          <div
            className={`tutor-sess-earnings${item.historyStatus === 'cancelled' ? ' is-muted' : ''}`}
          >
            {item.historyStatus === 'completed' ? item.earningsLabel : '₱0'}
          </div>
        </div>
      </div>

      <div className="tutor-sess-footer">
        <span
          className={`tutor-sess-status ${item.historyStatus === 'completed' ? 'completed' : 'cancelled'}`}
        >
          <Icon
            icon={item.historyStatus === 'completed' ? 'ph:check' : 'ph:x'}
            width={8}
          />
          {item.statusLabel}
        </span>
        <button
          type="button"
          className="tutor-prof-btn-ghost-sm"
          style={{ fontSize: 10, padding: '4px 10px' }}
          onClick={() => onDetails(item)}
        >
          <Icon icon="ph:eye" width={11} />
          Details
        </button>
      </div>
    </article>
  )
}

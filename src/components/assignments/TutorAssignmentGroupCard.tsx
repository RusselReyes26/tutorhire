import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import type { AssignmentGroup } from '@/utils/tutorAssignmentDisplay'
import {
  findAssignmentNeedingGrade,
  findPrimaryAssignment,
  formatGroupGradedDate,
  getGradeTagClass,
  getGroupStatus,
  getGroupSubmittedCount,
  getSubjectIcon,
  isAssignmentPending,
} from '@/utils/tutorAssignmentDisplay'
import { formatAssignmentDueDate, getSubjectColor } from '@/utils/assignmentDisplay'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import { tutorStudentWorkspacePath } from '@/utils/profilePaths'
import { ProfileNameLink } from '@/components/ProfileNameLink'

interface TutorAssignmentGroupCardProps {
  group: AssignmentGroup
  detailPathFor: (assignmentId: string) => string
}

export function TutorAssignmentGroupCard({ group, detailPathFor }: TutorAssignmentGroupCardProps) {
  const status = getGroupStatus(group)
  const submittedCount = getGroupSubmittedCount(group)
  const total = group.items.length
  const subjectColor = getSubjectColor(group.subject)
  const primary = findPrimaryAssignment(group)
  const gradeTarget = findAssignmentNeedingGrade(group)
  const isGraded = status === 'graded'
  const progressPercent = total > 0 ? Math.round((submittedCount / total) * 100) : 0

  const progressColor =
    status === 'graded'
      ? 'var(--grade-a-text, #10b981)'
      : status === 'submitted'
        ? 'var(--info-text, #06b6d4)'
        : 'var(--pending-text, #d97706)'

  return (
    <article className={`tutor-asgn-card${isGraded ? ' is-graded' : ''}`}>
      <div className="tutor-asgn-inner">
        <div className="tutor-asgn-top">
          <div className="tutor-asgn-icon" style={{ background: subjectColor.gradient }}>
            <Icon icon={getSubjectIcon(group.subject)} style={{ color: subjectColor.color, fontSize: 20 }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="tutor-asgn-title">{group.title}</div>
            <div className="tutor-asgn-desc">{group.description}</div>
          </div>
        </div>

        <div className="tutor-asgn-meta">
          <span className="tutor-subject-tag">
            <Icon icon={getSubjectIcon(group.subject).replace('-fill', '')} width={10} style={{ color: subjectColor.color }} />
            {group.subject}
          </span>
          <span className="tutor-asgn-meta-item">
            <Icon icon="ph:calendar" width={12} />
            Due {formatAssignmentDueDate(group.dueDate)}
          </span>
          <span className="tutor-asgn-meta-item">
            <Icon icon="ph:star" width={12} />
            {group.points} pts
          </span>
        </div>

        <div className="tutor-asgn-students-row">
          <div className="tutor-student-chips">
            {group.items.map((item) => {
              const avatar = getAvatarStyle(item.studentId)
              const dimmed = isAssignmentPending(item) && submittedCount > 0
              return (
                <span
                  key={item.id}
                  className={`tutor-student-chip${dimmed ? ' is-dimmed' : ''}`}
                >
                  <span
                    className="tutor-student-chip-avatar"
                    style={{ background: avatar.background, color: avatar.color }}
                  >
                    {getInitials(item.studentName)}
                  </span>
                  <ProfileNameLink to={tutorStudentWorkspacePath(item.studentId)}>
                    {item.studentName.split(' ')[0]}
                  </ProfileNameLink>
                </span>
              )
            })}
          </div>

          {isGraded && total === 1 && group.items[0].grade && (
            <span className={`tutor-grade-tag grade-${getGradeTagClass(group.items[0].grade)}`}>
              {group.items[0].grade}
              {group.items[0].grade.includes('/') ? '' : `/${group.points}`}
            </span>
          )}

          {isGraded && total > 1 && (
            <div className="tutor-grade-tags">
              {group.items.map((item) =>
                item.grade ? (
                  <span
                    key={item.id}
                    className={`tutor-grade-tag grade-${getGradeTagClass(item.grade)} is-compact`}
                    title={item.studentName}
                  >
                    {item.grade.includes('/') ? item.grade.split('/')[0] : item.grade}
                  </span>
                ) : null,
              )}
            </div>
          )}
        </div>
      </div>

      <div className="tutor-asgn-footer">
        <div className="tutor-asgn-footer-left">
          {status === 'pending' && (
            <>
              <span className="tutor-status-tag status-pending">
                <Icon icon="ph:clock" width={9} />
                {submittedCount}/{total} submitted
              </span>
              <div className="tutor-progress-bar">
                <div
                  className="tutor-progress-fill"
                  style={{ width: `${progressPercent}%`, background: progressColor }}
                />
              </div>
            </>
          )}
          {status === 'submitted' && (
            <>
              <span className="tutor-status-tag status-submitted">
                <Icon icon="ph:paper-plane-tilt" width={9} />
                {submittedCount}/{total} submitted
              </span>
              <div className="tutor-progress-bar">
                <div
                  className="tutor-progress-fill"
                  style={{ width: `${progressPercent}%`, background: progressColor }}
                />
              </div>
            </>
          )}
          {status === 'graded' && (
            <span className="tutor-status-tag status-graded">
              <Icon icon="ph:check-circle-fill" width={9} />
              Graded
              {formatGroupGradedDate(group) ? ` · ${formatGroupGradedDate(group)}` : ''}
            </span>
          )}
        </div>

        {gradeTarget ? (
          <Link to={detailPathFor(gradeTarget.id)} className="btn-primary tutor-asgn-action is-grade">
            <Icon icon="ph:pen-nib" width={12} />
            Grade
          </Link>
        ) : (
          <Link to={detailPathFor(primary.id)} className="btn-ghost tutor-asgn-action">
            <Icon icon="ph:eye" width={12} />
            {isGraded ? 'Review' : 'View'}
          </Link>
        )}
      </div>
    </article>
  )
}

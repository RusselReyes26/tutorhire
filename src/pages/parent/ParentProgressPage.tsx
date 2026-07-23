import { Icon } from '@iconify/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState } from '@/components/ui/Card'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { ProgressRing } from '@/components/progress/ProgressRing'
import { useParentShell } from '@/context/ParentShellContext'
import { useAnimatedCounter } from '@/hooks/useAnimatedCounter'
import { listRatingsByRater } from '@/services/ratings'
import { getStudentProfile } from '@/services/students'
import type { LinkedStudent } from '@/services/parents'
import {
  buildStudentProgress,
  gradeColor,
  gradeLetter,
  type SubjectProgress,
} from '@/utils/progressData'
import { getParentChildTheme } from '@/utils/parentChildTheme'
import { getInitials } from '@/utils/studentUi'
import '@/styles/progress.css'
import '@/styles/parent-progress.css'

type ActiveView = 'overview' | string

interface ChildBundle {
  student: LinkedStudent
  gradeLabel: string
  initials: string
  color: string
  colorAlt: string
  progress: ReturnType<typeof buildStudentProgress>
}

function filterByStudent<T extends { studentId: string }>(
  items: T[],
  studentId: string,
): T[] {
  return items.filter((item) => item.studentId === studentId)
}

function SubjectProgressCard({
  subject,
  animate,
}: {
  subject: SubjectProgress
  animate: boolean
}) {
  const [barWidth, setBarWidth] = useState('0%')

  useEffect(() => {
    if (!animate) return
    const t = setTimeout(() => setBarWidth(`${subject.pct}%`), 700)
    return () => clearTimeout(t)
  }, [animate, subject.pct])

  const highScoreCount = subject.mastered.filter((t) => !t.endsWith('sessions completed')).length
  const assignmentCount = subject.topics.filter((t) => !t.endsWith('sessions completed')).length

  return (
    <div className="progress-subject-item" style={{ ['--subject-accent' as string]: subject.color }}>
      <div className="progress-subject-head">
        <ProgressRing
          percent={subject.pct}
          size={52}
          strokeWidth={5}
          color={subject.color}
          delay={600}
          label={
            <span className="progress-subject-pct-label" style={{ color: subject.color }}>
              {subject.pct}%
            </span>
          }
        />
        <div style={{ minWidth: 0 }}>
          <div className="progress-subject-name">{subject.name}</div>
          <div className="progress-subject-meta">
            {subject.metricLabel} · {subject.sessions} sessions · {subject.hrs}hrs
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
          {subject.grade !== null ? `Avg ${subject.grade}%` : '—'}
        </span>
      </div>
    </div>
  )
}

function GradeBarChart({
  grades,
  animate,
}: {
  grades: ChildBundle['progress']['gradeHistory']
  animate: boolean
}) {
  const maxH = 112
  const [barHeights, setBarHeights] = useState<number[]>(grades.map(() => 0))

  useEffect(() => {
    if (!animate) return
    const t = setTimeout(() => {
      setBarHeights(
        grades.map((g) => {
          const pct = Math.round((g.score / g.total) * 100)
          return Math.max(6, (pct / 100) * maxH)
        }),
      )
    }, 300)
    return () => clearTimeout(t)
  }, [animate, grades])

  if (grades.length === 0) {
    return <p className="progress-grade-chart-empty">No graded assignments yet.</p>
  }

  return (
    <div className="progress-grade-chart">
      {grades.map((g, i) => {
        const pct = Math.round((g.score / g.total) * 100)
        const color = gradeColor(pct)
        return (
          <div key={g.id} className="progress-grade-bar-col">
            <span className="progress-grade-bar-pct" style={{ color }}>
              {pct}%
            </span>
            <div
              className="progress-grade-bar"
              style={{ height: `${barHeights[i] ?? 0}px`, background: color }}
              title={`${g.title}: ${pct}%`}
            />
            <span className="progress-grade-bar-date">{g.date}</span>
          </div>
        )
      })}
    </div>
  )
}

function ChildTabs({
  bundles,
  activeView,
  onSelect,
}: {
  bundles: ChildBundle[]
  activeView: ActiveView
  onSelect: (id: ActiveView) => void
}) {
  return (
    <div className="parent-progress-child-tabs">
      <button
        type="button"
        className={`parent-progress-child-tab${activeView === 'overview' ? ' active' : ''}`}
        onClick={() => onSelect('overview')}
      >
        <div
          className="parent-progress-child-avatar"
          style={{ background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)' }}
        >
          <Icon icon="ph:users-three" width={14} />
        </div>
        <div>
          <div>All Children</div>
          <div className="parent-progress-child-grade">Overview</div>
        </div>
      </button>
      {bundles.map((b) => (
        <button
          key={b.student.uid}
          type="button"
          className={`parent-progress-child-tab${activeView === b.student.uid ? ' active' : ''}`}
          onClick={() => onSelect(b.student.uid)}
        >
          <div
            className="parent-progress-child-avatar"
            style={{
              background: `linear-gradient(135deg, ${b.color}, ${b.colorAlt})`,
            }}
          >
            {b.initials}
          </div>
          <div>
            <div>{b.student.displayName.split(' ')[0]}</div>
            <div className="parent-progress-child-grade">
              {b.gradeLabel || 'Student'}
            </div>
          </div>
          <div className="parent-progress-child-pct" style={{ color: b.color }} title="Assignment completion · Session activity">
            {b.progress.hasAssignments ? `${b.progress.assignmentCompletionPct}%` : '—'} ·{' '}
            {b.progress.sessionActivityPct}%
          </div>
        </button>
      ))}
    </div>
  )
}

function OverviewView({
  bundles,
  appointments,
  onSelectChild,
}: {
  bundles: ChildBundle[]
  appointments: { id: string; studentId: string; scheduledAt: string; status: string }[]
  onSelectChild: (id: string) => void
}) {
  const [chartHeights, setChartHeights] = useState<number[]>(bundles.map(() => 4))

  useEffect(() => {
    const maxH = 112
    const t = setTimeout(() => {
      setChartHeights(
        bundles.map((b) =>
          Math.max(4, ((b.progress.avgGrade ?? 0) / 100) * maxH),
        ),
      )
    }, 200)
    return () => clearTimeout(t)
  }, [bundles])

  const recentSessions = useMemo(() => {
    const childByUid = Object.fromEntries(bundles.map((b) => [b.student.uid, b]))
    const completed = appointments
      .filter((a) => a.status === 'completed' && childByUid[a.studentId])
      .sort(
        (a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
      )
      .slice(0, 8)

    return completed.flatMap((appt) => {
      const child = childByUid[appt.studentId]
      const session = child.progress.recentSessions.find((s) => s.id === appt.id)
      if (!session) return []
      return [{ child, session }]
    })
  }, [bundles, appointments])

  const cols = Math.min(bundles.length, 3)

  return (
    <>
      <div
        className="parent-progress-overview-grid"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
      >
        {bundles.map((b) => {
          const [done, total] = b.progress.assignmentsLabel.split('/')
          return (
            <div
              key={b.student.uid}
              className="glass-card parent-progress-overview-card"
              onClick={() => onSelectChild(b.student.uid)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelectChild(b.student.uid)
              }}
              role="button"
              tabIndex={0}
            >
              <div className="parent-progress-overview-head">
                <div
                  className="parent-progress-overview-avatar"
                  style={{
                    background: `linear-gradient(135deg, ${b.color}, ${b.colorAlt})`,
                  }}
                >
                  {b.initials}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {b.student.displayName}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                    {b.gradeLabel || 'Student'} · {b.progress.sessionsCompleted} sessions
                  </div>
                </div>
              </div>
              <div className="parent-progress-overview-dual">
                <div className="parent-progress-overview-dual-item">
                  <ProgressRing
                    percent={b.progress.hasAssignments ? b.progress.assignmentCompletionPct : 0}
                    size={64}
                    strokeWidth={5}
                    color="#8b5cf6"
                    delay={300}
                    label={
                      <span className="font-mono" style={{ fontSize: 11, fontWeight: 700, color: '#8b5cf6' }}>
                        {b.progress.hasAssignments ? `${b.progress.assignmentCompletionPct}%` : '—'}
                      </span>
                    }
                  />
                  <div className="parent-progress-overview-dual-label">Assignments</div>
                </div>
                <div className="parent-progress-overview-dual-item">
                  <ProgressRing
                    percent={b.progress.sessionActivityPct}
                    size={64}
                    strokeWidth={5}
                    color="#06b6d4"
                    delay={400}
                    label={
                      <span className="font-mono" style={{ fontSize: 11, fontWeight: 700, color: '#06b6d4' }}>
                        {b.progress.sessionActivityPct}%
                      </span>
                    }
                  />
                  <div className="parent-progress-overview-dual-label">Sessions</div>
                </div>
                <div className="parent-progress-overview-mini-grid">
                  <div className="parent-progress-overview-mini">
                    <div className="parent-progress-overview-mini-label">Grade</div>
                    <div className="parent-progress-overview-mini-value">
                      {b.progress.avgGrade !== null ? `${b.progress.avgGrade}%` : '—'}
                    </div>
                  </div>
                  <div className="parent-progress-overview-mini">
                    <div className="parent-progress-overview-mini-label">Streak</div>
                    <div className="parent-progress-overview-mini-value">
                      {b.progress.dayStreak}d
                    </div>
                  </div>
                  <div className="parent-progress-overview-mini">
                    <div className="parent-progress-overview-mini-label">Hours</div>
                    <div className="parent-progress-overview-mini-value">
                      {b.progress.totalHrs}
                    </div>
                  </div>
                  <div className="parent-progress-overview-mini">
                    <div className="parent-progress-overview-mini-label">Tasks</div>
                    <div className="parent-progress-overview-mini-value">
                      {done}/{total}
                    </div>
                  </div>
                </div>
              </div>
              <div className="parent-progress-overview-foot">
                <span>
                  {done}/{total} assignments · {b.progress.sessionsCompleted} sessions
                </span>
                <span style={{ color: b.color, fontWeight: 600 }}>View details →</span>
              </div>
            </div>
          )
        })}
      </div>

      <div
        className="parent-progress-compare-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 18,
          marginBottom: 24,
        }}
      >
        <div className="glass-card" style={{ padding: 24 }}>
          <div className="progress-card-title">
            <Icon icon="ph:chart-bar" style={{ color: '#06b6d4', fontSize: 16 }} />
            Average Grade Comparison
          </div>
          <div className="parent-progress-grade-compare">
            {bundles.map((b, i) => (
              <div key={b.student.uid} className="parent-progress-grade-compare-col">
                <span
                  className="font-mono"
                  style={{ fontSize: 11, fontWeight: 600, color: b.color }}
                >
                  {b.progress.avgGrade !== null ? `${b.progress.avgGrade}%` : '—'}
                </span>
                <div
                  className="parent-progress-grade-compare-bar"
                  style={{
                    height: chartHeights[i],
                    background: `linear-gradient(180deg, ${b.color}, ${b.colorAlt})`,
                  }}
                />
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>
                  {b.student.displayName.split(' ')[0]}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card" style={{ padding: 24 }}>
          <div className="progress-card-title">
            <Icon icon="ph:fire" style={{ color: '#f59e0b', fontSize: 16 }} />
            Streak &amp; Activity
          </div>
          {bundles.map((b) => (
            <div key={b.student.uid} className="parent-progress-compare-row">
              <div
                className="parent-progress-compare-avatar"
                style={{
                  background: `linear-gradient(135deg, ${b.color}, ${b.colorAlt})`,
                }}
              >
                {b.initials}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>
                  {b.student.displayName.split(' ')[0]}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                  {b.progress.sessionsThisMonth} sessions this month
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div
                  className="font-mono"
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color:
                      b.progress.dayStreak >= 7
                        ? '#f59e0b'
                        : b.progress.dayStreak >= 3
                          ? '#06b6d4'
                          : 'var(--text-muted)',
                  }}
                >
                  {b.progress.dayStreak}d
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>streak</div>
              </div>
              <div style={{ width: 60 }}>
                <div className="progress-bar-track">
                  <div
                    className="progress-bar-fill"
                    style={{
                      width: `${Math.min(100, (b.progress.dayStreak / 30) * 100)}%`,
                      background: `linear-gradient(90deg, ${b.color}, ${b.colorAlt})`,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="glass-card progress-section-card">
        <div className="progress-card-title">
          <Icon icon="ph:clock-countdown" style={{ color: '#06b6d4', fontSize: 16 }} />
          Recent Sessions (All Children)
        </div>
        {recentSessions.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-faint)' }}>No completed sessions yet.</p>
        ) : (
          <div className="progress-session-log">
            {recentSessions.map(({ child, session }) => {
              const sc = child.progress.subjects.find((x) => x.name === session.subject)
              const color = sc?.color ?? '#71717a'
              return (
                <div key={`${child.student.uid}-${session.id}`} className="progress-session-item">
                  <div
                    className="progress-session-icon"
                    style={{ background: `${color}15` }}
                  >
                    <Icon icon="ph:video-camera-fill" style={{ color, fontSize: 16 }} />
                  </div>
                  <div className="progress-session-info">
                    <div className="progress-session-subject">{session.subject}</div>
                    <div className="progress-session-meta">
                      <span style={{ color: child.color, fontWeight: 500 }}>
                        {child.student.displayName.split(' ')[0]}
                      </span>
                      <span style={{ color: 'var(--text-ghost)' }}>·</span>
                      <span>{session.tutor}</span>
                      <span style={{ color: 'var(--text-ghost)' }}>·</span>
                      <span>
                        {session.date} · {session.time}
                      </span>
                      <span style={{ color: 'var(--text-ghost)' }}>·</span>
                      <span>{session.dur}</span>
                      <span className="progress-session-mode">
                        <Icon
                          icon={session.mode === 'Online' ? 'ph:video-camera' : 'ph:map-pin'}
                          width={9}
                        />
                        {session.mode}
                      </span>
                    </div>
                  </div>
                  <Icon
                    icon="ph:check-circle-fill"
                    style={{ color: '#10b981', fontSize: 16, flexShrink: 0 }}
                  />
                </div>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}

function ChildDetailView({
  bundle,
  mounted,
}: {
  bundle: ChildBundle
  mounted: boolean
}) {
  const { progress, color } = bundle
  const subjectColorMap = useMemo(
    () => Object.fromEntries(progress.subjects.map((s) => [s.name, s.color])),
    [progress.subjects],
  )

  const assignmentPctDisplay = useAnimatedCounter(progress.assignmentCompletionPct, mounted, {
    suffix: '%',
  })
  const sessionActivityDisplay = useAnimatedCounter(progress.sessionActivityPct, mounted, {
    suffix: '%',
  })
  const sessionsDisplay = useAnimatedCounter(progress.sessionsCompleted, mounted)
  const hoursDisplay = useAnimatedCounter(progress.totalHrs, mounted, { decimals: 1 })
  const avgGradeDisplay = useAnimatedCounter(progress.avgGrade ?? 0, mounted, {
    suffix: progress.avgGrade !== null ? '%' : '',
  })
  const streakDisplay = useAnimatedCounter(progress.dayStreak, mounted)
  const ratingDisplay = useAnimatedCounter(progress.avgRatingGiven ?? 0, mounted, {
    decimals: 1,
  })

  return (
    <>
      <div className="progress-stats-top">
        <div
          className="glass-card progress-stat-card progress-stat-card--sessions"
          style={{ ['--stat-accent' as string]: color }}
        >
          <div className="progress-stat-icon">
            <Icon icon="ph:video-camera-fill" className="progress-stat-icon-glyph" />
          </div>
          <div className="progress-stat-value progress-count-anim">{sessionsDisplay}</div>
          <div className="progress-stat-label">Sessions Completed</div>
        </div>
        <div className="glass-card progress-stat-card progress-stat-card--hours">
          <div className="progress-stat-icon">
            <Icon icon="ph:clock-fill" className="progress-stat-icon-glyph" />
          </div>
          <div className="progress-stat-value progress-count-anim">
            {hoursDisplay}
            <span className="progress-stat-value-suffix">hrs</span>
          </div>
          <div className="progress-stat-label">Total session time</div>
        </div>
        <div className="glass-card progress-stat-card progress-stat-card--grade">
          <div className="progress-stat-icon">
            <Icon icon="ph:trophy-fill" className="progress-stat-icon-glyph" />
          </div>
          <div className="progress-stat-value progress-count-anim">
            {progress.avgGrade !== null ? avgGradeDisplay : '—'}
          </div>
          <div className="progress-stat-label">Avg. assignment grade</div>
        </div>
        <div className="glass-card progress-stat-card progress-stat-card--streak">
          <div className="progress-stat-icon">
            <Icon icon="ph:fire-fill" className="progress-stat-icon-glyph" />
          </div>
          <div className="progress-stat-value progress-count-anim">
            {streakDisplay}
            {progress.dayStreak >= 7 ? ' 🔥' : ''}
          </div>
          <div className="progress-stat-label">Session-day streak</div>
        </div>
        <div className="glass-card progress-stat-card progress-stat-card--rating">
          <div className="progress-stat-icon">
            <Icon icon="ph:star-fill" className="progress-stat-icon-glyph" />
          </div>
          <div className="progress-stat-value progress-count-anim">
            {progress.avgRatingGiven !== null ? ratingDisplay : '—'}
          </div>
          <div className="progress-stat-label">Avg. rating given</div>
        </div>
      </div>

      <div className="glass-card progress-dual-card">
        <div className="progress-card-title">
          <span className="progress-card-icon progress-card-icon--cyan">
            <Icon icon="ph:chart-pie-slice" />
          </span>
          Progress overview
        </div>
        <p className="progress-dual-intro">
          Assignment completion and session activity.
        </p>
        <div className="progress-dual-grid">
          <div className="progress-dual-metric progress-dual-metric--assign">
            <div className="progress-dual-metric-head">
              <span className="progress-card-icon progress-card-icon--violet progress-card-icon--sm">
                <Icon icon="ph:notebook" />
              </span>
              Assignment completion
            </div>
            <div className="progress-overall-ring-wrap progress-dual-ring">
              <ProgressRing
                percent={progress.hasAssignments ? progress.assignmentCompletionPct : 0}
                size={132}
                strokeWidth={10}
                color="#8b5cf6"
                delay={500}
                label={
                  <>
                    <div className="progress-overall-pct progress-dual-pct">
                      {progress.hasAssignments ? assignmentPctDisplay : '—'}
                    </div>
                    <div className="progress-overall-pct-label">Done</div>
                  </>
                }
              />
            </div>
            <p className="progress-dual-detail">
              {progress.hasAssignments
                ? `${progress.assignmentsLabel} submitted or graded`
                : 'No assignments yet'}
            </p>
            <p className="progress-overall-hint">
              Share of assigned work that is submitted or graded
            </p>
          </div>

          <div className="progress-dual-divider" aria-hidden />

          <div className="progress-dual-metric progress-dual-metric--session">
            <div className="progress-dual-metric-head">
              <span className="progress-card-icon progress-card-icon--cyan progress-card-icon--sm">
                <Icon icon="ph:video-camera" />
              </span>
              Session activity
            </div>
            <div className="progress-overall-ring-wrap progress-dual-ring">
              <ProgressRing
                percent={progress.sessionActivityPct}
                size={132}
                strokeWidth={10}
                color="#06b6d4"
                delay={650}
                label={
                  <>
                    <div className="progress-overall-pct progress-dual-pct">
                      {sessionActivityDisplay}
                    </div>
                    <div className="progress-overall-pct-label">Activity</div>
                  </>
                }
              />
            </div>
            <p className="progress-dual-detail">
              {progress.sessionsCompleted} completed · {progress.sessionsThisMonth} this month
            </p>
            <p className="progress-overall-hint">
              Based on completed sessions (5% each, capped at 100%)
            </p>
          </div>
        </div>
      </div>

      <div className="glass-card progress-subjects-card progress-panel" style={{ marginBottom: 24 }}>
        <div className="progress-card-title">
          <span className="progress-card-icon progress-card-icon--violet">
            <Icon icon="ph:books" />
          </span>
          Subject breakdown
        </div>
        {progress.subjects.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-faint)' }}>
            No subject activity yet. Book a session to get started.
          </p>
        ) : (
          <div className="progress-subject-grid">
            {progress.subjects.map((subject) => (
              <SubjectProgressCard key={subject.name} subject={subject} animate={mounted} />
            ))}
          </div>
        )}
      </div>

      <div className="progress-sub-grid">
        <div className="glass-card progress-section-card progress-panel">
          <div className="progress-card-title progress-card-title-spread">
            <span className="progress-card-title-group">
              <span className="progress-card-icon progress-card-icon--amber">
                <Icon icon="ph:exam" />
              </span>
              Assignment grades
            </span>
            <span className="progress-avg-badge" style={{ color }}>
              Avg: {progress.avgGrade !== null ? `${progress.avgGrade}%` : '—'}
            </span>
          </div>
          <GradeBarChart grades={progress.gradeHistory} animate={mounted} />
          <div className="progress-grade-list-divider">
            <div className="progress-grade-list-label">Recent Grades</div>
            {progress.gradeHistory.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-faint)' }}>No grades recorded yet.</p>
            ) : (
              progress.gradeHistory.map((g) => {
                const pct = Math.round((g.score / g.total) * 100)
                const gColor = gradeColor(pct)
                const letter = gradeLetter(pct)
                const dotColor = subjectColorMap[g.subject] ?? '#71717a'
                return (
                  <div key={g.id} className="progress-grade-row">
                    <div className="progress-grade-dot" style={{ background: dotColor }} />
                    <div className="progress-grade-info">
                      <div className="progress-grade-title">{g.title}</div>
                      <div className="progress-grade-meta">
                        {g.subject} · {g.date}
                      </div>
                    </div>
                    <div className="progress-grade-score-wrap">
                      <span className="progress-grade-score" style={{ color: gColor }}>
                        {g.score}/{g.total}
                      </span>
                      <span
                        className="progress-grade-letter"
                        style={{ background: `${gColor}18`, color: gColor }}
                      >
                        {letter}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="glass-card progress-section-card progress-panel">
          <div className="progress-card-title progress-card-title-spread">
            <span className="progress-card-title-group">
              <span className="progress-card-icon progress-card-icon--cyan">
                <Icon icon="ph:clock-countdown" />
              </span>
              Recent Sessions
            </span>
            <Link to="/parent/appointments" className="progress-view-all">
              View All →
            </Link>
          </div>
          <div className="progress-session-log">
            {progress.recentSessions.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-faint)' }}>No completed sessions yet.</p>
            ) : (
              progress.recentSessions.map((s) => {
                const sColor = subjectColorMap[s.subject] ?? '#71717a'
                return (
                  <div key={s.id} className="progress-session-item">
                    <div
                      className="progress-session-icon"
                      style={{ background: `${sColor}15` }}
                    >
                      <Icon icon="ph:video-camera-fill" style={{ color: sColor, fontSize: 16 }} />
                    </div>
                    <div className="progress-session-info">
                      <div className="progress-session-subject">{s.subject}</div>
                      <div className="progress-session-meta">
                        <span>{s.tutor}</span>
                        <span style={{ color: 'var(--text-ghost)' }}>·</span>
                        <span>
                          {s.date} · {s.time}
                        </span>
                        <span style={{ color: 'var(--text-ghost)' }}>·</span>
                        <span>{s.dur}</span>
                        <span className="progress-session-mode">
                          <Icon
                            icon={s.mode === 'Online' ? 'ph:video-camera' : 'ph:map-pin'}
                            width={9}
                          />
                          {s.mode}
                        </span>
                      </div>
                    </div>
                    <Icon
                      icon="ph:check-circle-fill"
                      style={{ color: '#10b981', fontSize: 16, flexShrink: 0 }}
                    />
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export function ParentProgressPage() {
  const { children, appointments, assignments, loading } = useParentShell()
  const [searchParams] = useSearchParams()
  const childParam = searchParams.get('child')
  const [activeView, setActiveView] = useState<ActiveView>('overview')
  const [mounted, setMounted] = useState(false)
  const [gradesByUid, setGradesByUid] = useState<Record<string, string>>({})
  const [ratingsByUid, setRatingsByUid] = useState<Record<string, number[]>>({})

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!childParam || loading) return
    if (children.some((c) => c.uid === childParam)) {
      setActiveView(childParam)
    }
  }, [childParam, children, loading])

  useEffect(() => {
    if (children.length === 0) return
    let cancelled = false

    async function loadMeta() {
      const gradeEntries = await Promise.all(
        children.map(async (c) => {
          const profile = await getStudentProfile(c.uid).catch(() => null)
          return [c.uid, profile?.grade ?? ''] as const
        }),
      )
      const ratingEntries = await Promise.all(
        children.map(async (c) => {
          const ratings = await listRatingsByRater(c.uid).catch(() => [])
          return [c.uid, ratings.map((r) => r.rating)] as const
        }),
      )
      if (!cancelled) {
        setGradesByUid(Object.fromEntries(gradeEntries))
        setRatingsByUid(Object.fromEntries(ratingEntries))
      }
    }

    loadMeta()
    return () => {
      cancelled = true
    }
  }, [children])

  const bundles = useMemo((): ChildBundle[] => {
    return children.map((student) => {
      const { color, colorAlt } = getParentChildTheme(student.displayName)
      const childAppts = filterByStudent(appointments, student.uid)
      const childAssigns = filterByStudent(assignments, student.uid)
      const progress = buildStudentProgress(
        childAppts,
        childAssigns,
        ratingsByUid[student.uid] ?? [],
      )
      return {
        student,
        gradeLabel: gradesByUid[student.uid] ?? '',
        initials: getInitials(student.displayName),
        color,
        colorAlt,
        progress,
      }
    })
  }, [children, appointments, assignments, gradesByUid, ratingsByUid])

  const activeBundle = bundles.find((b) => b.student.uid === activeView)

  function selectView(id: ActiveView) {
    setActiveView(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading progress reports..." size="sm" variant="parent" />
      </div>
    )
  }

  if (children.length === 0) {
    return (
      <>
        <div className="progress-page-header">
          <div className="progress-page-breadcrumb">
            <Link to="/parent" className="progress-page-breadcrumb-muted">
              Dashboard
            </Link>
            <Icon icon="ph:caret-right" style={{ color: 'var(--text-ghost)', fontSize: 10 }} />
            <span className="progress-page-breadcrumb-active">Progress Reports</span>
          </div>
          <h1 className="progress-page-title">Progress Reports</h1>
          <p className="progress-page-subtitle">
            Sessions, assignment completion, and grades for linked children
          </p>
        </div>
        <EmptyState
          title="No students linked yet"
          description="Link your child's account to view sessions, assignment completion, and grades."
          actionLabel="Link a student"
          actionTo="/parent/children"
          variant="parent"
        />
      </>
    )
  }

  return (
    <div className="progress-page is-mounted">
      <div className="progress-page-header">
        <div className="progress-page-breadcrumb">
          <Link to="/parent" className="progress-page-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" style={{ color: 'var(--text-ghost)', fontSize: 10 }} />
          {activeView === 'overview' ? (
            <span className="progress-page-breadcrumb-active">Progress Reports</span>
          ) : (
            <>
              <button
                type="button"
                className="parent-progress-breadcrumb-link progress-page-breadcrumb-muted"
                onClick={() => selectView('overview')}
              >
                Progress Reports
              </button>
              <Icon icon="ph:caret-right" style={{ color: 'var(--text-ghost)', fontSize: 10 }} />
              <span className="progress-page-breadcrumb-active">
                {activeBundle?.student.displayName}
              </span>
            </>
          )}
        </div>
        <div className="progress-page-header-row">
          {activeView === 'overview' ? (
            <div>
              <h1 className="progress-page-title">Progress Reports</h1>
              <p className="progress-page-subtitle">
                Sessions, assignment completion, and grades for linked children
              </p>
            </div>
          ) : activeBundle ? (
            <div className="parent-progress-child-header">
              <div
                className="parent-progress-child-header-avatar"
                style={{
                  background: `linear-gradient(135deg, ${activeBundle.color}, ${activeBundle.colorAlt})`,
                }}
              >
                {activeBundle.initials}
              </div>
              <div>
                <h1 className="progress-page-title">{activeBundle.student.displayName}&apos;s Progress</h1>
                <p className="progress-page-subtitle">
                  {activeBundle.gradeLabel || 'Student'} · Sessions, assignments, and grades
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <ChildTabs bundles={bundles} activeView={activeView} onSelect={selectView} />

      {activeView === 'overview' ? (
        <OverviewView
          bundles={bundles}
          appointments={appointments}
          onSelectChild={(id) => selectView(id)}
        />
      ) : activeBundle ? (
        <ChildDetailView bundle={activeBundle} mounted={mounted} />
      ) : (
        <EmptyState
          title="Child not found"
          description="Select a linked child from the tabs above."
          variant="parent"
        />
      )}
    </div>
  )
}

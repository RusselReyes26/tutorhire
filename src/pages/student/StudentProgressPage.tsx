import { Icon } from '@iconify/react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProgressRing } from '@/components/progress/ProgressRing'
import { useAuth } from '@/context/AuthContext'
import { useStudentShell } from '@/context/StudentShellContext'
import { useAnimatedCounter } from '@/hooks/useAnimatedCounter'
import { listRatingsByRater } from '@/services/ratings'
import {
  buildStudentProgress,
  buildWeeklyStudyHours,
  WEEK_DAYS,
  gradeColor,
  gradeLetter,
  gradeBandLabel,
  type SubjectProgress,
} from '@/utils/progressData'
import '@/styles/progress.css'

type TopicTab = 'all' | 'mastered' | 'in-progress'

function SubjectProgressCard({ subject, animate }: { subject: SubjectProgress; animate: boolean }) {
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

function WeeklyChart({
  animate,
  thisWeek,
  lastWeek,
}: {
  animate: boolean
  thisWeek: number[]
  lastWeek: number[]
}) {
  const maxVal = Math.max(...thisWeek, ...lastWeek, 1)
  const maxH = 100
  const [heights, setHeights] = useState<{ last: number; this: number }[]>(
    WEEK_DAYS.map(() => ({ last: 3, this: 3 })),
  )

  useEffect(() => {
    if (!animate) return
    const t = setTimeout(() => {
      setHeights(
        WEEK_DAYS.map((_, i) => ({
          last: Math.max(3, (lastWeek[i] / maxVal) * maxH),
          this: Math.max(3, (thisWeek[i] / maxVal) * maxH),
        })),
      )
    }, 400)
    return () => clearTimeout(t)
  }, [animate, maxVal, thisWeek, lastWeek])

  return (
    <div className="progress-weekly-chart">
      {WEEK_DAYS.map((day, i) => (
        <div key={day} className="progress-weekly-col">
          <div className="progress-weekly-bars">
            <div
              className="progress-weekly-bar last"
              style={{ height: `${heights[i].last}px` }}
            />
            <div
              className="progress-weekly-bar this"
              style={{ height: `${heights[i].this}px` }}
            />
          </div>
          <div className="progress-weekly-day">{day}</div>
        </div>
      ))}
    </div>
  )
}

function GradeBarChart({
  grades,
  animate,
}: {
  grades: ReturnType<typeof buildStudentProgress>['gradeHistory']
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
    return (
      <p className="progress-grade-chart-empty">No graded assignments yet.</p>
    )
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

export function StudentProgressPage() {
  const { profile } = useAuth()
  const { appointments, assignments, loading } = useStudentShell()
  const [topicTab, setTopicTab] = useState<TopicTab>('all')
  const [mounted, setMounted] = useState(false)
  const [givenRatings, setGivenRatings] = useState<number[]>([])

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!profile) return
    listRatingsByRater(profile.uid)
      .then((ratings) => setGivenRatings(ratings.map((r) => r.rating)))
      .catch(() => setGivenRatings([]))
  }, [profile])

  const data = useMemo(
    () => buildStudentProgress(appointments, assignments, givenRatings),
    [appointments, assignments, givenRatings],
  )

  const weeklyHours = useMemo(() => buildWeeklyStudyHours(appointments), [appointments])

  const assignmentPctDisplay = useAnimatedCounter(data.assignmentCompletionPct, mounted, {
    suffix: '%',
  })
  const sessionActivityDisplay = useAnimatedCounter(data.sessionActivityPct, mounted, {
    suffix: '%',
  })
  const sessionsDisplay = useAnimatedCounter(data.sessionsCompleted, mounted)
  const hoursDisplay = useAnimatedCounter(data.totalHrs, mounted, { decimals: 1 })
  const avgGradeDisplay = useAnimatedCounter(data.avgGrade ?? 0, mounted, {
    suffix: data.avgGrade !== null ? '%' : '',
  })
  const streakDisplay = useAnimatedCounter(data.dayStreak, mounted)
  const ratingDisplay = useAnimatedCounter(data.avgRatingGiven ?? 0, mounted, {
    decimals: 1,
  })

  const subjectColorMap = useMemo(
    () => Object.fromEntries(data.subjects.map((s) => [s.name, s.color])),
    [data.subjects],
  )

  const allTopics = useMemo(() => {
    const items: { name: string; subject: string; color: string; mastered: boolean }[] = []
    for (const s of data.subjects) {
      for (const t of s.topics) {
        items.push({
          name: t,
          subject: s.name,
          color: s.color,
          mastered: s.mastered.includes(t),
        })
      }
    }
    return items
  }, [data.subjects])

  const filteredTopics = useMemo(() => {
    if (topicTab === 'mastered') return allTopics.filter((t) => t.mastered)
    if (topicTab === 'in-progress') return allTopics.filter((t) => !t.mastered)
    return allTopics
  }, [allTopics, topicTab])

  const heatmapLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <div className={`progress-page${mounted ? ' is-mounted' : ''}`}>
      <div className="progress-page-header progress-reveal" style={{ ['--reveal-delay' as string]: '0ms' }}>
        <div className="progress-page-breadcrumb">
          <Link to="/student" className="progress-page-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" style={{ color: 'var(--text-ghost)', fontSize: 10 }} />
          <span className="progress-page-breadcrumb-active">My Progress</span>
        </div>
        <div className="progress-page-header-row">
          <div>
            <h1 className="progress-page-title">My Progress</h1>
            <p className="progress-page-subtitle">
              Sessions, assignment completion, and grades
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="progress-loading" aria-busy="true" aria-label="Loading progress">
          <div className="progress-loading-bar" />
          <div className="progress-loading-grid">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="progress-loading-card" />
            ))}
          </div>
          <div className="progress-loading-panel" />
        </div>
      ) : (
        <>
          <div
            className="progress-stats-top progress-reveal"
            style={{ ['--reveal-delay' as string]: '60ms' }}
          >
            <div className="glass-card progress-stat-card progress-stat-card--sessions">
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
                {data.avgGrade !== null ? avgGradeDisplay : '—'}
              </div>
              <div className="progress-stat-label">Avg. assignment grade</div>
            </div>
            <div className="glass-card progress-stat-card progress-stat-card--streak">
              <div className="progress-stat-icon">
                <Icon icon="ph:fire-fill" className="progress-stat-icon-glyph" />
              </div>
              <div className="progress-stat-value progress-count-anim">{streakDisplay}</div>
              <div className="progress-stat-label">Session-day streak</div>
            </div>
            <div className="glass-card progress-stat-card progress-stat-card--rating">
              <div className="progress-stat-icon">
                <Icon icon="ph:star-fill" className="progress-stat-icon-glyph" />
              </div>
              <div className="progress-stat-value progress-count-anim">
                {data.avgRatingGiven !== null ? ratingDisplay : '—'}
              </div>
              <div className="progress-stat-label">Avg. rating you gave</div>
            </div>
          </div>

          <div
            className="glass-card progress-dual-card progress-reveal"
            style={{ ['--reveal-delay' as string]: '120ms' }}
          >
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
                    percent={data.hasAssignments ? data.assignmentCompletionPct : 0}
                    size={132}
                    strokeWidth={10}
                    color="#8b5cf6"
                    delay={500}
                    label={
                      <>
                        <div className="progress-overall-pct progress-dual-pct">
                          {data.hasAssignments ? assignmentPctDisplay : '—'}
                        </div>
                        <div className="progress-overall-pct-label">Done</div>
                      </>
                    }
                  />
                </div>
                <p className="progress-dual-detail">
                  {data.hasAssignments
                    ? `${data.assignmentsLabel} submitted or graded`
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
                    percent={data.sessionActivityPct}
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
                  {data.sessionsCompleted} completed · {data.sessionsThisMonth} this month
                </p>
                <p className="progress-overall-hint">
                  Based on completed sessions (5% each, capped at 100%)
                </p>
              </div>
            </div>
          </div>

          <div
            className="progress-main-grid progress-reveal"
            style={{ ['--reveal-delay' as string]: '180ms' }}
          >
            <div className="glass-card progress-heatmap-wrap progress-panel">
              <div className="progress-card-title progress-card-title-tight">
                <span className="progress-card-icon progress-card-icon--cyan">
                  <Icon icon="ph:grid-four" width={15} height={15} />
                </span>
                Activity (Last 12 Weeks)
              </div>
              <div className="progress-heatmap-grid">
                {data.heatmap.map((level, i) => {
                  const weekStart = i % 7 === 0
                  return (
                    <div
                      key={i}
                      className={`progress-heat-cell progress-heat-${level}`}
                      style={weekStart ? { marginLeft: 4 } : undefined}
                      title={`Week ${Math.floor(i / 7) + 1}, ${heatmapLabels[i % 7]}: ${
                        level === 0
                          ? 'No activity'
                          : level === 1
                            ? 'Light'
                            : level === 2
                              ? 'Moderate'
                              : level === 3
                                ? 'Active'
                                : 'Very active'
                      }`}
                    />
                  )
                })}
              </div>
              <div className="progress-heatmap-legend">
                <span className="progress-heatmap-legend-label">Less</span>
                {[0, 1, 2, 3, 4].map((l) => (
                  <div
                    key={l}
                    className={`progress-heat-cell progress-heat-${l} progress-heatmap-legend-cell`}
                  />
                ))}
                <span className="progress-heatmap-legend-label">More</span>
              </div>
            </div>

            <div className="glass-card progress-subjects-card progress-panel">
              <div className="progress-card-title">
                <span className="progress-card-icon progress-card-icon--violet">
                  <Icon icon="ph:books" />
                </span>
                Subject breakdown
              </div>
              <div className="progress-subject-grid">
                {data.subjects.map((subject) => (
                  <SubjectProgressCard key={subject.name} subject={subject} animate={mounted} />
                ))}
              </div>
            </div>
          </div>

          <div
            className="progress-sub-grid progress-reveal"
            style={{ ['--reveal-delay' as string]: '240ms' }}
          >
            <div className="glass-card progress-section-card progress-panel">
              <div className="progress-card-title progress-card-title-spread">
                <span className="progress-card-title-group">
                  <span className="progress-card-icon progress-card-icon--amber">
                    <Icon icon="ph:exam" />
                  </span>
                  Assignment grades
                </span>
                <span className="progress-avg-badge">
                  Avg: {data.avgGrade !== null ? `${data.avgGrade}%` : '—'}
                </span>
              </div>
              <GradeBarChart grades={data.gradeHistory} animate={mounted} />
              <div className="progress-grade-list-divider">
                <div className="progress-grade-list-label">Recent Grades</div>
                {data.gradeHistory.map((g) => {
                  const pct = Math.round((g.score / g.total) * 100)
                  const color = gradeColor(pct)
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
                        <span className="progress-grade-score" style={{ color }}>
                          {g.score}/{g.total}
                        </span>
                        <span
                          className="progress-grade-letter"
                          style={{ background: `${color}18`, color }}
                          title={gradeBandLabel(pct)}
                        >
                          {letter}
                        </span>
                      </div>
                    </div>
                  )
                })}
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
                <Link to="/student/appointments" className="progress-view-all">
                  View All →
                </Link>
              </div>
              <div className="progress-session-log">
                {data.recentSessions.map((s) => {
                  const color = subjectColorMap[s.subject] ?? '#71717a'
                  return (
                    <div key={s.id} className="progress-session-item">
                      <div
                        className="progress-session-icon"
                        style={{ background: `${color}15`, color }}
                      >
                        <Icon icon="ph:video-camera-fill" width={16} />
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
                        className="progress-session-check"
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div
            className="progress-main-grid progress-reveal"
            style={{ ['--reveal-delay' as string]: '300ms' }}
          >
            <div className="glass-card progress-section-card progress-panel">
              <div className="progress-card-title">
                <span className="progress-card-icon progress-card-icon--emerald">
                  <Icon icon="ph:check-square" />
                </span>
                Assignment results
              </div>
              <div className="progress-topic-tabs">
                {(
                  [
                    ['all', 'All'],
                    ['mastered', 'Scored ≥75%'],
                    ['in-progress', 'Below 75% / pending'],
                  ] as const
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    className={`progress-tab-btn${topicTab === tab ? ' active' : ''}`}
                    onClick={() => setTopicTab(tab)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="progress-topics-list">
                {filteredTopics.length === 0 ? (
                  <div className="progress-topics-empty">No assignments in this category</div>
                ) : (
                  filteredTopics.map((t) => (
                    <div key={`${t.subject}-${t.name}`} className="progress-topic-item">
                      <div
                        className="progress-topic-dot"
                        style={{ background: t.mastered ? '#10b981' : `${t.color}40` }}
                      />
                      <span
                        className={`progress-topic-name ${t.mastered ? 'mastered' : 'active'}`}
                      >
                        {t.name}
                      </span>
                      <span className="progress-topic-subject">{t.subject}</span>
                      {t.mastered ? (
                        <Icon
                          icon="ph:check-circle-fill"
                          style={{ color: '#10b981', fontSize: 14, flexShrink: 0 }}
                        />
                      ) : (
                        <Icon
                          icon="ph:circle-dashed"
                          style={{ color: 'var(--text-ghost)', fontSize: 14, flexShrink: 0 }}
                        />
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="glass-card progress-section-card progress-panel">
              <div className="progress-card-title progress-card-title-spread">
                <span className="progress-card-title-group">
                  <span className="progress-card-icon progress-card-icon--amber">
                    <Icon icon="ph:medal" />
                  </span>
                  Achievements
                </span>
                <span className="progress-unlock-count">
                  {data.unlockedCount}/10 unlocked
                </span>
              </div>
              <div className="progress-achieve-grid">
                {data.achievements.map((a) => (
                  <div
                    key={a.name}
                    className={`progress-achievement-card${a.unlocked ? ' unlocked' : ' locked'}`}
                    title={a.desc}
                  >
                    <div
                      className="progress-achievement-icon"
                      style={{
                        background: a.unlocked ? a.bg : 'var(--bg-inset)',
                        border: a.unlocked
                          ? '1px solid transparent'
                          : '1px solid var(--border-default)',
                        fontSize: a.unlocked ? 22 : 18,
                      }}
                    >
                      {a.unlocked ? (
                        a.icon
                      ) : (
                        <Icon
                          icon="ph:lock-simple"
                          style={{ color: 'var(--text-ghost)', fontSize: 18 }}
                        />
                      )}
                    </div>
                    <div
                      className="progress-achievement-name"
                      style={{
                        color: a.unlocked ? 'var(--text-secondary)' : 'var(--text-ghost)',
                      }}
                    >
                      {a.name}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            className="glass-card progress-section-card progress-panel progress-reveal"
            style={{ marginBottom: 24, ['--reveal-delay' as string]: '360ms' }}
          >
            <div className="progress-card-title progress-card-title-spread">
              <span className="progress-card-title-group">
                <span className="progress-card-icon progress-card-icon--cyan">
                  <Icon icon="ph:chart-bar" />
                </span>
                Weekly session hours
              </span>
              <div className="progress-weekly-legend">
                <span className="progress-weekly-legend-item">
                  <span className="progress-weekly-legend-swatch this" />
                  This Week
                </span>
                <span className="progress-weekly-legend-item">
                  <span className="progress-weekly-legend-swatch last" />
                  Last Week
                </span>
              </div>
            </div>
            <WeeklyChart
              animate={mounted}
              thisWeek={weeklyHours.thisWeek}
              lastWeek={weeklyHours.lastWeek}
            />
          </div>
        </>
      )}
    </div>
  )
}

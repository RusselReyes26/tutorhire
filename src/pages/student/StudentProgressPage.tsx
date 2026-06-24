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

  return (
    <div className="progress-subject-item">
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
            {subject.sessions} sessions · {subject.hrs}hrs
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
          {subject.mastered.length}/{subject.topics.length} topics mastered
        </span>
        <span className="progress-subject-grade" style={{ color: subject.color }}>
          {subject.grade !== null ? `${subject.grade}%` : '—'}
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
  const maxH = 116
  const [barHeights, setBarHeights] = useState<number[]>(grades.map(() => 0))

  useEffect(() => {
    if (!animate) return
    const t = setTimeout(() => {
      setBarHeights(
        grades.map((g) => {
          const pct = Math.round((g.score / g.total) * 100)
          return Math.max(4, (pct / 100) * maxH)
        }),
      )
    }, 300)
    return () => clearTimeout(t)
  }, [animate, grades])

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
              style={{ height: `${barHeights[i]}px`, background: color }}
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

  const overallPctDisplay = useAnimatedCounter(data.overallPct, mounted, { suffix: '%' })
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
    <>
      <div className="progress-page-header">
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
              Track your learning journey across all subjects
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Loading progress...</p>
      ) : (
        <>
          <div className="progress-stats-top">
            <div className="glass-card progress-stat-card">
              <div className="progress-stat-icon" style={{ background: 'rgba(6,182,212,.1)' }}>
                <Icon icon="ph:video-camera-fill" style={{ color: '#06b6d4', fontSize: 22 }} />
              </div>
              <div className="progress-stat-value progress-count-anim">{sessionsDisplay}</div>
              <div className="progress-stat-label">Sessions Completed</div>
            </div>
            <div className="glass-card progress-stat-card">
              <div className="progress-stat-icon" style={{ background: 'rgba(139,92,246,.1)' }}>
                <Icon icon="ph:clock-fill" style={{ color: '#8b5cf6', fontSize: 22 }} />
              </div>
              <div className="progress-stat-value progress-count-anim">
                {hoursDisplay}
                <span className="progress-stat-value-suffix">hrs</span>
              </div>
              <div className="progress-stat-label">Total Learning Time</div>
            </div>
            <div className="glass-card progress-stat-card">
              <div className="progress-stat-icon" style={{ background: 'rgba(16,185,129,.1)' }}>
                <Icon icon="ph:trophy-fill" style={{ color: '#10b981', fontSize: 22 }} />
              </div>
              <div className="progress-stat-value progress-count-anim">
                {data.avgGrade !== null ? avgGradeDisplay : '—'}
              </div>
              <div className="progress-stat-label">Average Grade</div>
            </div>
            <div className="glass-card progress-stat-card">
              <div className="progress-stat-icon" style={{ background: 'rgba(245,158,11,.1)' }}>
                <Icon icon="ph:fire-fill" style={{ color: '#f59e0b', fontSize: 22 }} />
              </div>
              <div className="progress-stat-value progress-count-anim">{streakDisplay}</div>
              <div className="progress-stat-label">Day Streak 🔥</div>
            </div>
            <div className="glass-card progress-stat-card">
              <div className="progress-stat-icon" style={{ background: 'rgba(244,63,94,.1)' }}>
                <Icon icon="ph:star-fill" style={{ color: '#f43f5e', fontSize: 22 }} />
              </div>
              <div className="progress-stat-value progress-count-anim">
                {data.avgRatingGiven !== null ? ratingDisplay : '—'}
              </div>
              <div className="progress-stat-label">Avg. Rating Given</div>
            </div>
          </div>

          <div className="progress-main-grid">
            <div className="progress-left-col">
              <div className="glass-card progress-overall-card">
                <div className="progress-card-title" style={{ justifyContent: 'center' }}>
                  Overall Progress
                </div>
                <div className="progress-overall-ring-wrap">
                  <ProgressRing
                    percent={data.overallPct}
                    size={160}
                    strokeWidth={10}
                    gradient
                    delay={500}
                    label={
                      <>
                        <div className="progress-overall-pct">{overallPctDisplay}</div>
                        <div className="progress-overall-pct-label">Complete</div>
                      </>
                    }
                  />
                </div>
                <div className="progress-mini-stats">
                  <div className="progress-mini-stat">
                    <div className="progress-mini-stat-label">Assignments</div>
                    <div className="progress-mini-stat-value">
                      {data.assignmentsLabel.split('/')[0]}
                      <span className="progress-mini-stat-denom">
                        /{data.assignmentsLabel.split('/')[1]}
                      </span>
                    </div>
                  </div>
                  <div className="progress-mini-stat">
                    <div className="progress-mini-stat-label">This Month</div>
                    <div className="progress-mini-stat-value">
                      {data.sessionsThisMonth}
                      <span className="progress-mini-stat-denom"> sessions</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="glass-card progress-heatmap-wrap">
                <div className="progress-card-title progress-card-title-tight">
                  <Icon icon="ph:calendar-heat-map" style={{ color: '#06b6d4', fontSize: 16 }} />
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
            </div>

            <div className="glass-card progress-subjects-card">
              <div className="progress-card-title">
                <Icon icon="ph:books" style={{ color: '#8b5cf6', fontSize: 16 }} />
                Subject Progress
              </div>
              <div className="progress-subject-grid">
                {data.subjects.map((subject) => (
                  <SubjectProgressCard key={subject.name} subject={subject} animate={mounted} />
                ))}
              </div>
            </div>
          </div>

          <div className="progress-sub-grid">
            <div className="glass-card progress-section-card">
              <div className="progress-card-title progress-card-title-spread">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Icon icon="ph:exam" style={{ color: '#f59e0b', fontSize: 16 }} />
                  Grade History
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
                        >
                          {letter}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="glass-card progress-section-card">
              <div className="progress-card-title progress-card-title-spread">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Icon icon="ph:clock-countdown" style={{ color: '#06b6d4', fontSize: 16 }} />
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
                        style={{ background: `${color}15` }}
                      >
                        <Icon icon="ph:video-camera-fill" style={{ color, fontSize: 16 }} />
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
                })}
              </div>
            </div>
          </div>

          <div className="progress-main-grid">
            <div className="glass-card progress-section-card">
              <div className="progress-card-title">
                <Icon icon="ph:check-square" style={{ color: '#10b981', fontSize: 16 }} />
                Topics Covered
              </div>
              <div className="progress-topic-tabs">
                {(
                  [
                    ['all', 'All'],
                    ['mastered', 'Mastered'],
                    ['in-progress', 'In Progress'],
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
                  <div className="progress-topics-empty">No topics in this category</div>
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

            <div className="glass-card progress-section-card">
              <div className="progress-card-title progress-card-title-spread">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Icon icon="ph:medal" style={{ color: '#f59e0b', fontSize: 16 }} />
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
                    className={`progress-achievement-card${a.unlocked ? '' : ' locked'}`}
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

          <div className="glass-card progress-section-card" style={{ marginBottom: 24 }}>
            <div className="progress-card-title progress-card-title-spread">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon icon="ph:chart-bar" style={{ color: '#06b6d4', fontSize: 16 }} />
                Weekly Study Hours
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
    </>
  )
}

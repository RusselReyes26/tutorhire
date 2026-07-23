import { Icon } from '@iconify/react'
import { useState } from 'react'
import {
  DASHBOARD_PREVIEW_BY_ROLE,
  DASHBOARD_PREVIEW_ROLES,
  type DashboardPreviewRole,
} from '../landingData'
import { TutorHireRobot } from '@/components/tutorial/TutorHireRobot'

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const

function buildCalendarCells(calendar: {
  startOffset: number
  daysInMonth: number
  today: number
  eventDays: readonly number[]
}) {
  const { startOffset, daysInMonth, today, eventDays } = calendar
  const cells: { key: string; day: number | null; today?: boolean; hasEvent?: boolean }[] = []

  for (let i = 0; i < startOffset; i += 1) {
    cells.push({ key: `pad-${i}`, day: null })
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      key: `day-${day}`,
      day,
      today: day === today,
      hasEvent: eventDays.includes(day),
    })
  }

  return cells
}

function SessionRow({
  session,
}: {
  session: {
    subject: string
    withLabel: string
    when: string
    duration?: string
    mode?: 'online' | 'face'
    initials: string
    avatarColor: string
    avatarBg: string
    action: string
  }
}) {
  return (
    <div className="landing-dashboard__appt-row">
      <div
        className="landing-dashboard__appt-avatar"
        style={{ background: session.avatarBg, color: session.avatarColor }}
      >
        {session.initials}
      </div>
      <div className="landing-dashboard__appt-info">
        <div className="landing-dashboard__appt-top">
          <span className="landing-dashboard__appt-subject">{session.subject}</span>
          {session.mode && (
            <span
              className={`landing-dashboard__tag${session.mode === 'online' ? ' landing-dashboard__tag--online' : ' landing-dashboard__tag--face'}`}
            >
              <Icon icon={session.mode === 'online' ? 'ph:video-camera' : 'ph:map-pin'} width={10} aria-hidden />
              {session.mode === 'online' ? 'Online' : 'Face-to-Face'}
            </span>
          )}
        </div>
        <p className="landing-dashboard__appt-meta">
          <span>with {session.withLabel}</span>
          <span aria-hidden>·</span>
          <span>{session.when}</span>
          {session.duration && (
            <>
              <span aria-hidden>·</span>
              <span>{session.duration}</span>
            </>
          )}
        </p>
      </div>
      <span className="landing-dashboard__appt-action">{session.action}</span>
    </div>
  )
}

function StudentPanels({ mock }: { mock: (typeof DASHBOARD_PREVIEW_BY_ROLE)['student'] }) {
  const calendarCells = buildCalendarCells(mock.calendar)

  return (
    <>
      <div className="landing-dashboard__main">
        <div className="landing-dashboard__panel landing-glass landing-glass--hover">
          <div className="landing-dashboard__panel-head">
            <p className="landing-dashboard__panel-title">
              <Icon icon="ph:calendar-check" width={16} aria-hidden />
              Upcoming Sessions
            </p>
            <span className="landing-dashboard__panel-link">View All →</span>
          </div>
          <div className="landing-dashboard__panel-body">
            {mock.upcomingSessions.map((session) => (
              <SessionRow key={session.subject} session={session} />
            ))}
          </div>
        </div>

        <div className="landing-dashboard__panel landing-dashboard__panel--calendar landing-glass landing-glass--hover">
          <div className="landing-dashboard__panel-head">
            <p className="landing-dashboard__panel-title">
              <Icon icon="ph:calendar-blank" width={16} aria-hidden />
              {mock.calendar.monthLabel}
            </p>
          </div>
          <div className="landing-dashboard__calendar">
            <div className="landing-dashboard__cal-weekdays">
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="landing-dashboard__cal-grid">
              {calendarCells.map((cell) =>
                cell.day === null ? (
                  <span key={cell.key} className="landing-dashboard__cal-day landing-dashboard__cal-day--empty" aria-hidden />
                ) : (
                  <span
                    key={cell.key}
                    className={[
                      'landing-dashboard__cal-day',
                      cell.today ? 'landing-dashboard__cal-day--today' : '',
                      cell.hasEvent ? 'landing-dashboard__cal-day--event' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {cell.day}
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="landing-dashboard__bottom">
        <div className="landing-dashboard__panel landing-glass landing-glass--hover">
          <div className="landing-dashboard__panel-head">
            <p className="landing-dashboard__panel-title">
              <Icon icon="ph:notebook" width={16} aria-hidden />
              Pending Assignments
            </p>
            <span className="landing-dashboard__panel-link">View All →</span>
          </div>
          <div className="landing-dashboard__panel-body">
            {mock.pendingAssignments.map((item) => (
              <div key={item.title} className="landing-dashboard__assign-item">
                <span className="landing-dashboard__assign-dot" aria-hidden />
                <div className="landing-dashboard__assign-body">
                  <div className="landing-dashboard__assign-top">
                    <span className="landing-dashboard__assign-title">{item.title}</span>
                    <span
                      className="landing-dashboard__tag"
                      style={{ background: item.dueBg, color: item.dueColor }}
                    >
                      {item.dueLabel}
                    </span>
                  </div>
                  <p className="landing-dashboard__assign-meta">{item.meta}</p>
                  <div className="landing-dashboard__progress-bar">
                    <div
                      className="landing-dashboard__progress-fill"
                      style={{ width: `${item.progress}%`, background: 'linear-gradient(90deg, #f43f5e, #fb923c)' }}
                    />
                  </div>
                  <p className="landing-dashboard__assign-status">In progress</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="landing-dashboard__panel landing-glass landing-glass--hover">
          <div className="landing-dashboard__panel-head">
            <p className="landing-dashboard__panel-title">
              <Icon icon="ph:chart-line-up" width={16} aria-hidden />
              Subject activity
            </p>
            <span className="landing-dashboard__panel-link">Full Report →</span>
          </div>
          <div className="landing-dashboard__panel-body">
            {mock.learningProgress.map((row) => (
              <div key={row.name} className="landing-dashboard__progress-row">
                <div className="landing-dashboard__progress-top">
                  <span className="landing-dashboard__progress-name">
                    <span className="landing-dashboard__progress-dot" style={{ background: row.color }} aria-hidden />
                    {row.name}
                  </span>
                  <span className="landing-dashboard__progress-pct" style={{ color: row.color }}>
                    {row.pct}%
                  </span>
                </div>
                <div className="landing-dashboard__progress-bar">
                  <div
                    className="landing-dashboard__progress-fill"
                    style={{ width: `${row.pct}%`, background: row.gradient }}
                  />
                </div>
                {'label' in row && row.label ? (
                  <p className="landing-dashboard__progress-metric">{row.label}</p>
                ) : null}
              </div>
            ))}

            <div className="landing-dashboard__activity">
              <p className="landing-dashboard__activity-label">Recent Activity</p>
              {mock.recentActivity.map((item) => (
                <div key={item.text} className="landing-dashboard__activity-item">
                  <div className="landing-dashboard__activity-icon" style={{ background: item.bg }}>
                    <Icon icon={item.icon} style={{ color: item.color, fontSize: 14 }} aria-hidden />
                  </div>
                  <div>
                    <p className="landing-dashboard__activity-text">{item.text}</p>
                    <p className="landing-dashboard__activity-time">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

function ParentPanels({ mock }: { mock: (typeof DASHBOARD_PREVIEW_BY_ROLE)['parent'] }) {
  return (
    <>
      <div className="landing-dashboard__main landing-dashboard__main--single">
        <div className="landing-dashboard__panel landing-glass landing-glass--hover">
          <div className="landing-dashboard__panel-head">
            <p className="landing-dashboard__panel-title">
              <Icon icon="ph:users-three" width={16} aria-hidden />
              Children Overview
            </p>
            <span className="landing-dashboard__panel-link">Manage Children →</span>
          </div>
          <div className="landing-dashboard__children-grid">
            {mock.children.map((child) => (
              <div key={child.name} className="landing-dashboard__child-card landing-glass">
                <div className="landing-dashboard__child-head">
                  <div
                    className="landing-dashboard__appt-avatar"
                    style={{ background: child.avatarBg, color: child.avatarColor }}
                  >
                    {child.initials}
                  </div>
                  <div>
                    <p className="landing-dashboard__child-name">{child.name}</p>
                    <p className="landing-dashboard__child-email">{child.email}</p>
                  </div>
                </div>
                <dl className="landing-dashboard__child-stats">
                  <div>
                    <dt>Upcoming sessions</dt>
                    <dd>{child.upcoming}</dd>
                  </div>
                  <div>
                    <dt>Pending work</dt>
                    <dd>{child.pending}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="landing-dashboard__bottom landing-dashboard__bottom--single">
        <div className="landing-dashboard__panel landing-glass landing-glass--hover">
          <div className="landing-dashboard__panel-head">
            <p className="landing-dashboard__panel-title">
              <Icon icon="ph:calendar-check" width={16} aria-hidden />
              Family Upcoming Sessions
            </p>
            <span className="landing-dashboard__panel-link">View All →</span>
          </div>
          <div className="landing-dashboard__panel-body">
            {mock.upcomingSessions.map((session) => (
              <SessionRow key={`${session.subject}-${session.withLabel}`} session={session} />
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function TutorPanels({ mock }: { mock: (typeof DASHBOARD_PREVIEW_BY_ROLE)['tutor'] }) {
  return (
    <>
      {mock.verified && (
        <div className="landing-dashboard__status-strip landing-glass">
          <span className="landing-dashboard__status-label">Account status</span>
          <span className="landing-dashboard__tag landing-dashboard__tag--verified">
            <Icon icon="ph:seal-check-fill" width={12} aria-hidden />
            Verified
          </span>
        </div>
      )}

      <div className="landing-dashboard__main">
        <div className="landing-dashboard__panel landing-glass landing-glass--hover">
          <div className="landing-dashboard__panel-head">
            <p className="landing-dashboard__panel-title">
              <Icon icon="ph:calendar-check" width={16} aria-hidden />
              Upcoming Sessions
            </p>
            <span className="landing-dashboard__panel-link">View All →</span>
          </div>
          <div className="landing-dashboard__panel-body">
            {mock.upcomingSessions.map((session) => (
              <SessionRow key={`${session.subject}-${session.withLabel}`} session={session} />
            ))}
          </div>
        </div>

        <div className="landing-dashboard__panel landing-glass landing-glass--hover">
          <div className="landing-dashboard__panel-head">
            <p className="landing-dashboard__panel-title">
              <Icon icon="ph:bell-ringing" width={16} aria-hidden />
              Booking Requests
            </p>
            <span className="landing-dashboard__panel-link">Review All →</span>
          </div>
          <div className="landing-dashboard__panel-body">
            {mock.bookingRequests.map((request) => (
              <div key={`${request.subject}-${request.withLabel}`} className="landing-dashboard__appt-row">
                <div className="landing-dashboard__appt-info">
                  <p className="landing-dashboard__appt-subject">{request.subject}</p>
                  <p className="landing-dashboard__appt-meta">
                    <span>{request.withLabel}</span>
                    <span aria-hidden>·</span>
                    <span>{request.when}</span>
                  </p>
                </div>
                <span className="landing-dashboard__appt-action landing-dashboard__appt-action--primary">
                  {request.action}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

export function DashboardPreview() {
  const [activeRole, setActiveRole] = useState<DashboardPreviewRole>('student')
  const mock = DASHBOARD_PREVIEW_BY_ROLE[activeRole]

  return (
    <section id="landing-dashboard" className="landing-section" data-aos="fade-up" aria-labelledby="dashboard-heading">
      <h2 id="dashboard-heading" className="landing-section__title landing-display">
        Your Learning Command Center
      </h2>
      <p className="landing-section__subtitle">
        Students, parents, and tutors each get their own dashboard — sessions, family oversight, and booking tools in one place.
      </p>

      <div className="landing-dashboard">
        <div className="landing-dashboard__mockup landing-glass" aria-label="Dashboard preview">
          <div className="landing-dashboard__preview-badge">
            <Icon icon="ph:monitor-play" width={14} aria-hidden />
            Dashboard preview
          </div>

          <div className="landing-dashboard__role-tabs" role="tablist" aria-label="Dashboard role">
            {DASHBOARD_PREVIEW_ROLES.map((role) => (
              <button
                key={role.id}
                type="button"
                role="tab"
                aria-selected={activeRole === role.id}
                className={`landing-dashboard__role-tab${activeRole === role.id ? ' landing-dashboard__role-tab--active' : ''}`}
                onClick={() => setActiveRole(role.id)}
              >
                <Icon icon={role.icon} width={16} aria-hidden />
                {role.label}
              </button>
            ))}
          </div>

          <div className="landing-dashboard__welcome">
            <div className="landing-dashboard__welcome-copy">
              <p className="landing-dashboard__welcome-meta">
                <span>{mock.greeting}</span>
                <span aria-hidden>·</span>
                <span className="landing-dashboard__welcome-date">{mock.dateLabel}</span>
              </p>
              <h3 className="landing-dashboard__welcome-title">
                {mock.title}
                {mock.titleAccent && <span> {mock.titleAccent}</span>}
              </h3>
              <p className="landing-dashboard__welcome-sub">{mock.subtitle}</p>
            </div>
            <div className="landing-dashboard__welcome-robot" aria-hidden>
              <TutorHireRobot className="tutorhire-robot--dashboard-preview" />
            </div>
          </div>

          <div className="landing-dashboard__stats">
            {mock.stats.map((stat) => (
              <div key={stat.label} className="landing-dashboard__stat landing-glass landing-glass--hover">
                <div className="landing-dashboard__stat-icon" style={{ background: stat.bg }}>
                  <Icon icon={stat.icon} style={{ color: stat.color, fontSize: 20 }} aria-hidden />
                </div>
                <div>
                  <p className="landing-dashboard__stat-value">{stat.value}</p>
                  <p className="landing-dashboard__stat-label">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>

          {activeRole === 'student' && <StudentPanels mock={DASHBOARD_PREVIEW_BY_ROLE.student} />}
          {activeRole === 'parent' && <ParentPanels mock={DASHBOARD_PREVIEW_BY_ROLE.parent} />}
          {activeRole === 'tutor' && <TutorPanels mock={DASHBOARD_PREVIEW_BY_ROLE.tutor} />}
        </div>
      </div>
    </section>
  )
}

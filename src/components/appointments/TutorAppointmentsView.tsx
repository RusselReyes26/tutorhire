import { Icon } from '@iconify/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ElevatedTutorAppointmentCard } from '@/components/appointments/ElevatedTutorAppointmentCard'
import { TutorAppointmentDetailsModal } from '@/components/appointments/TutorAppointmentDetailsModal'
import { TutorAppointmentSummaryStats } from '@/components/appointments/TutorAppointmentSummaryStats'
import { TutorAppointmentsCalendar } from '@/components/appointments/TutorAppointmentsCalendar'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import type { Appointment } from '@/types/appointment'
import type { TutorRating } from '@/types/rating'
import { ReportUserModal, type ReportTarget } from '@/components/reports/ReportUserModal'
import { useTutorShell } from '@/context/TutorShellContext'
import {
  daysUntilDate,
  groupAppointmentsByDate,
  isSameCalendarDay,
  isUpcomingStatus,
} from '@/utils/appointmentDisplay'

type TutorAppointmentTab = 'upcoming' | 'today' | 'completed'

interface TutorAppointmentsViewProps {
  appointments: Appointment[]
  loading: boolean
  error: string
  searchQuery: string
  appointmentsPath: string
  actionsEnabled: boolean
  ratingsByAppointment: Record<string, TutorRating>
  onConfirm: (id: string) => void
  onDecline: (id: string) => void
  onComplete: (id: string) => void
  onMarkBalanceReceived?: (id: string) => void
}

function isPastTutorStatus(status: Appointment['status']): boolean {
  return status === 'completed' || status === 'cancelled' || status === 'declined'
}

export function TutorAppointmentsView({
  appointments,
  loading,
  error,
  searchQuery,
  appointmentsPath,
  actionsEnabled,
  ratingsByAppointment,
  onConfirm,
  onDecline,
  onComplete,
  onMarkBalanceReceived,
}: TutorAppointmentsViewProps) {
  const { showToast } = useTutorShell()
  const [tab, setTab] = useState<TutorAppointmentTab>('upcoming')
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [detailsAppointment, setDetailsAppointment] = useState<Appointment | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null)
  const [reportAppointmentId, setReportAppointmentId] = useState<string | undefined>()

  function openReportForAppointment(appointment: Appointment) {
    setReportTarget({
      userId: appointment.studentId,
      userName: appointment.studentName,
      userRole: 'student',
    })
    setReportAppointmentId(appointment.id)
    setReportOpen(true)
  }

  const bookableAppointments = useMemo(
    () =>
      appointments.filter(
        (appointment) =>
          isUpcomingStatus(appointment.status) || appointment.status === 'completed',
      ),
    [appointments],
  )

  const upcoming = useMemo(
    () =>
      appointments
        .filter((appointment) => isUpcomingStatus(appointment.status))
        .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()),
    [appointments],
  )

  const today = useMemo(() => {
    const now = new Date()
    return appointments
      .filter(
        (appointment) =>
          isUpcomingStatus(appointment.status) &&
          isSameCalendarDay(appointment.scheduledAt, now),
      )
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  }, [appointments])

  const completed = useMemo(
    () =>
      appointments
        .filter((appointment) => isPastTutorStatus(appointment.status))
        .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()),
    [appointments],
  )

  const visible = tab === 'upcoming' ? upcoming : tab === 'today' ? today : completed
  const groupedUpcoming = useMemo(() => groupAppointmentsByDate(upcoming), [upcoming])

  const tabCounts = {
    upcoming: upcoming.length,
    today: today.length,
    completed: completed.length,
  }

  return (
    <>
      <div className="tutor-appt-page-header">
        <div className="tutor-appt-breadcrumb">
          <Link to="/tutor" className="tutor-appt-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="tutor-appt-breadcrumb-active">Appointments</span>
        </div>

        <div className="tutor-appt-header-row">
          <div>
            <h1 className="tutor-page-title">My Appointments</h1>
            <p className="tutor-appt-subtitle">
              Manage upcoming sessions and review past appointments
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setCalendarOpen((open) => !open)}
          >
            <Icon icon="ph:calendar" width={14} />
            {calendarOpen ? 'List View' : 'Calendar View'}
          </button>
        </div>
      </div>

      {searchQuery && (
        <div className="tutor-appt-search-banner">
          <Icon icon="ph:magnifying-glass" width={14} />
          Showing results for &ldquo;{searchQuery}&rdquo;
        </div>
      )}

      {!loading && !error && <TutorAppointmentSummaryStats appointments={appointments} />}

      {calendarOpen && !loading && !error && (
        <TutorAppointmentsCalendar
          appointments={bookableAppointments}
          onSelectDay={(_date, dayAppointments) => {
            if (dayAppointments.length > 0) {
              setDetailsAppointment(dayAppointments[0]!)
            }
          }}
        />
      )}

      {!calendarOpen && (
        <>
          <div className="tutor-appt-tab-bar" role="tablist" aria-label="Appointment views">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'upcoming'}
              className={`tutor-appt-tab-btn${tab === 'upcoming' ? ' active' : ''}`}
              onClick={() => setTab('upcoming')}
            >
              <Icon icon="ph:calendar-dots" width={14} />
              <span className="tutor-appt-tab-label">Upcoming</span>
              <span className="tutor-appt-tab-count">{tabCounts.upcoming}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'today'}
              className={`tutor-appt-tab-btn${tab === 'today' ? ' active' : ''}`}
              onClick={() => setTab('today')}
            >
              <Icon icon="ph:sun" width={14} />
              <span className="tutor-appt-tab-label">Today</span>
              <span className="tutor-appt-tab-count">{tabCounts.today}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'completed'}
              className={`tutor-appt-tab-btn${tab === 'completed' ? ' active' : ''}`}
              onClick={() => setTab('completed')}
            >
              <Icon icon="ph:check-circle" width={14} />
              <span className="tutor-appt-tab-label">Completed</span>
              <span className="tutor-appt-tab-count">{tabCounts.completed}</span>
            </button>
          </div>

          {loading && (
            <LoadingSpinner label="Loading appointments..." size="sm" variant="tutor" />
          )}

          {error && <div className="tutor-alert-error">{error}</div>}

          {!loading && !error && visible.length === 0 && (
            <div className="tutor-appt-empty">
              <Icon
                icon={
                  tab === 'upcoming'
                    ? 'ph:calendar-dots'
                    : tab === 'today'
                      ? 'ph:sun'
                      : 'ph:check-circle'
                }
                className="tutor-appt-empty-icon"
              />
              <p className="tutor-appt-empty-title">No {tab} appointments</p>
              <p className="tutor-appt-empty-desc">
                {tab === 'upcoming'
                  ? 'New booking requests from students will appear here.'
                  : tab === 'today'
                    ? 'You have no sessions scheduled for today.'
                    : 'Your completed and cancelled sessions will appear here.'}
              </p>
            </div>
          )}

          {!loading && !error && visible.length > 0 && tab === 'upcoming' && (
            <div className="tutor-appt-list">
              {groupedUpcoming.map((group) => {
                const daysAway = daysUntilDate(group.dateKey)
                return (
                  <div key={group.dateKey}>
                    <div className="tutor-appt-date-divider">
                      <div className="tutor-appt-date-line" />
                      <div className="tutor-appt-date-text">
                        {group.label}
                        {daysAway > 0 && (
                          <span className="tutor-appt-days-away">
                            <Icon icon="ph:sun-horizon" width={11} />
                            In {daysAway} day{daysAway === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      <div className="tutor-appt-date-line" />
                    </div>
                    <div className="tutor-appt-list">
                      {group.items.map((appointment) => (
                        <ElevatedTutorAppointmentCard
                          key={appointment.id}
                          appointment={appointment}
                          appointmentsPath={appointmentsPath}
                          actionsEnabled={actionsEnabled}
                          onConfirm={onConfirm}
                          onDecline={onDecline}
                          onComplete={onComplete}
                          onDetails={setDetailsAppointment}
                          onMarkBalanceReceived={onMarkBalanceReceived}
                          onReport={() => openReportForAppointment(appointment)}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {!loading && !error && visible.length > 0 && tab === 'today' && (
            <div className="tutor-appt-list">
              <div className="tutor-appt-date-divider">
                <div className="tutor-appt-date-line" />
                <div className="tutor-appt-date-text">
                  <span className="tutor-appt-today-marker pulse-glow">
                    <Icon icon="ph:sun-horizon-fill" width={11} />
                    Today — {new Date().toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="tutor-appt-date-line" />
              </div>
              {today.map((appointment) => (
                <ElevatedTutorAppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  appointmentsPath={appointmentsPath}
                  highlightToday
                  actionsEnabled={actionsEnabled}
                  onConfirm={onConfirm}
                  onDecline={onDecline}
                  onComplete={onComplete}
                  onDetails={setDetailsAppointment}
                  onMarkBalanceReceived={onMarkBalanceReceived}
                  onReport={() => openReportForAppointment(appointment)}
                />
              ))}
            </div>
          )}

          {!loading && !error && visible.length > 0 && tab === 'completed' && (
            <div className="tutor-appt-list">
              {completed.map((appointment) => (
                <ElevatedTutorAppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  appointmentsPath={appointmentsPath}
                  rating={ratingsByAppointment[appointment.id]}
                  onDetails={setDetailsAppointment}
                  onReport={() => openReportForAppointment(appointment)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <TutorAppointmentDetailsModal
        appointment={detailsAppointment}
        appointmentsPath={appointmentsPath}
        open={detailsAppointment !== null}
        actionsEnabled={actionsEnabled}
        onClose={() => setDetailsAppointment(null)}
        onComplete={onComplete}
      />

      <ReportUserModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        target={reportTarget}
        contextType="appointment"
        appointmentId={reportAppointmentId}
        onSubmitted={() => showToast('Report submitted. Our team will review it.', 'ph:flag')}
      />
    </>
  )
}

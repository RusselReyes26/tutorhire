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
  isPastAppointment,
  isUpcomingAppointment,
  isUpcomingStatus,
} from '@/utils/appointmentDisplay'
import { canTutorConfirmPayment } from '@/utils/bookingPayment'
import { canSubmitRefundProof, shouldShowRefundPanel } from '@/utils/refundFlow'

type TutorAppointmentTab = 'upcoming' | 'today' | 'completed'
type TutorListFilter = 'all' | 'needs_action' | 'refunds' | 'online' | 'home'
type TutorListSort = 'date_asc' | 'date_desc'

const FILTER_OPTIONS: { value: TutorListFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'needs_action', label: 'Needs action' },
  { value: 'refunds', label: 'Refunds' },
  { value: 'online', label: 'Online' },
  { value: 'home', label: 'Home-based' },
]

function hasActiveRefund(appointment: Appointment): boolean {
  if (appointment.paymentStatus === 'refunded') return true
  return Boolean(appointment.refundStatus)
}

function needsTutorAction(appointment: Appointment): boolean {
  if (canTutorConfirmPayment(appointment)) return true
  if (canSubmitRefundProof(appointment)) return true
  if (
    (appointment.status === 'confirmed' || appointment.status === 'completed') &&
    appointment.mode === 'home' &&
    appointment.paymentStatus === 'balance_due' &&
    appointment.balanceDue > 0
  ) {
    return true
  }
  if (shouldShowRefundPanel(appointment) && appointment.refundStatus === 'overdue') return true
  return false
}

function matchesListFilter(appointment: Appointment, filter: TutorListFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'needs_action') return needsTutorAction(appointment)
  if (filter === 'refunds') return hasActiveRefund(appointment)
  if (filter === 'online') return appointment.mode === 'online'
  return appointment.mode === 'home'
}

function sortByScheduledAt(
  appointments: Appointment[],
  sort: TutorListSort,
): Appointment[] {
  const factor = sort === 'date_asc' ? 1 : -1
  return [...appointments].sort(
    (a, b) =>
      factor * (new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()),
  )
}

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
  onStudentNoShow?: (id: string) => void
  onCancelWithRefund?: (id: string) => void
  onMarkBalanceReceived?: (id: string) => void
  onRefundUpdated?: () => void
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
  onStudentNoShow,
  onCancelWithRefund,
  onMarkBalanceReceived,
  onRefundUpdated,
}: TutorAppointmentsViewProps) {
  const { showToast } = useTutorShell()
  const [tab, setTab] = useState<TutorAppointmentTab>('upcoming')
  const [listFilter, setListFilter] = useState<TutorListFilter>('all')
  const [listSort, setListSort] = useState<TutorListSort>('date_asc')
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

  function handleTabChange(next: TutorAppointmentTab) {
    setTab(next)
    setListSort(next === 'completed' ? 'date_desc' : 'date_asc')
  }

  const bookableAppointments = useMemo(
    () =>
      appointments.filter(
        (appointment) =>
          isUpcomingStatus(appointment.status) || appointment.status === 'completed',
      ),
    [appointments],
  )

  const upcomingBase = useMemo(
    () => appointments.filter((appointment) => isUpcomingAppointment(appointment)),
    [appointments],
  )

  const todayBase = useMemo(() => {
    const now = new Date()
    return appointments.filter(
      (appointment) =>
        isUpcomingAppointment(appointment) && isSameCalendarDay(appointment.scheduledAt, now),
    )
  }, [appointments])

  const completedBase = useMemo(
    () => appointments.filter((appointment) => isPastAppointment(appointment)),
    [appointments],
  )

  const upcoming = useMemo(
    () =>
      sortByScheduledAt(
        upcomingBase.filter((appointment) => matchesListFilter(appointment, listFilter)),
        listSort,
      ),
    [upcomingBase, listFilter, listSort],
  )

  const today = useMemo(
    () =>
      sortByScheduledAt(
        todayBase.filter((appointment) => matchesListFilter(appointment, listFilter)),
        listSort,
      ),
    [todayBase, listFilter, listSort],
  )

  const completed = useMemo(
    () =>
      sortByScheduledAt(
        completedBase.filter((appointment) => matchesListFilter(appointment, listFilter)),
        listSort,
      ),
    [completedBase, listFilter, listSort],
  )

  const visible = tab === 'upcoming' ? upcoming : tab === 'today' ? today : completed
  const groupedUpcoming = useMemo(() => groupAppointmentsByDate(upcoming), [upcoming])

  const tabCounts = {
    upcoming: upcomingBase.length,
    today: todayBase.length,
    completed: completedBase.length,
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
          <div className="tutor-appt-tabs-row">
            <div className="tutor-appt-tab-bar" role="tablist" aria-label="Appointment views">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'upcoming'}
                className={`tutor-appt-tab-btn${tab === 'upcoming' ? ' active' : ''}`}
                onClick={() => handleTabChange('upcoming')}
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
                onClick={() => handleTabChange('today')}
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
                onClick={() => handleTabChange('completed')}
              >
                <Icon icon="ph:check-circle" width={14} />
                <span className="tutor-appt-tab-label">Completed</span>
                <span className="tutor-appt-tab-count">{tabCounts.completed}</span>
              </button>
            </div>

            <div className="tutor-appt-tabs-controls">
              <select
                aria-label="Filter appointments"
                className="tutor-appt-inline-select"
                value={listFilter}
                onChange={(e) => setListFilter(e.target.value as TutorListFilter)}
              >
                {FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="tutor-appt-sort-btn"
                title={
                  listSort === 'date_asc'
                    ? 'Soonest first — tap for newest'
                    : 'Newest first — tap for soonest'
                }
                aria-label={
                  listSort === 'date_asc' ? 'Sort soonest first' : 'Sort newest first'
                }
                onClick={() =>
                  setListSort((current) => (current === 'date_asc' ? 'date_desc' : 'date_asc'))
                }
              >
                <Icon
                  icon={listSort === 'date_asc' ? 'ph:sort-ascending' : 'ph:sort-descending'}
                  width={16}
                />
              </button>
            </div>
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
                {listFilter !== 'all'
                  ? 'No sessions match this filter. Try All or another view.'
                  : tab === 'upcoming'
                    ? 'New booking requests from students will appear here.'
                    : tab === 'today'
                      ? 'You have no sessions scheduled for today.'
                      : 'Your completed and cancelled sessions will appear here.'}
              </p>
              {listFilter !== 'all' && (
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ marginTop: 16 }}
                  onClick={() => setListFilter('all')}
                >
                  Clear filter
                </button>
              )}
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
                          onStudentNoShow={onStudentNoShow}
                          onCancelWithRefund={onCancelWithRefund}
                          onDetails={setDetailsAppointment}
                          onMarkBalanceReceived={onMarkBalanceReceived}
                          onReport={() => openReportForAppointment(appointment)}
                          onRefundUpdated={onRefundUpdated}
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
                    Today —{' '}
                    {new Date().toLocaleDateString('en-US', {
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
                  onStudentNoShow={onStudentNoShow}
                  onCancelWithRefund={onCancelWithRefund}
                  onDetails={setDetailsAppointment}
                  onMarkBalanceReceived={onMarkBalanceReceived}
                  onReport={() => openReportForAppointment(appointment)}
                  onRefundUpdated={onRefundUpdated}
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
                  actionsEnabled={
                    actionsEnabled && isUpcomingStatus(appointment.status)
                  }
                  onConfirm={onConfirm}
                  onDecline={onDecline}
                  onComplete={onComplete}
                  onStudentNoShow={onStudentNoShow}
                  onCancelWithRefund={onCancelWithRefund}
                  onMarkBalanceReceived={onMarkBalanceReceived}
                  onDetails={setDetailsAppointment}
                  onReport={() => openReportForAppointment(appointment)}
                  onRefundUpdated={onRefundUpdated}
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
        onStudentNoShow={onStudentNoShow}
        onCancelWithRefund={onCancelWithRefund}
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

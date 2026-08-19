import { Icon } from '@iconify/react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AppointmentSummaryStats } from '@/components/appointments/AppointmentSummaryStats'
import { ElevatedAppointmentCard } from '@/components/appointments/ElevatedAppointmentCard'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { getOrCreateConversation } from '@/services/messages'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import type { UserRole } from '@/types'
import { isPastAppointment, isUpcomingAppointment } from '@/utils/appointmentDisplay'
import { isTutorNoShowRefundClaim } from '@/utils/refundFlow'
import { ReportUserModal, type ReportTarget } from '@/components/reports/ReportUserModal'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'
import type { UiVariant } from '@/types/ui'
import { shellPrefix } from '@/types/ui'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

type AppointmentTab = 'upcoming' | 'past'
type AppointmentListFilter = 'all' | 'needs_action' | 'pending' | 'confirmed' | 'refunds'
type AppointmentListSort = 'date_asc' | 'date_desc'

const FILTER_OPTIONS: { value: AppointmentListFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'needs_action', label: 'Needs action' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'refunds', label: 'Refunds' },
]

function hasActiveRefund(appointment: Appointment): boolean {
  if (appointment.paymentStatus === 'refunded') return true
  return Boolean(appointment.refundStatus)
}

function needsLearnerAction(appointment: Appointment): boolean {
  if (appointment.status === 'pending' && appointment.paymentStatus === 'unpaid') return true
  if (hasActiveRefund(appointment) && appointment.paymentStatus !== 'refunded') return true
  if (isTutorNoShowRefundClaim(appointment)) return true
  return false
}

function matchesListFilter(
  appointment: Appointment,
  filter: AppointmentListFilter,
): boolean {
  if (filter === 'all') return true
  if (filter === 'needs_action') return needsLearnerAction(appointment)
  if (filter === 'pending') return appointment.status === 'pending'
  if (filter === 'confirmed') return appointment.status === 'confirmed'
  return hasActiveRefund(appointment)
}

function sortByScheduledAt(
  appointments: Appointment[],
  sort: AppointmentListSort,
): Appointment[] {
  const factor = sort === 'date_asc' ? 1 : -1
  return [...appointments].sort(
    (a, b) =>
      factor * (new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()),
  )
}

interface LearnerAppointmentsViewProps {
  appointments: Appointment[]
  role: Extract<UserRole, 'student' | 'parent'>
  uiVariant: Extract<UiVariant, 'student' | 'parent'>
  dashboardPath: string
  appointmentsPath: string
  loading: boolean
  error: string
  profileUid: string
  profileName: string
  rescheduleSlotsByTutor: Record<string, { value: string; label: string }[]>
  tutorsById: Record<string, TutorProfile | null>
  onCancel: (id: string) => void
  onReschedule: (id: string, scheduledAt: string, tutorId: string) => void
  onPaymentUpdated: () => void
  onRefundUpdated?: () => void
}

export function LearnerAppointmentsView({
  appointments,
  role,
  uiVariant,
  dashboardPath,
  appointmentsPath,
  loading,
  error,
  profileUid,
  profileName,
  rescheduleSlotsByTutor,
  tutorsById,
  onCancel,
  onReschedule,
  onPaymentUpdated,
  onRefundUpdated,
}: LearnerAppointmentsViewProps) {
  const [tab, setTab] = useState<AppointmentTab>('upcoming')
  const [listFilter, setListFilter] = useState<AppointmentListFilter>('all')
  const [listSort, setListSort] = useState<AppointmentListSort>('date_asc')
  const [reportOpen, setReportOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null)
  const [reportAppointmentId, setReportAppointmentId] = useState<string | undefined>()
  const [messagingAppointmentId, setMessagingAppointmentId] = useState<string | null>(null)
  const showToast = useDashboardShellToast()
  const navigate = useNavigate()
  const [childFilter, setChildFilter] = useState('')
  const shell = shellPrefix(uiVariant)!

  const children = useMemo(() => {
    const byId = new Map<string, string>()
    for (const appointment of appointments) {
      if (appointment.studentId && appointment.studentName) {
        byId.set(appointment.studentId, appointment.studentName)
      }
    }
    return [...byId.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [appointments])

  const filteredByChild = useMemo(() => {
    if (!childFilter) return appointments
    return appointments.filter((appointment) => appointment.studentId === childFilter)
  }, [appointments, childFilter])

  const upcoming = useMemo(
    () => filteredByChild.filter((appointment) => isUpcomingAppointment(appointment)),
    [filteredByChild],
  )
  const past = useMemo(
    () => filteredByChild.filter((appointment) => isPastAppointment(appointment)),
    [filteredByChild],
  )

  const visible = useMemo(() => {
    const base = tab === 'upcoming' ? upcoming : past
    const filtered = base.filter((appointment) => matchesListFilter(appointment, listFilter))
    return sortByScheduledAt(filtered, listSort)
  }, [tab, upcoming, past, listFilter, listSort])

  function handleTabChange(next: AppointmentTab) {
    setTab(next)
    setListSort(next === 'upcoming' ? 'date_asc' : 'date_desc')
  }

  async function handleMessageTutor(appointment: Appointment) {
    setMessagingAppointmentId(appointment.id)
    try {
      const conversationId = await getOrCreateConversation(
        profileUid,
        profileName,
        role,
        appointment.tutorId,
        appointment.tutorName,
        'tutor',
        { appointmentId: appointment.id },
      )
      navigate(`/messages/${conversationId}`)
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setMessagingAppointmentId(null)
    }
  }

  return (
    <>
      <div className={`${shell}-page-header appt-page-header`}>
        <div className="appt-page-breadcrumb">
          <Link to={dashboardPath} className="appt-page-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="appt-page-breadcrumb-active">Appointments</span>
        </div>

        <div className="appt-page-header-row">
          <div>
            <h1 className={`${shell}-page-title`}>My Appointments</h1>
            <p className="appt-page-subtitle">
              {role === 'parent'
                ? "Manage your children's upcoming and past tutoring sessions"
                : 'Manage your upcoming and past tutoring sessions'}
            </p>
          </div>
          <Link to="/tutors" className="appt-book-btn">
            <Icon icon="ph:calendar-plus" width={14} />
            Book New Session
          </Link>
        </div>
      </div>

      {!loading && !error && <AppointmentSummaryStats appointments={filteredByChild} />}

      <div className="appt-tabs-row">
        <div className="appt-tabs" role="tablist" aria-label="Appointment views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'upcoming'}
            className={`appt-tab-btn${tab === 'upcoming' ? ' active' : ''}`}
            onClick={() => handleTabChange('upcoming')}
          >
            <Icon icon="ph:calendar-dots" width={15} />
            Upcoming
            <span className="appt-tab-count">{upcoming.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'past'}
            className={`appt-tab-btn${tab === 'past' ? ' active' : ''}`}
            onClick={() => handleTabChange('past')}
          >
            <Icon icon="ph:clock-countdown" width={15} />
            Past
            <span className="appt-tab-count">{past.length}</span>
          </button>
        </div>

        <div className="appt-tabs-controls">
          {role === 'parent' && children.length > 1 && (
            <select
              aria-label="Filter by child"
              className="appt-inline-select"
              value={childFilter}
              onChange={(e) => setChildFilter(e.target.value)}
            >
              <option value="">All children</option>
              {children.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.name}
                </option>
              ))}
            </select>
          )}
          <select
            aria-label="Filter appointments"
            className="appt-inline-select"
            value={listFilter}
            onChange={(e) => setListFilter(e.target.value as AppointmentListFilter)}
          >
            {FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="appt-sort-btn"
            title={
              listSort === 'date_asc' ? 'Soonest first — tap for newest' : 'Newest first — tap for soonest'
            }
            aria-label={listSort === 'date_asc' ? 'Sort soonest first' : 'Sort newest first'}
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

      {loading && <LoadingSpinner label="Loading appointments..." size="sm" variant={uiVariant} />}

      {error && <div className={`${shell}-alert-error`}>{error}</div>}

      {!loading && !error && visible.length === 0 && (
        <div className="appt-empty">
          <Icon
            icon={tab === 'upcoming' ? 'ph:calendar-dots' : 'ph:clock-countdown'}
            className="appt-empty-icon"
          />
          <p className="appt-empty-title">No {tab} appointments</p>
          <p className="appt-empty-desc">
            {role === 'parent' && appointments.length === 0
              ? 'Link a student account and book a tutor to see sessions here.'
              : childFilter || listFilter !== 'all'
                ? 'No sessions match this filter. Try All or another view.'
                : tab === 'upcoming'
                  ? 'Book a session with a tutor to get started.'
                  : 'Your completed and cancelled sessions will appear here.'}
          </p>
          {listFilter !== 'all' && (
            <button
              type="button"
              className="appt-book-btn"
              style={{ marginTop: 16 }}
              onClick={() => setListFilter('all')}
            >
              Clear filter
            </button>
          )}
          {tab === 'upcoming' && listFilter === 'all' && !childFilter && (
            <Link to="/tutors" className="appt-book-btn" style={{ marginTop: 20 }}>
              <Icon icon="ph:calendar-plus" width={14} />
              Book a Session
            </Link>
          )}
          {role === 'parent' && appointments.length === 0 && (
            <Link to="/parent/children" className="appt-book-btn" style={{ marginTop: 12 }}>
              <Icon icon="ph:users-three" width={14} />
              Manage Children
            </Link>
          )}
        </div>
      )}

      {!loading && !error && visible.length > 0 && (
        <div className="appt-list">
          {visible.map((appointment) => (
            <ElevatedAppointmentCard
              key={appointment.id}
              appointment={appointment}
              role={role}
              appointmentsPath={appointmentsPath}
              rescheduleSlots={rescheduleSlotsByTutor[appointment.tutorId]}
              tutor={tutorsById[appointment.tutorId] ?? null}
              payerId={profileUid}
              onPaymentUpdated={onPaymentUpdated}
              onRefundUpdated={onRefundUpdated ?? onPaymentUpdated}
              raterId={profileUid}
              raterName={profileName}
              onCancel={onCancel}
              onReschedule={(id, slot) => onReschedule(id, slot, appointment.tutorId)}
              onMessage={() => void handleMessageTutor(appointment)}
              messaging={messagingAppointmentId === appointment.id}
              onReport={() => {
                setReportTarget({
                  userId: appointment.tutorId,
                  userName: appointment.tutorName,
                  userRole: 'tutor',
                })
                setReportAppointmentId(appointment.id)
                setReportOpen(true)
              }}
            />
          ))}
        </div>
      )}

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

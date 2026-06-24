import { Icon } from '@iconify/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppointmentSummaryStats } from '@/components/appointments/AppointmentSummaryStats'
import { ElevatedAppointmentCard } from '@/components/appointments/ElevatedAppointmentCard'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'
import type { UserRole } from '@/types'
import { isPastStatus, isUpcomingStatus } from '@/utils/appointmentDisplay'
import { ReportUserModal, type ReportTarget } from '@/components/reports/ReportUserModal'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'
import type { UiVariant } from '@/types/ui'
import { shellPrefix } from '@/types/ui'

type AppointmentTab = 'upcoming' | 'past'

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
}: LearnerAppointmentsViewProps) {
  const [tab, setTab] = useState<AppointmentTab>('upcoming')
  const [reportOpen, setReportOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null)
  const [reportAppointmentId, setReportAppointmentId] = useState<string | undefined>()
  const showToast = useDashboardShellToast()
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
    () => filteredByChild.filter((appointment) => isUpcomingStatus(appointment.status)),
    [filteredByChild],
  )
  const past = useMemo(
    () => filteredByChild.filter((appointment) => isPastStatus(appointment.status)),
    [filteredByChild],
  )

  const visible = tab === 'upcoming' ? upcoming : past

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

      {role === 'parent' && children.length > 1 && (
        <div className="glass-card appt-child-filter">
          <label htmlFor="appt-child-filter" className="appt-child-filter-label">
            Filter by child
          </label>
          <select
            id="appt-child-filter"
            className="appt-child-filter-select"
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
        </div>
      )}

      <div className="appt-tabs" role="tablist" aria-label="Appointment views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'upcoming'}
          className={`appt-tab-btn${tab === 'upcoming' ? ' active' : ''}`}
          onClick={() => setTab('upcoming')}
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
          onClick={() => setTab('past')}
        >
          <Icon icon="ph:clock-countdown" width={15} />
          Past
          <span className="appt-tab-count">{past.length}</span>
        </button>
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
              : childFilter
                ? 'No sessions for this child in this view.'
                : tab === 'upcoming'
                  ? 'Book a session with a tutor to get started.'
                  : 'Your completed and cancelled sessions will appear here.'}
          </p>
          {tab === 'upcoming' && (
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
              raterId={profileUid}
              raterName={profileName}
              onCancel={onCancel}
              onReschedule={(id, slot) => onReschedule(id, slot, appointment.tutorId)}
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

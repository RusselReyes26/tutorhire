import { Icon } from '@iconify/react'
import type { Appointment } from '@/types/appointment'
import { countTutorAppointmentStats } from '@/utils/appointmentDisplay'

const SUMMARY_ITEMS = [
  {
    key: 'pending' as const,
    label: 'Pending',
    icon: 'ph:clock-fill',
    colorVar: 'var(--pending-text)',
    bgVar: 'var(--pending-bg)',
    borderVar: 'var(--pending-border)',
    iconBg: 'rgba(217,119,6,0.12)',
  },
  {
    key: 'today' as const,
    label: 'Today',
    icon: 'ph:calendar-check-fill',
    colorVar: '#06b6d4',
    bgVar: 'var(--today-accent)',
    borderVar: 'var(--today-border)',
    iconBg: 'rgba(6,182,212,0.12)',
  },
  {
    key: 'completed' as const,
    label: 'Completed',
    icon: 'ph:check-circle-fill',
    colorVar: 'var(--confirm-text)',
    bgVar: 'var(--confirm-bg)',
    borderVar: 'var(--confirm-border)',
    iconBg: 'rgba(16,185,129,0.12)',
  },
  {
    key: 'cancelled' as const,
    label: 'Cancelled',
    icon: 'ph:x-circle-fill',
    colorVar: 'var(--danger-text)',
    bgVar: 'var(--danger-bg)',
    borderVar: 'var(--danger-border)',
    iconBg: 'rgba(244,63,94,0.1)',
  },
]

interface TutorAppointmentSummaryStatsProps {
  appointments: Appointment[]
}

export function TutorAppointmentSummaryStats({ appointments }: TutorAppointmentSummaryStatsProps) {
  const counts = countTutorAppointmentStats(appointments)

  return (
    <div className="tutor-appt-summary-grid">
      {SUMMARY_ITEMS.map((item) => (
        <div
          key={item.key}
          className="tutor-appt-summary-card"
          style={{
            background: item.bgVar,
            borderColor: item.borderVar,
          }}
        >
          <div className="tutor-appt-summary-icon" style={{ background: item.iconBg }}>
            <Icon icon={item.icon} width={18} style={{ color: item.colorVar }} />
          </div>
          <div>
            <div className="tutor-appt-summary-value" style={{ color: item.colorVar }}>
              {counts[item.key]}
            </div>
            <div className="tutor-appt-summary-label" style={{ color: item.colorVar, opacity: 0.7 }}>
              {item.label}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

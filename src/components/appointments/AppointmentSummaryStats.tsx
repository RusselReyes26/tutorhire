import { Icon } from '@iconify/react'
import type { Appointment } from '@/types/appointment'
import { countAppointmentsByStatus } from '@/utils/appointmentDisplay'

const SUMMARY_ITEMS = [
  {
    key: 'pending' as const,
    label: 'Pending',
    icon: 'ph:clock-fill',
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.1)',
  },
  {
    key: 'confirmed' as const,
    label: 'Confirmed',
    icon: 'ph:calendar-check-fill',
    color: '#06b6d4',
    bg: 'rgba(6,182,212,0.1)',
  },
  {
    key: 'completed' as const,
    label: 'Completed',
    icon: 'ph:check-circle-fill',
    color: '#10b981',
    bg: 'rgba(16,185,129,0.1)',
  },
  {
    key: 'cancelled' as const,
    label: 'Cancelled',
    icon: 'ph:x-circle-fill',
    color: '#f43f5e',
    bg: 'rgba(244,63,94,0.1)',
  },
]

interface AppointmentSummaryStatsProps {
  appointments: Appointment[]
}

export function AppointmentSummaryStats({ appointments }: AppointmentSummaryStatsProps) {
  const counts = countAppointmentsByStatus(appointments)

  return (
    <div className="appt-summary-grid">
      {SUMMARY_ITEMS.map((item) => (
        <div key={item.key} className="glass-card appt-summary-card">
          <div className="appt-summary-icon" style={{ background: item.bg }}>
            <Icon icon={item.icon} width={20} style={{ color: item.color }} />
          </div>
          <div>
            <div className="appt-summary-value">{counts[item.key]}</div>
            <div className="appt-summary-label">{item.label}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

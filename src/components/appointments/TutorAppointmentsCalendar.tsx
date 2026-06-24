import { Icon } from '@iconify/react'
import { useMemo, useState } from 'react'
import type { Appointment } from '@/types/appointment'
import { isSameCalendarDay } from '@/utils/appointmentDisplay'

interface TutorAppointmentsCalendarProps {
  appointments: Appointment[]
  onSelectDay?: (date: Date, dayAppointments: Appointment[]) => void
}

export function TutorAppointmentsCalendar({
  appointments,
  onSelectDay,
}: TutorAppointmentsCalendarProps) {
  const [calDate, setCalDate] = useState(() => new Date())

  const { label, days } = useMemo(() => {
    const year = calDate.getFullYear()
    const month = calDate.getMonth()
    const today = new Date()
    const monthNames = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ]
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const daysInPrev = new Date(year, month, 0).getDate()
    const cells: { day: number; className: string; date: Date | null }[] = []

    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push({ day: daysInPrev - i, className: 'cal-day inactive', date: null })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d)
      const isToday = isSameCalendarDay(date.toISOString(), today)
      const hasEvent = appointments.some((appt) => isSameCalendarDay(appt.scheduledAt, date))
      let className = 'cal-day'
      if (isToday) className += ' today'
      else if (hasEvent) className += ' has-event'
      cells.push({ day: d, className, date })
    }
    const totalCells = firstDay + daysInMonth
    const remaining = (7 - (totalCells % 7)) % 7
    for (let d = 1; d <= remaining; d++) {
      cells.push({ day: d, className: 'cal-day inactive', date: null })
    }

    return { label: `${monthNames[month]} ${year}`, days: cells }
  }, [calDate, appointments])

  return (
    <div className="glass-card tutor-appt-calendar">
      <div className="tutor-appt-calendar-head">
        <div className="tutor-appt-calendar-title">
          <Icon icon="ph:calendar" width={16} style={{ color: '#06b6d4' }} />
          {label}
        </div>
        <div className="tutor-appt-calendar-nav">
          <button
            type="button"
            className="topbar-btn"
            style={{ width: 28, height: 28 }}
            onClick={() => setCalDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
            aria-label="Previous month"
          >
            <Icon icon="ph:caret-left" width={12} />
          </button>
          <button
            type="button"
            className="topbar-btn"
            style={{ width: 28, height: 28 }}
            onClick={() => setCalDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
            aria-label="Next month"
          >
            <Icon icon="ph:caret-right" width={12} />
          </button>
        </div>
      </div>
      <div className="tutor-appt-calendar-weekdays">
        {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="tutor-appt-calendar-grid">
        {days.map((cell, i) => (
          <button
            key={`${cell.className}-${cell.day}-${i}`}
            type="button"
            className={cell.className}
            disabled={!cell.date}
            onClick={() => {
              if (!cell.date) return
              const dayAppointments = appointments.filter((appt) =>
                isSameCalendarDay(appt.scheduledAt, cell.date!),
              )
              onSelectDay?.(cell.date, dayAppointments)
            }}
          >
            {cell.day}
          </button>
        ))}
      </div>
      <p className="tutor-appt-calendar-hint">
        <Icon icon="ph:info" width={12} />
        Days with a dot have booked sessions.
      </p>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'
import { getTutorAppointments } from '@/services/appointments'
import type { Appointment } from '@/types/appointment'
import { pickDoorBalanceNudgeAppointment } from '@/utils/bookingPayment'

const TOAST_KEY_PREFIX = 'tutorhire_balance_nudge_toast_'

function toastKey(appointmentId: string): string {
  return `${TOAST_KEY_PREFIX}${appointmentId}`
}

export function useDoorBalanceNudge(appointments?: Appointment[]): {
  nudgeAppointment: Appointment | null
  loading: boolean
} {
  const { profile } = useAuth()
  const showToast = useDashboardShellToast()
  const [loaded, setLoaded] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(!appointments)
  const toastedRef = useRef<string | null>(null)

  useEffect(() => {
    if (appointments) {
      setLoaded(appointments)
      setLoading(false)
      return
    }
    if (!profile || profile.role !== 'tutor') {
      setLoaded([])
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    void getTutorAppointments(profile.uid)
      .then((list) => {
        if (!cancelled) setLoaded(list)
      })
      .catch(() => {
        if (!cancelled) setLoaded([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [appointments, profile])

  const nudgeAppointment = useMemo(
    () => pickDoorBalanceNudgeAppointment(appointments ?? loaded),
    [appointments, loaded],
  )

  useEffect(() => {
    if (!nudgeAppointment) return
    if (toastedRef.current === nudgeAppointment.id) return

    try {
      if (sessionStorage.getItem(toastKey(nudgeAppointment.id)) === '1') {
        toastedRef.current = nudgeAppointment.id
        return
      }
      sessionStorage.setItem(toastKey(nudgeAppointment.id), '1')
    } catch {
      /* still toast once per mount via ref */
    }

    toastedRef.current = nudgeAppointment.id
    showToast(
      `Did you collect ₱${nudgeAppointment.balanceDue.toLocaleString('en-PH')} from ${nudgeAppointment.studentName}?`,
      'ph:hand-coins',
    )
  }, [nudgeAppointment, showToast])

  return { nudgeAppointment, loading }
}

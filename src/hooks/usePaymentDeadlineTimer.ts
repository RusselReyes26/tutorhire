import { useEffect, useState } from 'react'

export function formatPaymentTimerDigits(ms: number): string {
  if (ms <= 0) return '00:00:00'
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function usePaymentDeadlineTimer(dueAtIso: string) {
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, new Date(dueAtIso).getTime() - Date.now()),
  )

  useEffect(() => {
    function tick() {
      setRemainingMs(Math.max(0, new Date(dueAtIso).getTime() - Date.now()))
    }

    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [dueAtIso])

  return {
    remainingMs,
    isExpired: remainingMs <= 0,
    isUrgent: remainingMs > 0 && remainingMs <= 60 * 60 * 1000,
    digits: formatPaymentTimerDigits(remainingMs),
  }
}

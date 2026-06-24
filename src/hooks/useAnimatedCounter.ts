import { useEffect, useState } from 'react'

export function useAnimatedCounter(
  target: number,
  active: boolean,
  options?: { duration?: number; suffix?: string; decimals?: number },
): string {
  const { duration = 2000, suffix = '', decimals = 0 } = options ?? {}
  const [display, setDisplay] = useState('0' + suffix)

  useEffect(() => {
    if (!active) return

    const startTime = performance.now()

    function tick(now: number) {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = target * eased
      const formatted =
        decimals > 0 ? current.toFixed(decimals) : Math.round(current).toLocaleString()
      setDisplay(formatted + suffix)
      if (progress < 1) requestAnimationFrame(tick)
    }

    requestAnimationFrame(tick)
  }, [active, target, duration, suffix, decimals])

  return display
}

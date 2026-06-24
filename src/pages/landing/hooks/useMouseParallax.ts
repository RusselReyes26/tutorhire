import { useCallback, useEffect, useRef } from 'react'

export function useMouseParallax(intensity = 0.02) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mouseRef = useRef({ x: 0, y: 0 })

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      mouseRef.current = {
        x: (e.clientX - rect.left - rect.width / 2) * intensity,
        y: (e.clientY - rect.top - rect.height / 2) * intensity,
      }
      el.style.setProperty('--mouse-x', `${mouseRef.current.x}px`)
      el.style.setProperty('--mouse-y', `${mouseRef.current.y}px`)
      el.style.setProperty('--mouse-nx', `${(e.clientX - rect.left) / rect.width}`)
      el.style.setProperty('--mouse-ny', `${(e.clientY - rect.top) / rect.height}`)
    },
    [intensity],
  )

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    el.addEventListener('mousemove', handleMouseMove)
    return () => el.removeEventListener('mousemove', handleMouseMove)
  }, [handleMouseMove])

  return containerRef
}

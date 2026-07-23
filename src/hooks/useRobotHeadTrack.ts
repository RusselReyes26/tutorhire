import { type RefObject, useEffect } from 'react'

export function useRobotHeadTrack(
  robotRef: RefObject<HTMLElement | null>,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return

    const robot = robotRef.current
    if (!robot) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const head = robot.querySelector<HTMLElement>('.tutorhire-robot-head')
    if (!head) return

    const item = { targetX: 0, targetY: 0, rafId: 0 }

    function renderHead() {
      head!.style.transform =
        `rotateX(${item.targetY.toFixed(2)}deg) rotateY(${item.targetX.toFixed(2)}deg)`
      item.rafId = 0
    }

    function updateHeadFromPointer(clientX: number, clientY: number) {
      const rect = head!.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = (clientX - cx) / Math.max(rect.width, 1)
      const dy = (clientY - cy) / Math.max(rect.height, 1)
      item.targetX = Math.max(-18, Math.min(18, dx * 36))
      item.targetY = Math.max(-14, Math.min(14, -dy * 28))
      if (!item.rafId) item.rafId = requestAnimationFrame(renderHead)
    }

    function resetHead() {
      item.targetX = 0
      item.targetY = 0
      if (!item.rafId) item.rafId = requestAnimationFrame(renderHead)
    }

    function onMouseMove(event: MouseEvent) {
      updateHeadFromPointer(event.clientX, event.clientY)
    }

    robot.addEventListener('mouseleave', resetHead)
    window.addEventListener('mousemove', onMouseMove, { passive: true })

    return () => {
      robot.removeEventListener('mouseleave', resetHead)
      window.removeEventListener('mousemove', onMouseMove)
      if (item.rafId) cancelAnimationFrame(item.rafId)
      head.style.transform = ''
    }
  }, [robotRef, enabled])
}

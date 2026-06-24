import { useEffect, useRef, useState } from 'react'

type CursorSide = 'left' | 'right'

function detectCursorSide(clientX: number, clientY: number): CursorSide {
  const leftPanel = document.querySelector('.auth-left-panel')
  if (!leftPanel) return 'right'

  const rect = leftPanel.getBoundingClientRect()
  const insideLeft =
    clientX >= rect.left &&
    clientX <= rect.right &&
    clientY >= rect.top &&
    clientY <= rect.bottom

  return insideLeft ? 'left' : 'right'
}

export function AuthCursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null)
  const target = useRef({ x: 0, y: 0 })
  const current = useRef({ x: 0, y: 0 })
  const frame = useRef<number>(0)
  const [side, setSide] = useState<CursorSide>('right')
  const [visible, setVisible] = useState(false)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setEnabled(finePointer && !reducedMotion)
  }, [])

  useEffect(() => {
    if (!enabled) return

    const page = document.querySelector('.auth-page')
    if (!page) return

    function onMove(event: Event) {
      const mouse = event as MouseEvent
      target.current = { x: mouse.clientX, y: mouse.clientY }
      setSide(detectCursorSide(mouse.clientX, mouse.clientY))
      setVisible(true)
    }

    function onLeave() {
      setVisible(false)
    }

    function tick() {
      const node = glowRef.current
      if (node) {
        current.current.x += (target.current.x - current.current.x) * 0.14
        current.current.y += (target.current.y - current.current.y) * 0.14
        node.style.left = `${current.current.x}px`
        node.style.top = `${current.current.y}px`
      }
      frame.current = requestAnimationFrame(tick)
    }

    page.addEventListener('mousemove', onMove)
    page.addEventListener('mouseleave', onLeave)
    frame.current = requestAnimationFrame(tick)

    return () => {
      page.removeEventListener('mousemove', onMove)
      page.removeEventListener('mouseleave', onLeave)
      cancelAnimationFrame(frame.current)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div
      ref={glowRef}
      className={`auth-cursor-glow auth-cursor-glow--${side}${visible ? ' is-visible' : ''}`}
      aria-hidden
    />
  )
}

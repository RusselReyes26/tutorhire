import { Icon } from '@iconify/react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const POPOVER_WIDTH = 280

function computePopoverPosition(button: HTMLButtonElement) {
  const rect = button.getBoundingClientRect()
  const left = Math.max(
    12,
    Math.min(rect.left + rect.width / 2 - POPOVER_WIDTH / 2, window.innerWidth - POPOVER_WIDTH - 12),
  )
  const top = rect.bottom + 8
  const caretLeft = Math.min(Math.max(16, rect.left + rect.width / 2 - left), POPOVER_WIDTH - 16)
  return { top, left, caretLeft }
}

interface InfoTipButtonProps {
  title: string
  description: string
  className?: string
}

/** Compact (i) tip for student/parent shells — click to open, click outside to close. */
export function InfoTipButton({ title, description, className = '' }: InfoTipButtonProps) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number; caretLeft: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  const close = useCallback(() => {
    setOpen(false)
    setPos(null)
  }, [])

  const toggle = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault()
      event.stopPropagation()
      if (open) {
        close()
        return
      }
      if (!buttonRef.current) return
      setPos(computePopoverPosition(buttonRef.current))
      setOpen(true)
    },
    [close, open],
  )

  useEffect(() => {
    if (!open) return

    function sync() {
      if (!buttonRef.current) {
        close()
        return
      }
      setPos(computePopoverPosition(buttonRef.current))
    }

    function onDoc(event: MouseEvent) {
      const target = event.target as Node
      if (buttonRef.current?.contains(target)) return
      if (popoverRef.current?.contains(target)) return
      close()
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }

    sync()
    window.addEventListener('scroll', sync, true)
    window.addEventListener('resize', sync)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('scroll', sync, true)
      window.removeEventListener('resize', sync)
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [close, open])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`info-tip-btn${className ? ` ${className}` : ''}`}
        onClick={toggle}
        onMouseDown={(e) => e.stopPropagation()}
        aria-expanded={open}
        aria-controls={open ? titleId : undefined}
        aria-label={`About ${title}`}
      >
        <Icon icon="ph:info-bold" width={13} />
      </button>
      {open && pos
        ? createPortal(
            <div
              ref={popoverRef}
              id={titleId}
              className="info-tip-popover"
              role="dialog"
              aria-label={title}
              style={
                {
                  top: pos.top,
                  left: pos.left,
                  '--info-tip-caret': `${pos.caretLeft}px`,
                } as React.CSSProperties
              }
            >
              <div className="info-tip-popover-title">{title}</div>
              <p className="info-tip-popover-text">{description}</p>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}

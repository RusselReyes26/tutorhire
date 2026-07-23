import { Icon } from '@iconify/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePortalShellTheme } from '@/hooks/usePortalShellTheme'

const POPOVER_WIDTH = 260

function computePopoverPosition(button: HTMLButtonElement, align: 'left' | 'right') {
  const rect = button.getBoundingClientRect()
  const left =
    align === 'right'
      ? Math.max(12, Math.min(rect.right - POPOVER_WIDTH, window.innerWidth - POPOVER_WIDTH - 12))
      : Math.max(12, Math.min(rect.left, window.innerWidth - POPOVER_WIDTH - 12))
  const top = rect.bottom + 8
  const caretLeft =
    align === 'right'
      ? Math.min(Math.max(16, rect.right - left - 10), POPOVER_WIDTH - 16)
      : Math.min(Math.max(16, rect.left - left + 10), POPOVER_WIDTH - 16)
  return { top, left, caretLeft }
}

interface AdminInfoPopoverButtonProps {
  title: string
  description: string
  align?: 'left' | 'right'
  className?: string
}

export function AdminInfoPopoverButton({
  title,
  description,
  align = 'right',
  className = '',
}: AdminInfoPopoverButtonProps) {
  const [open, setOpen] = useState(false)
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number; caretLeft: number } | null>(
    null,
  )
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const theme = usePortalShellTheme(open)

  const close = useCallback(() => {
    setOpen(false)
    setPopoverPos(null)
  }, [])

  const toggle = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation()
      if (open) {
        close()
        return
      }
      if (!buttonRef.current) return
      setPopoverPos(computePopoverPosition(buttonRef.current, align))
      setOpen(true)
    },
    [align, close, open],
  )

  useEffect(() => {
    if (!open) return

    function syncPosition() {
      const button = buttonRef.current
      if (!button) {
        close()
        return
      }
      const rect = button.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        close()
        return
      }
      setPopoverPos(computePopoverPosition(button, align))
    }

    syncPosition()
    window.addEventListener('scroll', syncPosition, true)
    window.addEventListener('resize', syncPosition)

    const handlePointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target)) return
      if (popoverRef.current?.contains(target)) return
      close()
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('keydown', handleKey)

    return () => {
      window.removeEventListener('scroll', syncPosition, true)
      window.removeEventListener('resize', syncPosition)
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [align, close, open])

  const popover =
    open && popoverPos
      ? createPortal(
          <div className="admin-info-popover-portal admin-shell" data-theme={theme}>
            <div
              ref={popoverRef}
              className="admin-info-popover"
              role="dialog"
              aria-label={title}
              style={{
                top: popoverPos.top,
                left: popoverPos.left,
                '--info-popover-caret': `${popoverPos.caretLeft}px`,
              } as React.CSSProperties}
            >
              <div className="admin-info-popover-title">{title}</div>
              <p className="admin-info-popover-text">{description}</p>
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`admin-info-popover-btn${className ? ` ${className}` : ''}`}
        onClick={toggle}
        onMouseDown={(event) => event.stopPropagation()}
        aria-expanded={open}
        aria-label={`About ${title}`}
        title={title}
      >
        <Icon icon="ph:info-bold" style={{ fontSize: 13 }} />
      </button>
      {popover}
    </>
  )
}

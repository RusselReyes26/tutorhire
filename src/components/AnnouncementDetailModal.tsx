import { Icon } from '@iconify/react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { usePortalShellTheme } from '@/hooks/usePortalShellTheme'
import type { PlatformAnnouncementView } from '@/hooks/usePlatformAnnouncements'
import { formatAnnouncementTimeAgo } from '@/utils/announcementTime'
import '@/styles/announcement-modal.css'

interface AnnouncementDetailModalProps {
  announcement: PlatformAnnouncementView | null
  open: boolean
  onClose: () => void
}

export function AnnouncementDetailModal({
  announcement,
  open,
  onClose,
}: AnnouncementDetailModalProps) {
  const theme = usePortalShellTheme(open)

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!announcement || !open) return null

  return createPortal(
    <div
      className="announcement-modal-backdrop"
      data-theme={theme}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="announcement-modal-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="announcement-modal-head">
          <h2 id="announcement-modal-title" className="announcement-modal-title">
            {announcement.title}
          </h2>
          <button
            type="button"
            className="announcement-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            <Icon icon="ph:x" width={18} />
          </button>
        </div>

        <p className="announcement-modal-meta">
          {formatAnnouncementTimeAgo(announcement.createdAt)}
          {announcement.createdByName ? ` · ${announcement.createdByName}` : ''}
        </p>

        <p className="announcement-modal-body">{announcement.body}</p>
      </div>
    </div>,
    document.body,
  )
}

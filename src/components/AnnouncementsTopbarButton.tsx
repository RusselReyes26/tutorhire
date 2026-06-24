import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { AnnouncementDetailModal } from '@/components/AnnouncementDetailModal'
import {
  usePlatformAnnouncements,
  type PlatformAnnouncementView,
} from '@/hooks/usePlatformAnnouncements'
import type { UserRole } from '@/types'
import { formatAnnouncementTimeAgo } from '@/utils/announcementTime'
import '@/styles/topbar-dropdown.css'

interface AnnouncementsTopbarButtonProps {
  role: Exclude<UserRole, 'admin'>
  userId: string
  className?: string
  panelClassName: string
  dotClassName?: string
}

export function AnnouncementsTopbarButton({
  role,
  userId,
  className,
  panelClassName,
  dotClassName,
}: AnnouncementsTopbarButtonProps) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<PlatformAnnouncementView | null>(null)
  const [timeTick, setTimeTick] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)
  const { announcements, loading, unreadCount, markRead, markAllRead } = usePlatformAnnouncements(
    role,
    userId,
    10,
  )

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  useEffect(() => {
    if (!open && !selected) return
    const interval = window.setInterval(() => setTimeTick((n) => n + 1), 30_000)
    return () => window.clearInterval(interval)
  }, [open, selected])

  function handleItemClick(item: PlatformAnnouncementView) {
    setSelected(item)
    setOpen(false)
  }

  async function handleModalClose() {
    if (selected && !selected.read) {
      await markRead(selected.id)
    }
    setSelected(null)
  }

  void timeTick

  return (
    <>
      <div className="relative" ref={panelRef} style={{ position: 'relative' }}>
        <button
          type="button"
          className={className}
          onClick={() => setOpen((value) => !value)}
          aria-label={unreadCount > 0 ? `${unreadCount} unread announcements` : 'Announcements'}
          title={
            unreadCount > 0
              ? `${unreadCount} unread announcement${unreadCount === 1 ? '' : 's'}`
              : 'Announcements'
          }
          aria-expanded={open}
        >
          <Icon icon="ph:megaphone-simple" width={16} />
          {unreadCount > 0 && dotClassName && <div className={dotClassName} />}
        </button>

        {open && (
          <div className={panelClassName}>
            <div className="topbar-dropdown-header">
              <span className="topbar-dropdown-title">Announcements</span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="topbar-dropdown-action"
                  onClick={() => void markAllRead()}
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="topbar-dropdown-list">
              {loading ? (
                <p className="topbar-dropdown-empty">Loading...</p>
              ) : announcements.length === 0 ? (
                <p className="topbar-dropdown-empty">No announcements in the last 24 hours.</p>
              ) : (
                announcements.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`topbar-dropdown-item${item.read ? '' : ' topbar-dropdown-item--unread'}`}
                    onClick={() => handleItemClick(item)}
                  >
                    <p className="topbar-dropdown-item-title">{item.title}</p>
                    <p className="topbar-dropdown-item-body topbar-dropdown-item-body--clamp">
                      {item.body}
                    </p>
                    <p className="topbar-dropdown-item-time">
                      {formatAnnouncementTimeAgo(item.createdAt)}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      <AnnouncementDetailModal
        announcement={selected}
        open={selected !== null}
        onClose={() => void handleModalClose()}
      />
    </>
  )
}

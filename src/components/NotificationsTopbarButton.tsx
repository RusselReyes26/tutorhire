import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWorkspaceNotifications } from '@/hooks/useWorkspaceNotifications'
import type { UserRole } from '@/types'
import { formatAnnouncementTimeAgo } from '@/utils/announcementTime'
import '@/styles/topbar-dropdown.css'

interface NotificationsTopbarButtonProps {
  role: UserRole
  userId: string
  className: string
  panelClassName: string
  dotClassName?: string
}

export function NotificationsTopbarButton({
  role,
  userId,
  className,
  panelClassName,
  dotClassName,
}: NotificationsTopbarButtonProps) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [timeTick, setTimeTick] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)
  const { notifications, unreadCount, loading, markRead, markAllRead } = useWorkspaceNotifications(
    role,
    userId,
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
    if (!open) return
    const interval = window.setInterval(() => setTimeTick((n) => n + 1), 30_000)
    return () => window.clearInterval(interval)
  }, [open])

  void timeTick

  return (
    <div className="relative" ref={panelRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className={className}
        onClick={() => setOpen((value) => !value)}
        aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : 'Notifications'}
        title={
          unreadCount > 0
            ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
            : 'Notifications'
        }
        aria-expanded={open}
      >
        <Icon icon="ph:bell" width={16} />
        {unreadCount > 0 && dotClassName && <div className={dotClassName} />}
      </button>

      {open && (
        <div className={panelClassName}>
          <div className="topbar-dropdown-header">
            <span className="topbar-dropdown-title">Notifications</span>
            {unreadCount > 0 && (
              <button type="button" className="topbar-dropdown-action" onClick={() => markAllRead()}>
                Mark all read
              </button>
            )}
          </div>
          <div className="topbar-dropdown-list">
            {loading ? (
              <p className="topbar-dropdown-empty">Loading...</p>
            ) : notifications.length === 0 ? (
              <p className="topbar-dropdown-empty">No notifications yet.</p>
            ) : (
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  className={`topbar-dropdown-item${notification.read ? '' : ' topbar-dropdown-item--unread'}`}
                  onClick={() => {
                    markRead(notification.id)
                    setOpen(false)
                    if (notification.link) navigate(notification.link)
                  }}
                >
                  <p className="topbar-dropdown-item-title">{notification.title}</p>
                  <p className="topbar-dropdown-item-body">{notification.body}</p>
                  <p className="topbar-dropdown-item-time">
                    {formatAnnouncementTimeAgo(notification.createdAt)}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

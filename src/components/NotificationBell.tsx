import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATIONS_UPDATED_EVENT,
  syncUserNotifications,
} from '@/utils/notifications'
import type { AppNotification } from '@/types/notification'
import { subscribeToNotifications } from '@/services/notificationsFirestore'

function appointmentsPathForRole(role: string): string {
  if (role === 'parent') return '/parent/appointments'
  if (role === 'tutor') return '/tutor/appointments'
  return '/student/appointments'
}

const TYPE_ICONS: Record<AppNotification['type'], string> = {
  session_reminder: '📅',
  payment_reminder: '💳',
  booking_cancelled: '✕',
  booking_confirmed: '✓',
  booking_pending: '⏳',
  booking_declined: '✕',
  assignment_due: '📝',
  assignment_submitted: '📥',
  assignment_graded: '⭐',
  message_received: '💬',
  session_request: '📅',
  report_resolved: '🚩',
  system: 'ℹ️',
}

export function NotificationBell() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unread, setUnread] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!profile || profile.role === 'admin') return

    async function load() {
      if (!profile) return
      const synced = await syncUserNotifications(profile.uid, profile.role)
      setNotifications(synced)
      setUnread(getUnreadCount(profile.uid))
    }

    load()
  }, [profile])

  useEffect(() => {
    if (!profile || profile.role === 'admin') return

    const unsubscribe = subscribeToNotifications(
      profile.uid,
      (items) => {
        setNotifications(items)
        setUnread(items.filter((n) => !n.read).length)
      },
      () => {},
    )

    return unsubscribe
  }, [profile])

  useEffect(() => {
    if (!profile) return
    const uid = profile.uid
    function onUpdate() {
      setNotifications(getNotifications(uid))
      setUnread(getUnreadCount(uid))
    }
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdate)
    return () => window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdate)
  }, [profile])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  function handleNotificationClick(notification: AppNotification) {
    if (!profile) return
    markNotificationRead(profile.uid, notification.id)
    setNotifications(getNotifications(profile.uid))
    setUnread(getUnreadCount(profile.uid))
    setOpen(false)
    if (notification.link) navigate(notification.link)
  }

  function handleMarkAllRead() {
    if (!profile) return
    markAllNotificationsRead(profile.uid)
    setNotifications(getNotifications(profile.uid))
    setUnread(0)
  }

  if (!profile || profile.role === 'admin') return null

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-100"
        aria-label="Notifications"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
          />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 className="font-semibold text-slate-900">Notifications</h3>
            {unread > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-brand-600 hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                No notifications yet.
              </p>
            ) : (
              <ul>
                {notifications.map((notification) => (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() => handleNotificationClick(notification)}
                      className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${
                        !notification.read ? 'bg-brand-50/50' : ''
                      }`}
                    >
                      <span className="text-lg" aria-hidden="true">
                        {TYPE_ICONS[notification.type]}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900">{notification.title}</p>
                        <p className="mt-0.5 text-xs text-slate-600">{notification.body}</p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {new Date(notification.createdAt).toLocaleString('en-PH', {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      {!notification.read && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-slate-100 px-4 py-2 text-center">
            <Link
              to={appointmentsPathForRole(profile.role)}
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              View all appointments
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

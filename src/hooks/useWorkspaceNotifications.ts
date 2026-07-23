import { useCallback, useEffect, useState } from 'react'
import type { AppNotification } from '@/types/notification'
import type { NotificationPreferences } from '@/types/notificationPreferences'
import type { UserRole } from '@/types'
import { getStudentProfile } from '@/services/students'
import { getTutorProfile } from '@/services/tutors'
import { getUserProfile } from '@/services/users'
import { subscribeToNotifications } from '@/services/notificationsFirestore'
import { shouldIncludeNotification } from '@/utils/notificationBuilders'
import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATIONS_UPDATED_EVENT,
  syncUserNotifications,
} from '@/utils/notifications'

async function loadNotificationPrefs(
  role: UserRole,
  userId: string,
): Promise<NotificationPreferences | undefined> {
  if (role === 'student') {
    return (await getStudentProfile(userId))?.notificationPreferences
  }
  if (role === 'tutor') {
    return (await getTutorProfile(userId))?.notificationPreferences
  }
  if (role === 'parent') {
    return (await getUserProfile(userId))?.notificationPreferences
  }
  return undefined
}

export function useWorkspaceNotifications(role: UserRole, userId: string | undefined) {
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    try {
      const synced = await syncUserNotifications(userId, role)
      setNotifications(synced)
      setUnreadCount(getUnreadCount(userId))
    } catch {
      setNotifications(getNotifications(userId))
      setUnreadCount(getUnreadCount(userId))
    } finally {
      setLoading(false)
    }
  }, [role, userId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (!userId) return

    let unsubscribe: (() => void) | undefined
    let cancelled = false

    void (async () => {
      const prefs = await loadNotificationPrefs(role, userId)
      if (cancelled) return

      unsubscribe = subscribeToNotifications(
        userId,
        (items) => {
          const visible = prefs
            ? items.filter((n) => shouldIncludeNotification(n, prefs))
            : items
          setNotifications(visible)
          setUnreadCount(visible.filter((n) => !n.read).length)
          setLoading(false)
        },
        () => {
          setNotifications(getNotifications(userId))
          setUnreadCount(getUnreadCount(userId))
        },
      )
    })()

    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [userId, role])

  useEffect(() => {
    if (!userId) return
    const interval = window.setInterval(() => void refresh(), 90_000)
    return () => window.clearInterval(interval)
  }, [refresh, userId])

  useEffect(() => {
    if (!userId) return
    function onUpdate() {
      if (!userId) return
      setNotifications(getNotifications(userId))
      setUnreadCount(getUnreadCount(userId))
    }
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdate)
    return () => window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdate)
  }, [userId])

  function markRead(notificationId: string) {
    if (!userId) return
    markNotificationRead(userId, notificationId)
    setNotifications(getNotifications(userId))
    setUnreadCount(getUnreadCount(userId))
  }

  function markAllRead() {
    if (!userId) return
    markAllNotificationsRead(userId)
    setNotifications(getNotifications(userId))
    setUnreadCount(0)
  }

  return {
    notifications,
    unreadCount,
    loading,
    refresh,
    markRead,
    markAllRead,
  }
}

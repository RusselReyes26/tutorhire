import { useCallback, useEffect, useState } from 'react'
import {
  listReadAnnouncementIds,
  markAnnouncementRead,
  markAnnouncementsRead,
} from '@/services/announcementReads'
import { listAnnouncementsForRole } from '@/services/platformAnnouncements'
import type { UserRole } from '@/types'
import type { PlatformAnnouncement } from '@/types/platformAnnouncement'

export const ANNOUNCEMENTS_UPDATED_EVENT = 'tutorhire-announcements-updated'

export interface PlatformAnnouncementView extends PlatformAnnouncement {
  read: boolean
}

export function usePlatformAnnouncements(
  role: UserRole | undefined,
  userId: string | undefined,
  max = 10,
) {
  const [announcements, setAnnouncements] = useState<PlatformAnnouncementView[]>([])
  const [loading, setLoading] = useState(true)
  const [readIds, setReadIds] = useState<Set<string>>(new Set())

  const refresh = useCallback(async () => {
    if (!role || role === 'admin' || !userId) {
      setAnnouncements([])
      setReadIds(new Set())
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const [items, reads] = await Promise.all([
        listAnnouncementsForRole(role, max),
        listReadAnnouncementIds(userId),
      ])
      setReadIds(reads)
      setAnnouncements(
        items.map((item) => ({
          ...item,
          read: reads.has(item.id),
        })),
      )
    } catch {
      setAnnouncements([])
      setReadIds(new Set())
    } finally {
      setLoading(false)
    }
  }, [role, userId, max])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    function onUpdate() {
      void refresh()
    }
    window.addEventListener(ANNOUNCEMENTS_UPDATED_EVENT, onUpdate)
    return () => window.removeEventListener(ANNOUNCEMENTS_UPDATED_EVENT, onUpdate)
  }, [refresh])

  useEffect(() => {
    if (!role || role === 'admin' || !userId) return
    const interval = window.setInterval(() => void refresh(), 60_000)
    return () => window.clearInterval(interval)
  }, [role, userId, refresh])

  const unreadCount = announcements.filter((item) => !item.read).length

  const markRead = useCallback(
    async (announcementId: string) => {
      if (!userId) return
      await markAnnouncementRead(userId, announcementId)
      setReadIds((current) => {
        const next = new Set(current)
        next.add(announcementId)
        return next
      })
      setAnnouncements((current) =>
        current.map((item) =>
          item.id === announcementId ? { ...item, read: true } : item,
        ),
      )
      window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_UPDATED_EVENT))
    },
    [userId],
  )

  const markManyRead = useCallback(
    async (announcementIds: string[]) => {
      if (!userId) return
      const unread = announcementIds.filter((id) => !readIds.has(id))
      if (unread.length === 0) return

      await markAnnouncementsRead(userId, unread)
      setReadIds((current) => {
        const next = new Set(current)
        for (const id of unread) next.add(id)
        return next
      })
      setAnnouncements((current) =>
        current.map((item) =>
          unread.includes(item.id) ? { ...item, read: true } : item,
        ),
      )
      window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_UPDATED_EVENT))
    },
    [readIds, userId],
  )

  const markAllRead = useCallback(async () => {
    const unread = announcements.filter((item) => !item.read).map((item) => item.id)
    await markManyRead(unread)
  }, [announcements, markManyRead])

  return {
    announcements,
    loading,
    unreadCount,
    markRead,
    markManyRead,
    markAllRead,
    refresh,
  }
}

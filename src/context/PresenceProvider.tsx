import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '@/context/AuthContext'
import { isFirebaseConfigured } from '@/services/firebase'
import { clearPresence, startPresenceSession } from '@/services/presence'
import {
  ensureStudentSettings,
  subscribeStudentSettings,
} from '@/services/studentSettings'
import { readShowOnlineStatus } from '@/utils/studentSettings'

/** Keeps the signed-in user's online status in sync while the app is open. */
export function PresenceProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const [onlineEnabled, setOnlineEnabled] = useState(() => readShowOnlineStatus(user?.uid))

  useEffect(() => {
    if (!user?.uid || profile?.role !== 'student' || !isFirebaseConfigured) {
      setOnlineEnabled(profile?.role === 'student' ? readShowOnlineStatus(user?.uid) : true)
      return
    }

    let cancelled = false
    void ensureStudentSettings(user.uid).then((settings) => {
      if (!cancelled) setOnlineEnabled(settings.showOnlineStatus)
    })

    const unsubscribe = subscribeStudentSettings(user.uid, (settings) => {
      if (!cancelled) setOnlineEnabled(settings.showOnlineStatus)
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [user?.uid, profile?.role])

  useEffect(() => {
    if (!user?.uid || !isFirebaseConfigured) return
    if (!onlineEnabled) {
      void clearPresence(user.uid)
      return
    }
    return startPresenceSession(user.uid)
  }, [user?.uid, onlineEnabled])

  return children
}

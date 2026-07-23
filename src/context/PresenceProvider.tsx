import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '@/context/AuthContext'
import { isFirebaseConfigured } from '@/services/firebase'
import { clearPresence, startPresenceSession } from '@/services/presence'
import { getStudentSettings } from '@/services/studentSettings'
import { getUserProfile, subscribeUserOnlineSharing, updateUserShowOnlineStatus } from '@/services/users'
import { readShowOnlineStatus } from '@/utils/studentSettings'

/** Keeps the signed-in user's online status in sync while the app is open. */
export function PresenceProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const [onlineEnabled, setOnlineEnabled] = useState(() =>
    profile?.role === 'student' ? readShowOnlineStatus(user?.uid) : true,
  )

  useEffect(() => {
    if (!user?.uid || !isFirebaseConfigured) {
      setOnlineEnabled(true)
      return
    }

    let cancelled = false

    void (async () => {
      const userProfile = await getUserProfile(user.uid).catch(() => null)
      if (cancelled) return

      if (typeof userProfile?.showOnlineStatus === 'boolean') {
        setOnlineEnabled(userProfile.showOnlineStatus)
        return
      }

      // Migrate legacy student setting onto the shared users doc once.
      if (profile?.role === 'student') {
        const studentSettings = await getStudentSettings(user.uid).catch(() => null)
        if (cancelled) return
        const legacy = studentSettings?.showOnlineStatus ?? readShowOnlineStatus(user.uid)
        setOnlineEnabled(legacy)
        void updateUserShowOnlineStatus(user.uid, legacy).catch(() => {})
        return
      }

      setOnlineEnabled(true)
    })()

    const unsubscribe = subscribeUserOnlineSharing(user.uid, (sharing) => {
      if (!cancelled) setOnlineEnabled(sharing)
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

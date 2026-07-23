import { useEffect, useState } from 'react'
import { subscribeToUserPresence } from '@/services/presence'
import { subscribeUserOnlineSharing } from '@/services/users'
import type { OnlineStatus } from '@/utils/onlineStatus'

export function useUserPresence(userId: string | null | undefined): OnlineStatus {
  const [presenceStatus, setPresenceStatus] = useState<OnlineStatus>('offline')
  const [sharesOnlineStatus, setSharesOnlineStatus] = useState(true)

  useEffect(() => {
    if (!userId) {
      setPresenceStatus('offline')
      setSharesOnlineStatus(true)
      return
    }

    const unsubPresence = subscribeToUserPresence(userId, setPresenceStatus)
    const unsubSharing = subscribeUserOnlineSharing(userId, setSharesOnlineStatus)

    return () => {
      unsubPresence()
      unsubSharing()
    }
  }, [userId])

  if (!sharesOnlineStatus) return 'offline'
  return presenceStatus
}

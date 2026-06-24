import { useEffect, useState } from 'react'
import { fetchParticipantAvatarUrl } from '@/services/participantAvatars'

export function useParticipantAvatar(
  uid: string | undefined,
  role: string | undefined,
): string | null {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!uid || !role) {
      setUrl(null)
      return
    }

    let cancelled = false
    void fetchParticipantAvatarUrl(uid, role).then((photo) => {
      if (!cancelled) setUrl(photo)
    })

    return () => {
      cancelled = true
    }
  }, [uid, role])

  return url
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { getAdminStats, getPendingApplications, type AdminStats } from '@/services/admin'
import { countPendingParentVerifications } from '@/services/parentVerification'
import { countPendingCredentials } from '@/services/tutorCredentials'
import { countOpenReports } from '@/services/userReports'
import { countPendingProfilePhotos } from '@/services/tutorProfilePhotos'

/** Keep sidebar badges roughly current while the admin stays on the dashboard. */
const ADMIN_STATS_POLL_MS = 30_000

export interface AdminShellStats {
  stats: AdminStats | null
  pendingVerifications: number
  pendingTutorVerifications: number
  pendingParentVerifications: number
  pendingCredentials: number
  pendingReports: number
  loading: boolean
  refresh: () => void
}

export function useAdminShellStats(): AdminShellStats {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [pendingVerifications, setPendingVerifications] = useState(0)
  const [pendingTutorVerifications, setPendingTutorVerifications] = useState(0)
  const [pendingParentVerifications, setPendingParentVerifications] = useState(0)
  const [pendingCredentials, setPendingCredentials] = useState(0)
  const [pendingReports, setPendingReports] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const hasLoadedRef = useRef(false)

  const refresh = useCallback(() => setRefreshKey((value) => value + 1), [])

  useEffect(() => {
    let cancelled = false

    async function load(options?: { silent?: boolean }) {
      const showLoading = !options?.silent && !hasLoadedRef.current
      if (showLoading) setLoading(true)
      try {
        const [statsData, pendingTutors, pendingParents, credentialCount, photoCount, openReports] =
          await Promise.all([
            getAdminStats(),
            getPendingApplications(),
            countPendingParentVerifications(),
            countPendingCredentials(),
            countPendingProfilePhotos(),
            countOpenReports(),
          ])
        if (!cancelled) {
          setStats(statsData)
          setPendingTutorVerifications(pendingTutors.length)
          setPendingParentVerifications(pendingParents)
          setPendingVerifications(pendingTutors.length + pendingParents)
          setPendingCredentials(credentialCount + photoCount)
          setPendingReports(openReports)
          hasLoadedRef.current = true
        }
      } finally {
        if (!cancelled && showLoading) setLoading(false)
      }
    }

    void load({ silent: false })
    const intervalId = window.setInterval(() => {
      void load({ silent: true })
    }, ADMIN_STATS_POLL_MS)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
    }
  }, [refreshKey])

  return {
    stats,
    pendingVerifications,
    pendingTutorVerifications,
    pendingParentVerifications,
    pendingCredentials,
    pendingReports,
    loading,
    refresh,
  }
}

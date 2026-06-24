import { useCallback, useEffect, useState } from 'react'
import { getAdminStats, getPendingApplications, type AdminStats } from '@/services/admin'
import { countPendingCredentials } from '@/services/tutorCredentials'
import { countOpenReports } from '@/services/userReports'
import { countPendingProfilePhotos } from '@/services/tutorProfilePhotos'

export interface AdminShellStats {
  stats: AdminStats | null
  pendingVerifications: number
  pendingCredentials: number
  pendingReports: number
  loading: boolean
  refresh: () => void
}

export function useAdminShellStats(): AdminShellStats {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [pendingVerifications, setPendingVerifications] = useState(0)
  const [pendingCredentials, setPendingCredentials] = useState(0)
  const [pendingReports, setPendingReports] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)

  const refresh = useCallback(() => setRefreshKey((value) => value + 1), [])

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      try {
        const [statsData, pending, credentialCount, photoCount, openReports] = await Promise.all([
          getAdminStats(),
          getPendingApplications(),
          countPendingCredentials(),
          countPendingProfilePhotos(),
          countOpenReports(),
        ])
        if (!cancelled) {
          setStats(statsData)
          setPendingVerifications(pending.length)
          setPendingCredentials(credentialCount + photoCount)
          setPendingReports(openReports)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  return { stats, pendingVerifications, pendingCredentials, pendingReports, loading, refresh }
}

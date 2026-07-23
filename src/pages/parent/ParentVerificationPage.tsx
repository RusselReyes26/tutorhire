import { useCallback, useEffect, useState } from 'react'
import { ParentVerificationWorkspace } from '@/components/parent/ParentVerificationWorkspace'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { getLatestParentVerificationApplication } from '@/services/parentVerification'
import { getUserProfile } from '@/services/users'
import type { ParentVerificationApplication } from '@/types/parentVerification'
import type { AppUser } from '@/types'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/tutor-verification.css'

export function ParentVerificationPage() {
  const { profile } = useAuth()
  const [user, setUser] = useState<AppUser | null>(null)
  const [latestApp, setLatestApp] = useState<ParentVerificationApplication | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(async (uid: string) => {
    const [userProfile, application] = await Promise.all([
      getUserProfile(uid),
      getLatestParentVerificationApplication(uid),
    ])
    setUser(userProfile)
    setLatestApp(application)
  }, [])

  useEffect(() => {
    if (!profile) return

    let cancelled = false
    setLoading(true)
    setError('')

    loadData(profile.uid)
      .catch((err) => {
        if (!cancelled) setError(getFirebaseErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [profile, loadData])

  function handleRefresh() {
    if (!profile) return
    void loadData(profile.uid)
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading verification…" size="sm" variant="parent" />
      </div>
    )
  }

  if (error) {
    return <p style={{ color: '#f43f5e', padding: 24 }}>{error}</p>
  }

  if (!user) {
    return <p style={{ padding: 24 }}>Profile not found.</p>
  }

  return (
    <div className="tutor-verification-page">
      <ParentVerificationWorkspace profile={user} application={latestApp} onRefresh={handleRefresh} />
    </div>
  )
}

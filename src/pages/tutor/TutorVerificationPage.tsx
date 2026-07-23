import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { TutorVerificationWorkspace } from '@/components/tutor/verification/TutorVerificationWorkspace'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { getTutorProfile } from '@/services/tutors'
import { getLatestApplication } from '@/services/verification'
import { getTutorVerificationStats } from '@/services/verificationStats'
import type { TutorVerificationStats } from '@/services/verificationStats'
import type { TutorProfile } from '@/types/tutor'
import type { VerificationApplication } from '@/types/verification'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/tutor-verification.css'

export function TutorVerificationPage() {
  const { profile } = useAuth()
  const [tutor, setTutor] = useState<TutorProfile | null>(null)
  const [latestApp, setLatestApp] = useState<VerificationApplication | null>(null)
  const [stats, setStats] = useState<TutorVerificationStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadData(uid: string) {
    const [tutorProfile, application] = await Promise.all([
      getTutorProfile(uid),
      getLatestApplication(uid),
    ])
    setTutor(tutorProfile)
    setLatestApp(application)

    if (tutorProfile?.verified && application?.reviewedAt) {
      const verificationStats = await getTutorVerificationStats(
        uid,
        application.reviewedAt,
        tutorProfile.profileViewCount,
        tutorProfile.averageRating,
      )
      setStats(verificationStats)
    } else {
      setStats(null)
    }
  }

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
  }, [profile])

  function handleRefresh(updatedTutor: TutorProfile, application: VerificationApplication | null) {
    setTutor(updatedTutor)
    setLatestApp(application)
    if (profile) {
      loadData(profile.uid).catch(() => undefined)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading verification…" size="sm" variant="tutor" />
      </div>
    )
  }

  if (error) {
    return <p style={{ fontSize: 13, color: '#f43f5e' }}>{error}</p>
  }

  if (!profile) {
    return null
  }

  if (!tutor) {
    return (
      <div className="tutor-verification-page" style={{ padding: 24 }}>
        <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
          Set up your tutor profile first
        </p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16, maxWidth: 520, lineHeight: 1.5 }}>
          Save your subjects, hourly rate, and bio on My Profile before you can apply for verification.
        </p>
        <Link to="/tutor/profile?mode=edit" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          Go to My Profile
        </Link>
      </div>
    )
  }

  return (
    <div className="tutor-verification-page">
      <TutorVerificationWorkspace
        tutor={tutor}
        application={latestApp}
        stats={stats}
        onRefresh={handleRefresh}
      />
    </div>
  )
}

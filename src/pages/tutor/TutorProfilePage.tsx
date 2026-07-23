import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TutorProfileEditView } from '@/components/tutor/TutorProfileEditView'
import { TutorProfilePreviewView } from '@/components/tutor/TutorProfilePreviewView'
import { TutorProfileWorkspaceView } from '@/components/tutor/TutorProfileWorkspaceView'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { countTutorCompletedSessions, getTutorAppointments } from '@/services/appointments'
import { getTutorStudents } from '@/services/assignments'
import { buildDefaultTutorProfile, getTutorProfile } from '@/services/tutors'
import type { Appointment } from '@/types/appointment'
import type { StudentOption } from '@/services/assignments'
import type { TutorProfile } from '@/types/tutor'
import { sumCompletedTeachingHours } from '@/utils/tutorProfileDisplay'
import { scrollShellToElementIdWhenReady } from '@/utils/scrollShell'
import '@/styles/tutor-profile.css'

type ProfileMode = 'view' | 'edit' | 'preview'

function resolveMode(value: string | null): ProfileMode {
  if (value === 'edit') return 'edit'
  if (value === 'preview') return 'preview'
  return 'view'
}

function sectionTargetId(section: string | null): string | null {
  if (section === 'payment') return 'tutor-payment'
  if (section === 'credentials' || window.location.hash === '#tutor-credentials') {
    return 'tutor-credentials'
  }
  if (window.location.hash === '#tutor-payment') return 'tutor-payment'
  return null
}

export function TutorProfilePage() {
  const { profile } = useAuth()
  const [searchParams] = useSearchParams()
  const mode = resolveMode(searchParams.get('mode'))
  const section = searchParams.get('section')
  const [loading, setLoading] = useState(true)
  const [isNewProfile, setIsNewProfile] = useState(false)
  const [tutor, setTutor] = useState<TutorProfile | null>(null)
  const [completedSessionCount, setCompletedSessionCount] = useState(0)
  const [teachingHours, setTeachingHours] = useState(0)
  const [students, setStudents] = useState<StudentOption[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])

  useEffect(() => {
    if (!profile) return

    Promise.all([
      getTutorProfile(profile.uid),
      countTutorCompletedSessions(profile.uid),
      getTutorAppointments(profile.uid),
      getTutorStudents(profile.uid),
    ])
      .then(([loaded, sessionCount, loadedAppointments, loadedStudents]) => {
        const resolved =
          loaded ?? buildDefaultTutorProfile(profile.uid, profile.displayName, profile.email)
        setIsNewProfile(!loaded)
        setTutor(resolved)
        setCompletedSessionCount(sessionCount)
        setAppointments(loadedAppointments)
        setTeachingHours(sumCompletedTeachingHours(loadedAppointments))
        setStudents(loadedStudents)
      })
      .finally(() => setLoading(false))
  }, [profile])

  useEffect(() => {
    if (loading) return
    if (mode !== 'edit' && !isNewProfile) return

    const targetId = sectionTargetId(section)
    if (!targetId) return

    const cancel = scrollShellToElementIdWhenReady(targetId, {
      offset: 88,
      behavior: 'smooth',
    })

    const focusTimer = window.setTimeout(() => {
      if (targetId === 'tutor-payment') {
        document.getElementById('payment-gcash')?.focus({ preventScroll: true })
      }
    }, 350)

    return () => {
      cancel()
      window.clearTimeout(focusTimer)
    }
  }, [loading, mode, isNewProfile, section])

  if (loading) {
    return <LoadingSpinner label="Loading profile..." size="sm" variant="tutor" />
  }

  if (!profile || !tutor) {
    return null
  }

  if (mode === 'preview' && !isNewProfile) {
    return (
      <TutorProfilePreviewView tutor={tutor} completedSessionCount={completedSessionCount} />
    )
  }

  if (mode === 'edit' || isNewProfile) {
    return (
      <TutorProfileEditView
        tutor={tutor}
        userId={profile.uid}
        userDisplayName={profile.displayName}
        userEmail={profile.email}
        isNewProfile={isNewProfile}
        onSaved={(saved) => {
          setTutor(saved)
          setIsNewProfile(false)
        }}
      />
    )
  }

  return (
    <TutorProfileWorkspaceView
      tutor={tutor}
      completedSessionCount={completedSessionCount}
      teachingHours={teachingHours}
      students={students}
      appointments={appointments}
      onCredentialsChange={(credentials) => {
        setTutor((current) => (current ? { ...current, credentials } : current))
      }}
    />
  )
}

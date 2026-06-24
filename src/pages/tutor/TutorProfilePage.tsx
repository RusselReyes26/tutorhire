import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TutorProfileEditView } from '@/components/tutor/TutorProfileEditView'
import { TutorProfilePreviewView } from '@/components/tutor/TutorProfilePreviewView'
import { TutorProfileWorkspaceView } from '@/components/tutor/TutorProfileWorkspaceView'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { countTutorCompletedSessions, getTutorAppointments } from '@/services/appointments'
import { getTutorStudents } from '@/services/assignments'
import { getTutorProfile } from '@/services/tutors'
import type { Appointment } from '@/types/appointment'
import type { StudentOption } from '@/services/assignments'
import type { TutorProfile } from '@/types/tutor'
import { sumCompletedTeachingHours } from '@/utils/tutorProfileDisplay'
import '@/styles/tutor-profile.css'

type ProfileMode = 'view' | 'edit' | 'preview'

function resolveMode(value: string | null): ProfileMode {
  if (value === 'edit') return 'edit'
  if (value === 'preview') return 'preview'
  return 'view'
}

export function TutorProfilePage() {
  const { profile } = useAuth()
  const [searchParams] = useSearchParams()
  const mode = resolveMode(searchParams.get('mode'))
  const [loading, setLoading] = useState(true)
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
        if (!loaded) return
        setTutor(loaded)
        setCompletedSessionCount(sessionCount)
        setAppointments(loadedAppointments)
        setTeachingHours(sumCompletedTeachingHours(loadedAppointments))
        setStudents(loadedStudents)
      })
      .finally(() => setLoading(false))
  }, [profile])

  useEffect(() => {
    if (mode !== 'edit' || loading || window.location.hash !== '#tutor-credentials') return
    document.getElementById('tutor-credentials')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [mode, loading])

  if (loading) {
    return <LoadingSpinner label="Loading profile..." size="sm" variant="tutor" />
  }

  if (!profile || !tutor) {
    return (
      <p className="tutor-loading-text" style={{ padding: 24 }}>
        Tutor profile not found. Complete your profile from the dashboard first.
      </p>
    )
  }

  if (mode === 'preview') {
    return (
      <TutorProfilePreviewView tutor={tutor} completedSessionCount={completedSessionCount} />
    )
  }

  if (mode === 'edit') {
    return (
      <TutorProfileEditView
        tutor={tutor}
        userId={profile.uid}
        userDisplayName={profile.displayName}
        userEmail={profile.email}
        onSaved={setTutor}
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
    />
  )
}

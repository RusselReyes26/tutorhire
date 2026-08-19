import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { TutorPublicProfileView } from '@/components/tutor/TutorPublicProfileView'
import { useAuth } from '@/context/AuthContext'
import { getOrCreateConversation } from '@/services/messages'
import { hasMessagingEligibility } from '@/services/messagingEligibility'
import { getParentBookingEligibility } from '@/services/parentBooking'
import { getLinkedStudents } from '@/services/parents'
import { getStudentSelfServiceEligibility } from '@/services/studentSafety'
import { hasAppointmentBetween, countTutorCompletedSessions } from '@/services/appointments'
import { getTutorProfile } from '@/services/tutors'
import { incrementTutorProfileView } from '@/services/tutorProfileViews'
import type { UiVariant } from '@/types/ui'
import type { TutorProfile } from '@/types/tutor'
import { ReportUserModal, type ReportTarget } from '@/components/reports/ReportUserModal'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { getApprovedCredentials } from '@/utils/tutorCredentials'
import { isTutorVerified } from '@/utils/verification'

export function TutorDetailPage() {
  const { tutorId } = useParams<{ tutorId: string }>()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [tutor, setTutor] = useState<TutorProfile | null>(null)
  const [completedSessionCount, setCompletedSessionCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [booked, setBooked] = useState(false)
  const [bookedAppointmentId, setBookedAppointmentId] = useState<string | null>(null)
  const [messaging, setMessaging] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null)
  const [canMessage, setCanMessage] = useState(false)
  const [messageBlockedReason, setMessageBlockedReason] = useState<string | null>(
    'Send a booking request first to unlock messaging with this tutor.',
  )

  const uiVariant: UiVariant =
    profile?.role === 'student' ? 'student' : profile?.role === 'parent' ? 'parent' : 'default'
  const dashboardPath = profile?.role === 'parent' ? '/parent' : '/student'
  const appointmentsPath =
    profile?.role === 'parent' ? '/parent/appointments' : '/student/appointments'

  useEffect(() => {
    if (!tutorId) return

    const viewerId = profile?.uid ?? ''

    getTutorProfile(tutorId)
      .then(async (tutorProfile) => {
        setTutor(tutorProfile)
        const sessionCount = tutorProfile
          ? await countTutorCompletedSessions(tutorId).catch(() => 0)
          : 0
        setCompletedSessionCount(sessionCount)
        if (tutorProfile && viewerId && tutorProfile.uid !== viewerId) {
          incrementTutorProfileView(tutorProfile.uid, viewerId).then(() => {
            setTutor((current) =>
              current ? { ...current, profileViewCount: current.profileViewCount + 1 } : current,
            )
          })
        }
      })
      .catch((err) => setError(getFirebaseErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [tutorId, profile?.uid])

  useEffect(() => {
    if (!profile || !tutor || tutor.uid === profile.uid) return

    let cancelled = false

    async function loadMessagingAccess() {
      try {
        const eligible =
          (await hasMessagingEligibility(profile!.uid, tutor!.uid)) ||
          (await hasAppointmentBetween(profile!.uid, tutor!.uid))

        if (cancelled) return

        if (eligible) {
          setCanMessage(true)
          setMessageBlockedReason(null)
          return
        }

        if (profile!.role === 'student') {
          const eligibility = await getStudentSelfServiceEligibility(profile!.uid)
          if (cancelled) return
          if (!eligibility.canBook) {
            setCanMessage(false)
            setMessageBlockedReason(eligibility.reason)
            return
          }
        }

        if (profile!.role === 'parent') {
          const [parentEligibility, linkedStudents] = await Promise.all([
            getParentBookingEligibility(profile!.uid),
            getLinkedStudents(profile!.uid),
          ])
          if (cancelled) return

          setCanMessage(false)
          if (!parentEligibility.verified) {
            setMessageBlockedReason(
              `${parentEligibility.reason ?? 'Complete parent verification first.'} Messaging unlocks after you send a booking request.`,
            )
            return
          }
          if (linkedStudents.length === 0) {
            setMessageBlockedReason(
              'Link a student first, then send a booking request to unlock messaging with this tutor.',
            )
            return
          }
          if (!parentEligibility.canBook) {
            setMessageBlockedReason(
              `${parentEligibility.reason ?? 'You cannot book yet.'} Messaging unlocks after you send a booking request.`,
            )
            return
          }
        }

        setCanMessage(false)
        setMessageBlockedReason(
          'Send a booking request first to unlock messaging with this tutor.',
        )
      } catch {
        if (cancelled) return
        setCanMessage(false)
        setMessageBlockedReason(
          'Could not check messaging access. Refresh the page, or open Messages after booking.',
        )
      }
    }

    void loadMessagingAccess()
    return () => {
      cancelled = true
    }
  }, [profile, tutor])

  async function handleMessageTutor() {
    if (!profile || !tutor) return

    setMessaging(true)
    setError('')
    try {
      const conversationId = await getOrCreateConversation(
        profile.uid,
        profile.displayName,
        profile.role,
        tutor.uid,
        tutor.displayName,
        'tutor',
        bookedAppointmentId ? { appointmentId: bookedAppointmentId } : undefined,
      )
      navigate(`/messages/${conversationId}`)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setMessaging(false)
    }
  }

  async function handleBookSuccess(appointmentId: string) {
    setBookedAppointmentId(appointmentId)
    setBooked(true)
    setCanMessage(true)
    setMessageBlockedReason(null)

    if (!profile || !tutor) return
    try {
      await getOrCreateConversation(
        profile.uid,
        profile.displayName,
        profile.role,
        tutor.uid,
        tutor.displayName,
        'tutor',
        { appointmentId },
      )
    } catch {
      // Booking already succeeded; messaging can still be opened via Message tutor.
    }
  }

  function handleBookAnother() {
    setBooked(false)
    setBookedAppointmentId(null)
  }

  if (loading) {
    return (
      <p className={uiVariant === 'student' ? 'student-loading-text' : 'text-sm text-slate-500'}>
        Loading tutor profile...
      </p>
    )
  }

  if (error || !tutor) {
    return (
      <>
        <p className={uiVariant === 'student' ? 'student-alert-error' : 'text-sm text-red-600'}>
          {error || 'Tutor not found.'}
        </p>
        <Link
          to="/tutors"
          className={uiVariant === 'student' ? 'student-link' : 'mt-4 inline-block text-sm text-brand-600 hover:underline'}
          style={uiVariant === 'student' ? { display: 'inline-block', marginTop: 16 } : undefined}
        >
          ← Back to search
        </Link>
      </>
    )
  }

  const isOwnProfile = profile?.uid === tutor.uid
  const canViewCredentials =
    !!profile &&
    (profile.role === 'student' ||
      profile.role === 'parent' ||
      (profile.role === 'tutor' && isOwnProfile)) &&
    isTutorVerified(tutor)
  const approvedCredentials = getApprovedCredentials(tutor.credentials ?? [])

  if (uiVariant === 'student' || uiVariant === 'parent') {
    return (
      <>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 24 }}>
          <Link to="/tutors" className="student-page-back" style={{ marginBottom: 0 }}>
            <Icon icon="ph:arrow-left" width={14} />
            Back to search
          </Link>
          <Link to={dashboardPath} className="student-link-muted">
            Dashboard
          </Link>
        </div>

        <TutorPublicProfileView
          tutor={tutor}
          variant={uiVariant}
          completedSessionCount={completedSessionCount}
          canViewCredentials={canViewCredentials}
          approvedCredentials={approvedCredentials}
          showViewerActions
          booked={booked}
          bookedAppointmentId={bookedAppointmentId}
          payerId={profile?.uid}
          messaging={messaging}
          canMessage={canMessage || booked}
          messageBlockedReason={messageBlockedReason}
          appointmentsPath={appointmentsPath}
          onMessageTutor={handleMessageTutor}
          onBookSuccess={handleBookSuccess}
          onBookAnother={handleBookAnother}
          onReportTutor={() => {
            setReportTarget({
              userId: tutor.uid,
              userName: tutor.displayName,
              userRole: 'tutor',
            })
            setReportOpen(true)
          }}
        />

        <ReportUserModal
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          target={reportTarget}
          contextType="profile"
        />
      </>
    )
  }

  // Tutor (or other) preview of the public profile
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Link to="/tutor/verification" className="text-sm text-brand-600 hover:underline">
          ← Back to verification
        </Link>
        <Link to="/tutor/profile" className="text-sm text-slate-500 hover:underline">
          My Profile
        </Link>
        <Link to="/tutor" className="text-sm text-slate-500 hover:underline">
          Dashboard
        </Link>
      </div>

      {isOwnProfile && (
        <div
          className="mb-4 flex items-start gap-3 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-slate-700"
          role="status"
        >
          <Icon icon="ph:eye" width={18} style={{ color: '#06b6d4', flexShrink: 0, marginTop: 2 }} />
          <p>
            <strong>Preview mode</strong>
            <span className="text-slate-600">
              {' '}
              — This is how students and parents see your public profile. Booking and messaging are
              disabled here.
            </span>
          </p>
        </div>
      )}

      <TutorPublicProfileView
        tutor={tutor}
        variant="tutor"
        completedSessionCount={completedSessionCount}
        canViewCredentials={canViewCredentials}
        approvedCredentials={approvedCredentials}
        viewerActionsDisabled
      />
    </>
  )
}

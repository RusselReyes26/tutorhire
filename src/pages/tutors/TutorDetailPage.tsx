import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BookSessionForm } from '@/components/BookSessionForm'
import { TutorCompletedSessionsStat } from '@/components/tutor/TutorCompletedSessionsStat'
import { TutorProfileAvatar } from '@/components/tutor/TutorProfileAvatar'
import { TutorPublicCredentials } from '@/components/tutor/TutorPublicCredentials'
import { TutorPublicProfileView } from '@/components/tutor/TutorPublicProfileView'
import { TutorQualificationsSummary } from '@/components/tutor/TutorQualificationsSummary'
import { TutorRatingDisplay } from '@/components/TutorRatingDisplay'
import { VerificationStatusBadge } from '@/components/VerificationStatusBadge'
import { DAYS_OF_WEEK, formatTutoringMode } from '@/constants/tutors'
import { useAuth } from '@/context/AuthContext'
import { getOrCreateConversation } from '@/services/messages'
import { hasMessagingEligibility } from '@/services/messagingEligibility'
import { getStudentSelfServiceEligibility } from '@/services/studentSafety'
import { hasAppointmentBetween, countTutorCompletedSessions } from '@/services/appointments'
import { getTutorProfile } from '@/services/tutors'
import { incrementTutorProfileView } from '@/services/tutorProfileViews'
import type { UiVariant } from '@/types/ui'
import type { TutorProfile } from '@/types/tutor'
import { ReportUserModal, type ReportTarget } from '@/components/reports/ReportUserModal'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { getApprovedCredentials } from '@/utils/tutorCredentials'
import { isTutorBookable, isTutorVerified } from '@/utils/verification'

export function TutorDetailPage() {
  const { tutorId } = useParams<{ tutorId: string }>()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [tutor, setTutor] = useState<TutorProfile | null>(null)
  const [completedSessionCount, setCompletedSessionCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [booked, setBooked] = useState(false)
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

    Promise.all([getTutorProfile(tutorId), countTutorCompletedSessions(tutorId)])
      .then(([tutorProfile, sessionCount]) => {
        setTutor(tutorProfile)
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
      if (profile!.role === 'student') {
        const eligibility = await getStudentSelfServiceEligibility(profile!.uid)
        if (cancelled) return
        if (!eligibility.canBook) {
          setCanMessage(false)
          setMessageBlockedReason(eligibility.reason)
          return
        }
      }

      const eligible =
        (await hasMessagingEligibility(profile!.uid, tutor!.uid)) ||
        (await hasAppointmentBetween(profile!.uid, tutor!.uid))

      if (cancelled) return
      setCanMessage(eligible)
      setMessageBlockedReason(
        eligible ? null : 'Send a booking request first to unlock messaging with this tutor.',
      )
    }

    void loadMessagingAccess()
    return () => {
      cancelled = true
    }
  }, [profile, tutor, booked])

  async function handleMessageTutor() {
    if (!profile || !tutor) return

    setMessaging(true)
    try {
      const conversationId = await getOrCreateConversation(
        profile.uid,
        profile.displayName,
        profile.role,
        tutor.uid,
        tutor.displayName,
        'tutor',
      )
      navigate(`/messages/${conversationId}`)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setMessaging(false)
    }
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

  const bookable = isTutorBookable(tutor)
  const canViewCredentials =
    !!profile && (profile.role === 'student' || profile.role === 'parent') && isTutorVerified(tutor)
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
          messaging={messaging}
          canMessage={canMessage || booked}
          messageBlockedReason={messageBlockedReason}
          appointmentsPath={appointmentsPath}
          onMessageTutor={handleMessageTutor}
          onBookSuccess={() => {
            setBooked(true)
            setCanMessage(true)
            setMessageBlockedReason(null)
          }}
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

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Link to="/tutors" className="text-sm text-brand-600 hover:underline">
          ← Back to search
        </Link>
        <Link to={dashboardPath} className="text-sm text-slate-500 hover:underline">
          Dashboard
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex gap-4">
                <TutorProfileAvatar
                  tutor={tutor}
                  alt=""
                  className="h-16 w-16 rounded-xl object-cover"
                />
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">{tutor.displayName}</h2>
                  {tutor.professionalTitle && (
                    <p className="text-sm text-slate-600">{tutor.professionalTitle}</p>
                  )}
                  <p className="mt-1 text-slate-600">{formatTutoringMode(tutor.mode)}</p>
                  <div className="mt-2">
                    <TutorRatingDisplay
                      averageRating={tutor.averageRating}
                      ratingCount={tutor.ratingCount}
                      size="md"
                    />
                    <TutorCompletedSessionsStat count={completedSessionCount} />
                  </div>
                </div>
              </div>
              <VerificationStatusBadge status={tutor.verificationStatus} verified={tutor.verified} />
            </div>

            <p className="mt-4 text-slate-700 leading-relaxed">{tutor.bio}</p>

            {tutor.location && (
              <p className="mt-4 text-sm text-slate-500">📍 {tutor.location}</p>
            )}
          </section>

          <TutorQualificationsSummary tutor={tutor} variant="default" />

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold">Subjects</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {tutor.subjects.map((subject) => (
                <span
                  key={subject}
                  className="rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700"
                >
                  {subject}
                </span>
              ))}
            </div>
          </section>

          {tutor.availability.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold">Availability</h3>
              <ul className="mt-3 space-y-2">
                {tutor.availability.map((slot, index) => (
                  <li key={index} className="text-sm text-slate-700">
                    <span className="font-medium">
                      {DAYS_OF_WEEK.find((d) => d.value === slot.day)?.label}
                    </span>
                    : {slot.startTime} – {slot.endTime}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {canViewCredentials && (
            <TutorPublicCredentials credentials={approvedCredentials} variant="default" />
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Hourly rate</p>
            <p className="mt-1 text-3xl font-bold text-brand-700">₱{tutor.hourlyRate}</p>
            <p className="text-sm text-slate-500">per hour</p>

            <button
              type="button"
              onClick={handleMessageTutor}
              disabled={messaging || !canMessage}
              className="mt-4 w-full rounded-lg border border-brand-600 py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {messaging ? 'Opening chat...' : 'Message tutor'}
            </button>
            {!canMessage && messageBlockedReason && (
              <p className="mt-2 text-xs text-slate-500">{messageBlockedReason}</p>
            )}

            <div className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="mb-4 font-semibold text-slate-900">Book a session</h3>
              {!bookable ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <p className="font-medium">
                    {tutor.verificationStatus === 'pending_review'
                      ? 'Applied — not live yet'
                      : 'This tutor is not live yet'}
                  </p>
                  <p className="mt-1">
                    {tutor.verificationStatus === 'pending_review'
                      ? 'This tutor has applied for verification. Booking will open once an admin approves them.'
                      : 'Only verified tutors can accept bookings on TutorHire.'}
                  </p>
                </div>
              ) : booked ? (
                <div className="space-y-3">
                  <p className="text-sm text-green-600">
                    Booking request sent! The tutor will confirm soon.
                  </p>
                  <Link
                    to={appointmentsPath}
                    className="inline-block text-sm font-medium text-brand-600 hover:underline"
                  >
                    View my appointments →
                  </Link>
                </div>
              ) : (
                <BookSessionForm tutor={tutor} onSuccess={() => setBooked(true)} />
              )}
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}

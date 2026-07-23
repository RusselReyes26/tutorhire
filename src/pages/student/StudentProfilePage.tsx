import { Icon } from '@iconify/react'
import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  TutorProfileReviewPanel,
  TutorProfileReviewStars,
} from '@/components/student/TutorProfileReviewPanel'
import { RosarioAddressFields } from '@/components/location/RosarioAddressFields'
import { NotificationPreferencesSection } from '@/components/settings/NotificationPreferencesSection'
import { InfoTipButton } from '@/components/ui/InfoTipButton'
import { ROSARIO_ADDRESS_INCOMPLETE_MESSAGE } from '@/constants/rosarioLocation'
import { STUDENT_GRADE_OPTIONS } from '@/constants/studentGrades'
import { useAuth } from '@/context/AuthContext'
import { useStudentShell } from '@/context/StudentShellContext'
import { getOrCreateConversation } from '@/services/messages'
import { clearParticipantAvatarCache } from '@/services/participantAvatars'
import {
  ensureStudentProfile,
  updateStudentNotificationPreferences,
  updateStudentProfile,
} from '@/services/students'
import { listRatingsByRater } from '@/services/ratings'
import {
  getTutorProfileReview,
  grantTutorReviewEligibility,
} from '@/services/tutorProfileReviews'
import { isUploadConfigured, uploadStudentProfilePhoto } from '@/services/storage'
import type { NotificationPreferences } from '@/types/notificationPreferences'
import type { TutorProfileReview } from '@/types/tutorProfileReview'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import {
  CONTACT_DIGITS_MAX,
  contactNumberValidationMessage,
  normalizeContactNumberForSave,
  sanitizeContactNumberInput,
} from '@/utils/contactNumber'
import { buildStudentProgress } from '@/utils/progressData'
import { formatRosarioAddress } from '@/utils/rosarioAddress'
import {
  formatPersonDisplayName,
  personNamePartValidationMessage,
} from '@/utils/legalName'
import { setStudentProfileCache } from '@/utils/studentProfileStorage'
import { getInitials } from '@/utils/studentUi'
import '@/styles/profile.css'
import '@/styles/settings.css'
import '@/styles/tutor-reviews.css'

type ProfileTab = 'info' | 'learning' | 'tutors' | 'notifications'

interface StudentProfileData {
  firstName: string
  middleName: string
  lastName: string
  email: string
  phone: string
  barangay: string
  addressLine: string
  address: string
  grade: string
  school: string
  gender: string
  birthdate: string
  bio: string
}

interface ConnectedTutor {
  tutorId: string
  name: string
  init: string
  subject: string
  color: string
  sessions: number
  since: string
}

const GENDER_OPTIONS = ['Male', 'Female', 'Prefer not to say']

const TUTOR_COLORS = ['#f43f5e', '#10b981', '#8b5cf6', '#f59e0b', '#06b6d4']

function studentProfileToForm(
  student: Awaited<ReturnType<typeof ensureStudentProfile>>,
  email: string,
): StudentProfileData {
  return {
    firstName: student.firstName,
    middleName: student.middleName ?? '',
    lastName: student.lastName,
    email,
    phone: student.phone,
    barangay: student.barangay,
    addressLine: student.addressLine,
    address: student.address,
    grade: student.grade,
    school: student.school,
    gender: student.gender,
    birthdate: student.birthdate,
    bio: student.bio,
  }
}

function formatJoined(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

function formatSince(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}

const PROFILE_TABS: { id: ProfileTab; label: string; icon: string }[] = [
  { id: 'info', label: 'Personal Info', icon: 'ph:user' },
  { id: 'learning', label: 'Learning', icon: 'ph:book-open' },
  { id: 'tutors', label: 'My Tutors', icon: 'ph:users' },
  { id: 'notifications', label: 'Notifications', icon: 'ph:bell' },
]

const VALID_TABS = new Set<ProfileTab>(PROFILE_TABS.map((t) => t.id))

export function StudentProfilePage() {
  const { profile, resetPassword } = useAuth()
  const { appointments, assignments, showToast } = useStudentShell()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const avatarInputRef = useRef<HTMLInputElement>(null)

  const [activeTab, setActiveTab] = useState<ProfileTab>(() => {
    const tab = searchParams.get('tab') as ProfileTab | null
    return tab && VALID_TABS.has(tab) ? tab : 'info'
  })
  const [isEditing, setIsEditing] = useState(false)
  const [profileData, setProfileData] = useState<StudentProfileData | null>(null)
  const [draft, setDraft] = useState<StudentProfileData | null>(null)
  const [notifSettings, setNotifSettings] = useState<NotificationPreferences | null>(null)
  const [profileReviews, setProfileReviews] = useState<Record<string, TutorProfileReview | null>>({})
  const [reviewingTutorId, setReviewingTutorId] = useState<string | null>(null)
  const [barAnimated, setBarAnimated] = useState(false)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState('')
  const [givenRatings, setGivenRatings] = useState<number[]>([])
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [openingChatTutorId, setOpeningChatTutorId] = useState<string | null>(null)

  useEffect(() => {
    const tab = searchParams.get('tab') as ProfileTab | null
    if (tab && VALID_TABS.has(tab)) setActiveTab(tab)
  }, [searchParams])

  useEffect(() => {
    if (!profile) return
    listRatingsByRater(profile.uid)
      .then((ratings) => setGivenRatings(ratings.map((r) => r.rating)))
      .catch(() => setGivenRatings([]))
  }, [profile])

  useEffect(() => {
    if (!profile) return
    let cancelled = false
    setProfileLoading(true)
    setProfileError('')

    void ensureStudentProfile(profile.uid, profile.email, profile.displayName)
      .then((student) => {
        if (cancelled) return
        setStudentProfileCache(student)
        setProfileData(studentProfileToForm(student, profile.email))
        setNotifSettings(student.notificationPreferences)
        setAvatarUrl(student.avatarUrl)
      })
      .catch((err) => {
        if (cancelled) return
        setProfileError(getFirebaseErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [profile])

  useEffect(() => {
    setBarAnimated(true)
  }, [activeTab])

  const progress = useMemo(
    () => buildStudentProgress(appointments, assignments, givenRatings),
    [appointments, assignments, givenRatings],
  )

  const completedAppointments = useMemo(
    () => appointments.filter((a) => a.status === 'completed'),
    [appointments],
  )

  useEffect(() => {
    if (!profile) return
    let cancelled = false

    async function syncEligibilityAndReviews() {
      try {
        const tutorIds = new Set<string>()
        for (const appt of completedAppointments) {
          tutorIds.add(appt.tutorId)
          await grantTutorReviewEligibility(appt.tutorId, profile!.uid)
        }

        const reviews: Record<string, TutorProfileReview | null> = {}
        for (const tutorId of tutorIds) {
          reviews[tutorId] = await getTutorProfileReview(tutorId, profile!.uid)
        }
        if (!cancelled) setProfileReviews(reviews)
      } catch {
        /* reviews are optional; don't block the profile page */
      }
    }

    syncEligibilityAndReviews()
    return () => {
      cancelled = true
    }
  }, [completedAppointments, profile])

  const connectedTutors = useMemo((): ConnectedTutor[] => {
    const byTutor = new Map<string, ConnectedTutor>()

    for (const appt of completedAppointments) {
      const existing = byTutor.get(appt.tutorId)
      if (existing) {
        existing.sessions += 1
        if (new Date(appt.scheduledAt) < new Date(existing.since)) {
          existing.since = appt.scheduledAt
        }
      } else {
        byTutor.set(appt.tutorId, {
          tutorId: appt.tutorId,
          name: appt.tutorName,
          init: getInitials(appt.tutorName),
          subject: appt.subject,
          color: TUTOR_COLORS[byTutor.size % TUTOR_COLORS.length],
          sessions: 1,
          since: appt.scheduledAt,
        })
      }
    }

    return [...byTutor.values()]
      .map((t) => ({
        ...t,
        since: formatSince(t.since),
      }))
      .sort((a, b) => b.sessions - a.sessions)
  }, [completedAppointments])

  const fullName = profileData
    ? formatPersonDisplayName(profileData.firstName, profileData.middleName, profileData.lastName)
    : profile?.displayName ?? 'Student'

  const saveProfile = useCallback(async () => {
    if (!profile || !draft) return
    const firstNameError = personNamePartValidationMessage(draft.firstName, {
      label: 'First name',
      required: true,
    })
    if (firstNameError) {
      showToast(firstNameError, 'ph:warning')
      return
    }
    const middleNameError = personNamePartValidationMessage(draft.middleName, {
      label: 'Middle name',
      required: false,
    })
    if (middleNameError) {
      showToast(middleNameError, 'ph:warning')
      return
    }
    const lastNameError = personNamePartValidationMessage(draft.lastName, {
      label: 'Last name',
      required: true,
    })
    if (lastNameError) {
      showToast(lastNameError, 'ph:warning')
      return
    }
    if (!draft.barangay.trim() || !draft.addressLine.trim()) {
      showToast(ROSARIO_ADDRESS_INCOMPLETE_MESSAGE, 'ph:warning')
      return
    }
    const phoneError = contactNumberValidationMessage(draft.phone)
    if (phoneError) {
      showToast(phoneError, 'ph:warning')
      return
    }
    try {
      const saved = await updateStudentProfile(profile.uid, {
        firstName: draft.firstName.trim(),
        middleName: draft.middleName.trim(),
        lastName: draft.lastName.trim(),
        phone: normalizeContactNumberForSave(draft.phone),
        barangay: draft.barangay,
        addressLine: draft.addressLine,
        address: formatRosarioAddress(draft.barangay, draft.addressLine),
        grade: draft.grade,
        school: draft.school,
        gender: draft.gender,
        bio: draft.bio,
      })
      setStudentProfileCache(saved)
      setProfileData(studentProfileToForm(saved, profile.email))
      setIsEditing(false)
      showToast('Profile saved successfully!', 'ph:check-circle-fill')
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning')
    }
  }, [draft, profile, showToast])

  const cancelEdit = useCallback(() => {
    setIsEditing(false)
    setDraft(null)
  }, [])

  const updateNotifPrefs = useCallback(
    async (patch: Partial<NotificationPreferences>) => {
      if (!profile) throw new Error('Not signed in')
      const saved = await updateStudentNotificationPreferences(profile.uid, patch)
      setNotifSettings(saved.notificationPreferences)
      return saved.notificationPreferences
    },
    [profile],
  )

  const openChatWithTutor = useCallback(
    async (tutorId: string, tutorName: string) => {
      if (!profile || !profileData) return
      setOpeningChatTutorId(tutorId)
      try {
        const studentName =
          `${formatPersonDisplayName(profileData.firstName, profileData.middleName, profileData.lastName)}` ||
          profile.displayName
        const conversationId = await getOrCreateConversation(
          profile.uid,
          studentName,
          profile.role,
          tutorId,
          tutorName,
          'tutor',
        )
        navigate(`/messages/${conversationId}`)
      } catch (err) {
        showToast(getFirebaseErrorMessage(err), 'ph:warning')
      } finally {
        setOpeningChatTutorId(null)
      }
    },
    [navigate, profile, profileData, showToast],
  )

  if (!profile) return null

  if (profileLoading) {
    return <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading profile...</p>
  }

  if (!profileData) {
    return (
      <div className="glass-card" style={{ padding: 24 }}>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 8 }}>
          We couldn&apos;t load your profile.
        </p>
        {profileError && (
          <p style={{ fontSize: 13, color: '#f43f5e', marginBottom: 12 }}>{profileError}</p>
        )}
        <button
          type="button"
          className="btn-primary"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </div>
    )
  }

  const initials = getInitials(fullName)
  const formData = isEditing && draft ? draft : profileData
  const disabled = !isEditing

  function updateDraft(field: keyof StudentProfileData, value: string) {
    setDraft((current) => ({ ...(current ?? profileData!), [field]: value }))
  }

  async function handlePasswordReset() {
    if (!profile?.email) return
    try {
      await resetPassword(profile.email)
      showToast('Password reset email sent. Check your inbox.', 'ph:envelope')
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning')
    }
  }

  async function handleAvatarSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !profile) return

    setUploadingAvatar(true)
    try {
      const { url } = await uploadStudentProfilePhoto(profile.uid, file)
      await updateStudentProfile(profile.uid, { avatarUrl: url })
      clearParticipantAvatarCache(profile.uid)
      setAvatarUrl(url)
      showToast('Profile photo updated', 'ph:check-circle-fill')
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setUploadingAvatar(false)
    }
  }

  function startEdit() {
    setDraft({ ...profileData! })
    setIsEditing(true)
  }

  return (
    <>
      <div className="profile-page-header profile-fade-in profile-fd1">
        <div className="profile-page-breadcrumb">
          <Link to="/student" className="profile-page-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" style={{ color: 'var(--text-ghost)', fontSize: 10 }} />
          <span className="profile-page-breadcrumb-active">My Profile</span>
        </div>
        <h1 className="profile-page-title">My Profile</h1>
        <p className="profile-page-subtitle">Manage your account information and preferences</p>
      </div>

      <div className="profile-section-card profile-header-card profile-fade-in profile-fd2">
        <div className="profile-header-banner" aria-hidden />
        <div className="profile-header-body">
          <div className="profile-avatar-wrap">
            <div className="profile-avatar">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
                />
              ) : (
                initials
              )}
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png"
              className="sr-only"
              onChange={handleAvatarSelected}
            />
            <button
              type="button"
              className="profile-avatar-btn"
              disabled={uploadingAvatar || !isUploadConfigured}
              title={
                isUploadConfigured
                  ? 'Change profile photo'
                  : 'Photo upload requires Cloudinary configuration'
              }
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Change avatar"
            >
              <Icon icon="ph:camera-fill" style={{ fontSize: 13, color: 'var(--text-muted)' }} />
            </button>
          </div>

          <div className="profile-header-info">
            <div className="profile-header-name-row">
              <h2 className="profile-header-name">{fullName}</h2>
              <span className="profile-role-badge">
                <Icon icon="ph:user" style={{ fontSize: 10 }} />
                Student
              </span>
            </div>
            <div className="profile-header-meta">
              <span className="profile-header-meta-item">
                <Icon icon="ph:graduation-cap" style={{ fontSize: 13 }} />
                {profileData.grade}
              </span>
              <span className="profile-header-meta-item">
                <Icon icon="ph:map-pin" style={{ fontSize: 13 }} />
                Rosario, Batangas
              </span>
              <span className="profile-header-meta-item">
                <Icon icon="ph:envelope-simple" style={{ fontSize: 13 }} />
                {profileData.email}
              </span>
              {profileData.phone ? (
                <span className="profile-header-meta-item">
                  <Icon icon="ph:phone" style={{ fontSize: 13 }} />
                  {profileData.phone}
                </span>
              ) : null}
              <span className="profile-header-meta-item">
                <Icon icon="ph:calendar" style={{ fontSize: 13 }} />
                Joined {formatJoined(profile.createdAt)}
              </span>
            </div>
          </div>

          <div className="profile-header-actions">
            <button type="button" className="btn-ghost" onClick={() => void handlePasswordReset()}>
              <Icon icon="ph:key" width={14} />
              Change Password
            </button>
          </div>
        </div>
      </div>

      <div className="profile-tabs profile-fade-in profile-fd3">
        {PROFILE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`profile-tab-btn${activeTab === tab.id ? ' active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <Icon icon={tab.icon} style={{ fontSize: 15 }} />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'info' && (
        <>
          <div className="profile-section-card profile-fade-in" style={{ padding: 28 }}>
            <div className="profile-card-title-row">
              <div className="profile-card-title" style={{ marginBottom: 0 }}>
                <Icon icon="ph:identification-card" style={{ color: '#06b6d4', fontSize: 18 }} />
                Personal Information
              </div>
              <button
                type="button"
                className="btn-primary"
                style={{ fontSize: 11, padding: '7px 14px', whiteSpace: 'nowrap' }}
                onClick={() => (isEditing ? cancelEdit() : startEdit())}
              >
                <Icon icon={isEditing ? 'ph:x' : 'ph:pencil-simple'} width={14} />
                {isEditing ? 'Cancel Editing' : 'Edit Profile'}
              </button>
            </div>
            <div className="profile-grid">
              <div>
                <label className="profile-label" htmlFor="fName">
                  First Name
                </label>
                <input
                  className="profile-input"
                  id="fName"
                  autoComplete="given-name"
                  value={formData.firstName}
                  disabled={disabled}
                  onChange={(e) => updateDraft('firstName', e.target.value)}
                />
              </div>
              <div>
                <label className="profile-label" htmlFor="mName">
                  Middle Name{' '}
                  <span style={{ fontWeight: 500, color: 'var(--text-faint)' }}>(optional)</span>
                </label>
                <input
                  className="profile-input"
                  id="mName"
                  autoComplete="additional-name"
                  value={formData.middleName}
                  disabled={disabled}
                  onChange={(e) => updateDraft('middleName', e.target.value)}
                />
              </div>
              <div>
                <label className="profile-label" htmlFor="lName">
                  Last Name
                </label>
                <input
                  className="profile-input"
                  id="lName"
                  autoComplete="family-name"
                  value={formData.lastName}
                  disabled={disabled}
                  onChange={(e) => updateDraft('lastName', e.target.value)}
                />
              </div>
              <div>
                <label className="profile-label" htmlFor="pEmail">
                  Email Address
                </label>
                <input
                  className="profile-input"
                  type="email"
                  id="pEmail"
                  value={formData.email}
                  disabled
                  readOnly
                  title="Email is managed through your login account"
                />
              </div>
              <div>
                <label className="profile-label" htmlFor="pPhone">
                  Contact number{' '}
                  <span style={{ fontWeight: 500, color: 'var(--text-faint)' }}>(optional)</span>
                </label>
                <input
                  className="profile-input"
                  id="pPhone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={formData.phone}
                  disabled={disabled}
                  placeholder="09XXXXXXXXX"
                  onChange={(e) =>
                    updateDraft(
                      'phone',
                      sanitizeContactNumberInput(e.target.value).slice(0, CONTACT_DIGITS_MAX),
                    )
                  }
                />
              </div>
              <div>
                <label className="profile-label" htmlFor="pGrade">
                  Grade Level
                </label>
                <select
                  className="profile-input"
                  id="pGrade"
                  value={formData.grade}
                  disabled={disabled}
                  onChange={(e) => updateDraft('grade', e.target.value)}
                >
                  {!STUDENT_GRADE_OPTIONS.includes(
                    formData.grade as (typeof STUDENT_GRADE_OPTIONS)[number],
                  ) &&
                    formData.grade.trim() !== '' && (
                      <option value={formData.grade}>{formData.grade}</option>
                    )}
                  {STUDENT_GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="profile-label" htmlFor="pGender">
                  Gender
                </label>
                <select
                  className="profile-input"
                  id="pGender"
                  value={formData.gender}
                  disabled={disabled}
                  onChange={(e) => updateDraft('gender', e.target.value)}
                >
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="profile-grid-span-2">
                <label className="profile-label" htmlFor="pSchool">
                  School
                </label>
                <input
                  className="profile-input"
                  id="pSchool"
                  value={formData.school}
                  disabled={disabled}
                  onChange={(e) => updateDraft('school', e.target.value)}
                />
              </div>
              <div className="profile-grid-span-2">
                <RosarioAddressFields
                  barangay={formData.barangay}
                  addressLine={formData.addressLine}
                  onBarangayChange={(value) => updateDraft('barangay', value)}
                  onAddressLineChange={(value) => updateDraft('addressLine', value)}
                  disabled={disabled}
                  required
                  labelClass="profile-label"
                  inputClass="profile-input"
                  selectClass="profile-input"
                  textareaClass="profile-input"
                  hintClass="profile-hint"
                  barangayId="pBarangay"
                  addressLineId="pAddressLine"
                />
              </div>
              <div>
                <span className="profile-label" id="pBirthLabel">
                  Birth Date
                </span>
                <div
                  className="profile-input profile-input-locked"
                  id="pBirth"
                  role="text"
                  aria-labelledby="pBirthLabel"
                  aria-readonly="true"
                >
                  {formData.birthdate || '—'}
                </div>
              </div>
              <div className="profile-grid-span-2">
                <label className="profile-label" htmlFor="pBio">
                  Bio
                </label>
                <textarea
                  className="profile-input"
                  id="pBio"
                  rows={3}
                  value={formData.bio}
                  disabled={disabled}
                  onChange={(e) => updateDraft('bio', e.target.value)}
                />
              </div>
            </div>
            {isEditing && (
              <div className="profile-edit-actions">
                <button type="button" className="btn-ghost" onClick={cancelEdit}>
                  Cancel
                </button>
                <button type="button" className="btn-primary" onClick={saveProfile}>
                  <Icon icon="ph:check" width={14} />
                  Save Changes
                </button>
              </div>
            )}
          </div>

          <div className="profile-section-card profile-fade-in" style={{ padding: 24, marginTop: 18 }}>
            <div className="profile-card-title profile-card-title-tight">
              <Icon icon="ph:shield-check" style={{ color: '#10b981', fontSize: 18 }} />
              Account Security
            </div>
            <div className="profile-security-grid">
              <div className="profile-security-item">
                <div className="profile-security-item-inner">
                  <Icon icon="ph:envelope-simple" style={{ fontSize: 16, color: 'var(--text-faint)' }} />
                  <div>
                    <div className="profile-security-label">Email</div>
                    <div className="profile-security-value">{profileData.email}</div>
                  </div>
                </div>
                <span className="profile-verified">
                  <Icon icon="ph:check-circle-fill" style={{ fontSize: 12 }} />
                  Verified
                </span>
              </div>
              <div className="profile-security-item">
                <div className="profile-security-item-inner">
                  <Icon icon="ph:lock-simple" style={{ fontSize: 16, color: 'var(--text-faint)' }} />
                  <div>
                    <div className="profile-security-label">Password</div>
                    <div className="profile-security-value">Reset via email link</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: '5px 12px', fontSize: 11 }}
                  onClick={() => void handlePasswordReset()}
                >
                  Change
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'learning' && (
        <>
          <div className="profile-learning-stats profile-fade-in">
            {(
              [
                {
                  tone: 'sessions',
                  icon: 'ph:video-camera-fill',
                  val: String(progress.sessionsCompleted),
                  label: 'Sessions Done',
                },
                {
                  tone: 'hours',
                  icon: 'ph:clock-fill',
                  val: `${progress.totalHrs}hrs`,
                  label: 'Total Time',
                },
                {
                  tone: 'grade',
                  icon: 'ph:trophy-fill',
                  val: progress.avgGrade !== null ? `${progress.avgGrade}%` : '—',
                  label: 'Avg. Grade',
                  info: {
                    title: 'Average grade',
                    description:
                      'Your average across graded assignments only. Each score is converted to a percent (points earned ÷ max points), then averaged. Assignments that are still pending or submitted but not graded yet are not included. Shows “—” until you have at least one graded assignment.',
                  },
                },
                {
                  tone: 'streak',
                  icon: 'ph:fire-fill',
                  val: `${progress.dayStreak} days`,
                  label: 'Streak',
                },
              ] as const
            ).map((s) => (
              <div
                key={s.label}
                className={`profile-section-card profile-learning-stat profile-learning-stat--${s.tone}`}
              >
                <div className="profile-learning-stat-icon">
                  <Icon icon={s.icon} className="profile-learning-stat-glyph" />
                </div>
                <div className="profile-learning-stat-value">{s.val}</div>
                <div className="profile-learning-stat-label">
                  <span>{s.label}</span>
                  {'info' in s && s.info ? (
                    <InfoTipButton title={s.info.title} description={s.info.description} />
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="profile-section-card profile-fade-in" style={{ padding: 24 }}>
            <div className="profile-card-title profile-card-title-tight">
              <Icon icon="ph:books" style={{ color: '#8b5cf6', fontSize: 18 }} />
              Subject Breakdown
            </div>
            {progress.subjects.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-faint)' }}>
                Complete sessions to see your subject breakdown.
              </p>
            ) : (
              progress.subjects.map((s) => {
                const tutorCount = connectedTutors.filter((t) => t.subject === s.name).length || 1
                return (
                  <div key={s.name} className="profile-subject-row">
                    <div className="profile-subject-dot" style={{ background: s.color }} />
                    <div className="profile-subject-info">
                      <div className="profile-subject-name">
                        {s.name}
                        <span className="profile-subject-meta">
                          {tutorCount} tutor{tutorCount > 1 ? 's' : ''} · {s.sessions} sessions
                        </span>
                      </div>
                      <div className="profile-subject-bar-track">
                        <div
                          className="profile-subject-bar-fill"
                          style={{
                            width: barAnimated ? `${s.pct}%` : '0%',
                            background: s.gradient,
                          }}
                        />
                      </div>
                    </div>
                    <span className="profile-subject-pct" style={{ color: s.color }}>
                      {s.pct}%
                    </span>
                  </div>
                )
              })
            )}
          </div>
        </>
      )}

      {activeTab === 'tutors' && (
        <div className="profile-section-card profile-fade-in" style={{ padding: 24 }}>
          <div className="profile-card-title profile-card-title-tight">
            <Icon icon="ph:users-three" style={{ color: '#06b6d4', fontSize: 18 }} />
            Connected Tutors
          </div>
          <p className="profile-card-subtitle">
            {connectedTutors.length} tutor{connectedTutors.length !== 1 ? 's' : ''} you&apos;ve had
            sessions with
          </p>
          {connectedTutors.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-faint)', marginBottom: 18 }}>
              No connected tutors yet. Book a session to get started.
            </p>
          ) : (
            <div className="profile-tutor-grid">
              {connectedTutors.map((t) => {
                const review = profileReviews[t.tutorId] ?? null
                const isReviewing = reviewingTutorId === t.tutorId
                const studentName = formatPersonDisplayName(
                  profileData.firstName,
                  profileData.middleName,
                  profileData.lastName,
                )
                const studentGrade = profileData.grade

                return (
                  <div key={t.tutorId} className="profile-tutor-card" style={{ flexWrap: 'wrap' }}>
                    <div
                      className="profile-tutor-avatar"
                      style={{ background: `${t.color}18`, color: t.color }}
                    >
                      {t.init}
                    </div>
                    <div className="profile-tutor-info">
                      <div className="profile-tutor-name">{t.name}</div>
                      <div className="profile-tutor-meta">
                        <span>{t.subject}</span>
                        <span style={{ color: 'var(--text-ghost)' }}>·</span>
                        <span>{t.sessions} sessions</span>
                        <span style={{ color: 'var(--text-ghost)' }}>·</span>
                        <span>Since {t.since}</span>
                      </div>
                      {review ? (
                        <div style={{ marginTop: 4 }}>
                          <TutorProfileReviewStars rating={review.rating} />
                        </div>
                      ) : (
                        <div style={{ fontSize: 11, color: 'var(--text-ghost)', marginTop: 4 }}>
                          No profile review yet
                        </div>
                      )}
                    </div>
                    <div className="profile-tutor-card-actions">
                      {!review && !isReviewing ? (
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ padding: '6px 10px', fontSize: 11 }}
                          onClick={() => setReviewingTutorId(t.tutorId)}
                        >
                          <Icon icon="ph:star" style={{ fontSize: 13 }} />
                          Review
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: '6px 10px', fontSize: 11 }}
                        disabled={openingChatTutorId === t.tutorId}
                        onClick={() => void openChatWithTutor(t.tutorId, t.name)}
                      >
                        <Icon icon="ph:chat-circle" style={{ fontSize: 13 }} />
                      </button>
                    </div>
                    {(isReviewing || review) && (
                      <div className="profile-tutor-card-expanded">
                        <TutorProfileReviewPanel
                          tutorId={t.tutorId}
                          tutorName={t.name}
                          studentId={profile.uid}
                          studentName={studentName}
                          studentGrade={studentGrade}
                          existingReview={review}
                          onSaved={(saved) => {
                            setProfileReviews((current) => ({ ...current, [t.tutorId]: saved }))
                            setReviewingTutorId(null)
                            showToast('Tutor review saved!', 'ph:star-fill')
                          }}
                          onCancel={() => setReviewingTutorId(null)}
                          compact
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
          <div className="profile-info-box">
            <Icon icon="ph:info" style={{ fontSize: 16, flexShrink: 0 }} />
            <span>
              Tutors appear here after your first session with them. Find more tutors from the{' '}
              <Link to="/tutors">Find Tutors</Link> page.
            </span>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && notifSettings && (
        <NotificationPreferencesSection
          role="student"
          variant="profile"
          initialPrefs={notifSettings}
          onUpdate={updateNotifPrefs}
          onToast={showToast}
        />
      )}
    </>
  )
}

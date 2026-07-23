import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { RequestSessionButton } from '@/components/tutor/RequestSessionButton'
import { useAuth } from '@/context/AuthContext'
import { getConversationId } from '@/services/messages'
import {
  canTutorViewStudentProfile,
  canTutorViewStudentProgress,
  getStudentProfileForTutor,
} from '@/services/studentPrivacy'
import { getStudentProfile } from '@/services/students'
import { getUserProfile } from '@/services/users'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import '@/styles/tutor-students.css'

interface TutorStudentProfileView {
  uid: string
  displayName: string
  email: string | null
  firstName: string
  middleName: string
  lastName: string
  grade: string
  school: string
  bio: string
  location: string
  phone: string
  avatarUrl: string | null
  canShowProfile: boolean
  canShowProgress: boolean
}

export function TutorStudentProfilePage() {
  const { studentId } = useParams<{ studentId: string }>()
  const { profile } = useAuth()
  const [data, setData] = useState<TutorStudentProfileView | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!profile || !studentId) return

    let cancelled = false
    setLoading(true)
    setError('')

    async function load() {
      try {
        const [user, canShowProfile, canShowProgress, visible] = await Promise.all([
          getUserProfile(studentId!),
          canTutorViewStudentProfile(profile!.uid, studentId!),
          canTutorViewStudentProgress(studentId!),
          getStudentProfileForTutor(profile!.uid, studentId!),
        ])

        const full = canShowProfile
          ? await getStudentProfile(studentId!).catch(() => null)
          : null

        if (cancelled) return

        const displayName =
          user?.displayName?.trim() ||
          [visible?.firstName, visible?.middleName, visible?.lastName]
            .filter(Boolean)
            .join(' ')
            .trim() ||
          'Student'

        setData({
          uid: studentId!,
          displayName,
          email: user?.email ?? null,
          firstName: visible?.firstName ?? full?.firstName ?? '',
          middleName: visible?.middleName ?? full?.middleName ?? '',
          lastName: visible?.lastName ?? full?.lastName ?? '',
          grade: canShowProgress ? visible?.grade || full?.grade || '' : '',
          school: canShowProfile ? visible?.school || full?.school || '' : '',
          bio: canShowProfile ? visible?.bio || full?.bio || '' : '',
          location: canShowProfile ? full?.location ?? '' : '',
          phone: canShowProfile ? full?.phone ?? '' : '',
          avatarUrl: canShowProfile ? full?.avatarUrl ?? null : null,
          canShowProfile,
          canShowProgress,
        })
      } catch (err) {
        if (!cancelled) {
          setError(getFirebaseErrorMessage(err))
          setData(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [profile, studentId])

  if (!profile) return null

  if (loading) {
    return (
      <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
        <LoadingSpinner label="Loading student profile…" size="sm" variant="tutor" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="tutor-stu-page-header">
        <Link
          to="/tutor/students"
          className="tutor-stu-breadcrumb-muted"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 12 }}
        >
          <Icon icon="ph:arrow-left" width={14} />
          Back to My Students
        </Link>
        <p className="tutor-alert-error">{error || 'Student profile not found.'}</p>
      </div>
    )
  }

  const conversationId = getConversationId(profile.uid, data.uid)
  const avatar = getAvatarStyle(data.displayName)
  const initials = getInitials(data.displayName)
  const chips = [
    data.canShowProgress && data.grade.trim()
      ? { icon: 'ph:student', label: data.grade.trim() }
      : null,
    data.school.trim() ? { icon: 'ph:buildings', label: data.school.trim() } : null,
    data.location.trim() ? { icon: 'ph:map-pin', label: data.location.trim() } : null,
  ].filter(Boolean) as { icon: string; label: string }[]

  return (
    <div className="tutor-stu-profile-page">
      <div className="tutor-stu-page-header">
        <div className="tutor-stu-breadcrumb">
          <Link to="/tutor/students" className="tutor-stu-breadcrumb-muted">
            My Students
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="tutor-stu-breadcrumb-active">{data.displayName}</span>
        </div>
      </div>

      <div className="glass-card tutor-stu-profile-hero-card">
        <div className="tutor-stu-profile-banner" aria-hidden />
        <div className="tutor-stu-profile-hero-inner">
          {data.avatarUrl ? (
            <img src={data.avatarUrl} alt="" className="tutor-stu-profile-avatar-img" />
          ) : (
            <div
              className="tutor-stu-profile-avatar"
              style={{ background: avatar.background, color: avatar.color }}
            >
              {initials}
            </div>
          )}

          <div className="tutor-stu-profile-hero-copy">
            <div className="tutor-stu-profile-kicker">
              <Icon icon="ph:seal-check" width={14} />
              Shared with you as their tutor
            </div>
            <h1 className="tutor-stu-profile-name">{data.displayName}</h1>
            {chips.length > 0 && (
              <div className="tutor-stu-profile-chips">
                {chips.map((chip) => (
                  <span key={chip.label} className="tutor-stu-profile-chip">
                    <Icon icon={chip.icon} width={13} />
                    {chip.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="tutor-stu-profile-hero-actions">
            <RequestSessionButton
              studentId={data.uid}
              studentName={data.displayName}
              style={{ fontSize: 12, padding: '9px 14px' }}
            />
            <Link to={`/messages/${conversationId}`} className="btn-secondary" style={{ fontSize: 12 }}>
              <Icon icon="ph:chat-circle-dots" width={14} />
              Message
            </Link>
          </div>
        </div>
      </div>

      {!data.canShowProfile ? (
        <div className="glass-card tutor-stu-profile-privacy">
          <Icon icon="ph:lock-simple" width={20} style={{ color: '#f59e0b', flexShrink: 0 }} />
          <div>
            <div className="tutor-stu-profile-privacy-title">Limited profile visibility</div>
            <p>
              This student has restricted what tutors can see. You can still message them and request
              sessions from My Students.
            </p>
          </div>
        </div>
      ) : (
        <div className="tutor-stu-profile-layout">
          <section className="glass-card tutor-stu-profile-section">
            <div className="tutor-stu-profile-section-head">
              <Icon icon="ph:identification-badge" width={16} style={{ color: '#06b6d4' }} />
              About
            </div>
            <div className="tutor-stu-profile-section-body">
              <div className="tutor-stu-profile-grid">
                <ProfileField label="First name" value={data.firstName} icon="ph:user" />
                <ProfileField label="Middle name" value={data.middleName || '—'} icon="ph:user" />
                <ProfileField label="Last name" value={data.lastName} icon="ph:user" />
                <ProfileField
                  label="Grade level"
                  value={data.canShowProgress ? data.grade : 'Hidden by student'}
                  icon="ph:student"
                  muted={!data.canShowProgress}
                />
                <ProfileField label="School" value={data.school} icon="ph:buildings" />
              </div>
              <div className="tutor-stu-profile-bio">
                <span className="tutor-stu-profile-field-label">
                  <Icon icon="ph:notebook" width={13} />
                  Bio
                </span>
                <p>{data.bio.trim() || 'No bio shared yet.'}</p>
              </div>
            </div>
          </section>

          <section className="glass-card tutor-stu-profile-section">
            <div className="tutor-stu-profile-section-head">
              <Icon icon="ph:address-book" width={16} style={{ color: '#8b5cf6' }} />
              Contact
            </div>
            <div className="tutor-stu-profile-section-body tutor-stu-profile-contact">
              <ContactRow
                icon="ph:envelope-simple"
                label="Email"
                value={data.email}
                href={data.email ? `mailto:${data.email}` : undefined}
              />
              <ContactRow
                icon="ph:phone"
                label="Phone"
                value={data.phone}
                href={data.phone.trim() ? `tel:${data.phone.trim()}` : undefined}
              />
              <ContactRow icon="ph:map-pin" label="Location" value={data.location} />
            </div>
          </section>
        </div>
      )}

      <div className="tutor-stu-profile-footer-actions">
        <Link to="/tutor/students" className="tutor-prof-btn-ghost-sm">
          <Icon icon="ph:arrow-left" width={13} />
          Back to My Students
        </Link>
        <Link to="/tutor/assignments" className="tutor-prof-btn-ghost-sm">
          <Icon icon="ph:notebook" width={13} />
          Assignments
        </Link>
      </div>
    </div>
  )
}

function ProfileField({
  label,
  value,
  icon,
  muted,
}: {
  label: string
  value: string
  icon: string
  muted?: boolean
}) {
  return (
    <div className={`tutor-stu-profile-field${muted ? ' is-muted' : ''}`}>
      <span className="tutor-stu-profile-field-label">
        <Icon icon={icon} width={13} />
        {label}
      </span>
      <span className="tutor-stu-profile-field-value">{value.trim() || '—'}</span>
    </div>
  )
}

function ContactRow({
  icon,
  label,
  value,
  href,
}: {
  icon: string
  label: string
  value: string | null
  href?: string
}) {
  const text = value?.trim() || '—'
  const hasValue = Boolean(value?.trim())

  return (
    <div className="tutor-stu-profile-contact-row">
      <span className="tutor-stu-profile-contact-icon">
        <Icon icon={icon} width={16} />
      </span>
      <div className="tutor-stu-profile-contact-copy">
        <span className="tutor-stu-profile-field-label">{label}</span>
        {href && hasValue ? (
          <a href={href} className="tutor-stu-profile-contact-link">
            {text}
          </a>
        ) : (
          <span className="tutor-stu-profile-field-value">{text}</span>
        )}
      </div>
    </div>
  )
}

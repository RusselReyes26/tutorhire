import { Icon } from '@iconify/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { TutorProfileAvatar } from '@/components/tutor/TutorProfileAvatar'
import { TutorProfilePageChrome } from '@/components/tutor/TutorProfilePageChrome'
import { TutorProfileStudentRow } from '@/components/tutor/TutorProfileStudentRow'
import { TutorCredentialUploadModal } from '@/components/tutor/TutorCredentialUploadModal'
import type { StudentOption } from '@/services/assignments'
import type { Appointment } from '@/types/appointment'
import type { TutorCredential } from '@/types/tutorCredential'
import type { TutorProfile } from '@/types/tutor'
import { getSubmissionDownloadUrl } from '@/services/storage'
import { canSubmitMoreCredentials, isCredentialImage } from '@/utils/tutorCredentials'
import {
  credentialDocStatusClass,
  credentialDocStatusIcon,
  credentialDocStatusLabel,
  estimateMonthlyIncome,
  formatTutorEducationLine,
  getDocIconStyle,
  getSubjectIcon,
  getSubjectTagColor,
  isModeActive,
  primarySubjectForStudent,
} from '@/utils/tutorProfileDisplay'
import { isTutorVerified } from '@/utils/verification'
import '@/styles/tutor-profile.css'

interface TutorProfileWorkspaceViewProps {
  tutor: TutorProfile
  completedSessionCount: number
  teachingHours: number
  students: StudentOption[]
  appointments: Appointment[]
  onCredentialsChange?: (credentials: TutorCredential[]) => void
}

export function TutorProfileWorkspaceView({
  tutor,
  completedSessionCount,
  teachingHours,
  students,
  appointments,
  onCredentialsChange,
}: TutorProfileWorkspaceViewProps) {
  const verified = isTutorVerified(tutor)
  const credentials = tutor.credentials ?? []
  const [uploadOpen, setUploadOpen] = useState(false)
  const canUpload = verified && canSubmitMoreCredentials(credentials)
  const monthlyEstimate = estimateMonthlyIncome(tutor.hourlyRate)
  const ratingDisplay =
    tutor.ratingCount > 0 ? tutor.averageRating.toFixed(1) : '—'

  return (
    <div className="tutor-profile-page">
      <TutorProfilePageChrome
        title="My Profile"
        subtitle="Manage your tutor profile, credentials, and session settings"
        breadcrumbs={[
          { label: 'Dashboard', to: '/tutor' },
          { label: 'My Profile', active: true },
        ]}
      />

      <div className="glass-card tutor-prof-header-card tutor-prof-fade-in tutor-prof-fd2">
        <div className="tutor-prof-header-banner" aria-hidden />
        <div className="tutor-prof-header-inner">
          <div className="tutor-prof-avatar-wrap">
            <div className="tutor-prof-avatar">
              <TutorProfileAvatar tutor={tutor} alt="" className="h-full w-full object-cover" />
            </div>
            {verified && (
              <div className="tutor-prof-verified-badge" title="Verified tutor">
                <Icon
                  icon="ph:seal-check-fill"
                  style={{ color: 'var(--tutor-prof-verified-text)', fontSize: 14 }}
                />
              </div>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 200, paddingBottom: 4 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                marginBottom: 6,
                flexWrap: 'wrap',
              }}
            >
              <h2 className="tutor-prof-name">{tutor.displayName}</h2>
              {verified && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Icon
                    icon="ph:seal-check-fill"
                    style={{ color: 'var(--tutor-prof-verified-text)', fontSize: 15 }}
                  />
                  <span className="tutor-prof-verified-label">Verified Tutor</span>
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <span className="tutor-prof-meta-line">
                <Icon icon="ph:graduation-cap" style={{ fontSize: 13, color: 'var(--text-faint)' }} />
                {formatTutorEducationLine(tutor)}
              </span>
              {tutor.location && (
                <>
                  <span style={{ color: 'var(--text-ghost)' }}>·</span>
                  <span className="tutor-prof-meta-line">
                    <Icon icon="ph:map-pin" style={{ fontSize: 13, color: 'var(--text-ghost)' }} />
                    {tutor.location}
                  </span>
                </>
              )}
              {tutor.phone ? (
                <>
                  <span style={{ color: 'var(--text-ghost)' }}>·</span>
                  <span className="tutor-prof-meta-line">
                    <Icon icon="ph:phone" style={{ fontSize: 13, color: 'var(--text-ghost)' }} />
                    {tutor.phone}
                  </span>
                </>
              ) : null}
            </div>

            {tutor.subjects.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                {tutor.subjects.map((subject) => (
                  <span key={subject} className="tutor-prof-subject-tag">
                    <Icon
                      icon={getSubjectIcon(subject)}
                      style={{ fontSize: 12, color: getSubjectTagColor(subject) }}
                    />
                    {subject}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, paddingBottom: 4, flexWrap: 'wrap' }}>
            <Link to="/tutor/profile?mode=edit" className="btn-primary">
              <Icon icon="ph:pencil-simple" width={14} />
              Edit Profile
            </Link>
            <Link to="/tutor/profile?mode=preview" className="btn-secondary">
              <Icon icon="ph:eye" width={14} />
              Preview
            </Link>
          </div>
        </div>
      </div>

      <div className="tutor-prof-stats-grid tutor-prof-fade-in tutor-prof-fd3">
        <div className="tutor-prof-stat-mini">
          <div className="tutor-prof-stat-icon" style={{ background: 'rgba(6,182,212,0.1)' }}>
            <Icon icon="ph:video-camera-fill" style={{ color: '#06b6d4', fontSize: 20 }} />
          </div>
          <div>
            <div className="tutor-prof-stat-value">{completedSessionCount}</div>
            <div className="tutor-prof-stat-label">Sessions Delivered</div>
          </div>
        </div>
        <div className="tutor-prof-stat-mini">
          <div className="tutor-prof-stat-icon" style={{ background: 'rgba(139,92,246,0.1)' }}>
            <Icon icon="ph:clock-fill" style={{ color: '#8b5cf6', fontSize: 20 }} />
          </div>
          <div>
            <div className="tutor-prof-stat-value">
              {teachingHours}
              <span className="tutor-prof-stat-unit">hrs</span>
            </div>
            <div className="tutor-prof-stat-label">Total Teaching Time</div>
          </div>
        </div>
        <div className="tutor-prof-stat-mini">
          <div className="tutor-prof-stat-icon" style={{ background: 'rgba(245,158,11,0.1)' }}>
            <Icon icon="ph:star-fill" style={{ color: '#f59e0b', fontSize: 20 }} />
          </div>
          <div>
            <div className="tutor-prof-stat-value">
              {ratingDisplay}
              {tutor.ratingCount > 0 && <span className="tutor-prof-stat-unit">/5</span>}
            </div>
            <div className="tutor-prof-stat-label">Average Rating</div>
          </div>
        </div>
        <div className="tutor-prof-stat-mini">
          <div className="tutor-prof-stat-icon" style={{ background: 'rgba(244,63,94,0.1)' }}>
            <Icon icon="ph:users-three-fill" style={{ color: '#f43f5e', fontSize: 20 }} />
          </div>
          <div>
            <div className="tutor-prof-stat-value">{students.length}</div>
            <div className="tutor-prof-stat-label">Active Students</div>
          </div>
        </div>
      </div>

      <div className="tutor-prof-two-col tutor-prof-fade-in tutor-prof-fd4">
        <div className="tutor-prof-section-card">
          <div className="tutor-prof-section-header">
            <span className="tutor-prof-section-title">
              <Icon icon="ph:scroll-bar-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
              Qualifications & Documents
            </span>
            {canUpload ? (
              <button
                type="button"
                className="tutor-prof-btn-ghost-sm"
                onClick={() => setUploadOpen(true)}
              >
                <Icon icon="ph:plus" width={13} />
                Upload
              </button>
            ) : verified ? null : (
              <Link to="/tutor/verification" className="tutor-prof-btn-ghost-sm">
                <Icon icon="ph:shield-check" width={13} />
                Get Verified
              </Link>
            )}
          </div>
          <div className="tutor-prof-section-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {credentials.length === 0 ? (
              <p className="tutor-prof-empty">
                {verified
                  ? 'No credentials uploaded yet. Add diplomas, licenses, or certificates for admin review.'
                  : 'Complete Get Verified first, then upload credentials from edit profile.'}
              </p>
            ) : (
              credentials.map((credential, index) => (
                <CredentialDocCard key={credential.id} credential={credential} index={index} />
              ))
            )}
          </div>
        </div>

        <div className="tutor-prof-section-card">
          <div className="tutor-prof-section-header">
            <span className="tutor-prof-section-title">
              <Icon icon="ph:clock-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
              Session Settings
            </span>
            <Link to="/tutor/profile?mode=edit" className="tutor-prof-btn-ghost-sm">
              <Icon icon="ph:pencil-simple" width={13} />
              Edit
            </Link>
          </div>
          <div className="tutor-prof-section-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
              <div className="tutor-prof-rate-badge">
                <span className="tutor-prof-rate-value">₱{tutor.hourlyRate}</span>
                <span className="tutor-prof-rate-unit">/hour</span>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>
                  Estimated Monthly Income
                </div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    lineHeight: 1,
                    fontFamily: "'JetBrains Mono', ui-monospace, monospace",
                  }}
                >
                  ₱{monthlyEstimate.toLocaleString()}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 3 }}>
                  Based on ~12 sessions/month
                </div>
              </div>
            </div>

            <div className="tutor-prof-info-banner">
              <Icon
                icon="ph:info"
                style={{ color: 'var(--tutor-prof-info-text)', fontSize: 16, marginTop: 1, flexShrink: 0 }}
              />
              <p>Your rate is visible to students when they browse tutors and book sessions.</p>
            </div>

            <div style={{ marginBottom: 18 }}>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--text-faint)',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  marginBottom: 10,
                }}
              >
                Session Mode
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <div
                  className={`tutor-prof-mode-card${isModeActive(tutor.mode, 'online') ? ' active' : ' inactive'}`}
                >
                  <Icon
                    icon="ph:video-camera-fill"
                    style={{
                      color: isModeActive(tutor.mode, 'online') ? '#06b6d4' : 'var(--text-faint)',
                      fontSize: 16,
                    }}
                  />
                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: isModeActive(tutor.mode, 'online')
                          ? 'var(--text-primary)'
                          : 'var(--text-tertiary)',
                      }}
                    >
                      Online
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Via video call</div>
                  </div>
                  {isModeActive(tutor.mode, 'online') && (
                    <Icon
                      icon="ph:check-circle-fill"
                      style={{ color: '#06b6d4', fontSize: 16, marginLeft: 'auto' }}
                    />
                  )}
                </div>
                <div
                  className={`tutor-prof-mode-card${isModeActive(tutor.mode, 'home') ? ' active' : ' inactive'}`}
                >
                  <Icon
                    icon="ph:map-pin"
                    style={{
                      color: isModeActive(tutor.mode, 'home') ? '#06b6d4' : 'var(--text-faint)',
                      fontSize: 16,
                    }}
                  />
                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: isModeActive(tutor.mode, 'home')
                          ? 'var(--text-primary)'
                          : 'var(--text-tertiary)',
                      }}
                    >
                      Face-to-Face
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-ghost)' }}>At your location</div>
                  </div>
                  {isModeActive(tutor.mode, 'home') && (
                    <Icon
                      icon="ph:check-circle-fill"
                      style={{ color: '#06b6d4', fontSize: 16, marginLeft: 'auto' }}
                    />
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/tutor/appointments" className="btn-primary">
                <Icon icon="ph:calendar-dots" width={14} />
                Appointments
              </Link>
              <Link to="/tutor/assignments" className="btn-secondary">
                <Icon icon="ph:notebook" width={14} />
                Assignments
              </Link>
            </div>
          </div>
        </div>
      </div>

      <TutorCredentialUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        tutorId={tutor.uid}
        credentials={credentials}
        onSubmitted={(created) => {
          onCredentialsChange?.([...credentials, created])
        }}
      />

      <div className="tutor-prof-section-card tutor-prof-fade-in tutor-prof-fd5" style={{ marginBottom: 18 }}>
        <div className="tutor-prof-section-header">
          <span className="tutor-prof-section-title">
            <Icon icon="ph:users-three-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
            Connected Students
            <span style={{ fontSize: 11, color: 'var(--text-faint)', fontWeight: 400, marginLeft: 4 }}>
              ({students.length} active)
            </span>
          </span>
          <Link to="/tutor/assignments" className="tutor-prof-btn-ghost-sm">
            <Icon icon="ph:user-plus" width={13} />
            Manage
          </Link>
        </div>
        <div className="tutor-prof-section-body">
          {students.length === 0 ? (
            <p className="tutor-prof-empty">
              Students appear here after you have confirmed or completed sessions together.
            </p>
          ) : (
            <div className="tutor-prof-student-grid">
              {students.map((student) => (
                <TutorProfileStudentRow
                  key={student.uid}
                  tutorId={tutor.uid}
                  studentId={student.uid}
                  displayName={student.displayName}
                  grade={student.grade}
                  subject={primarySubjectForStudent(student.uid, appointments)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function CredentialDocCard({ credential, index }: { credential: TutorCredential; index: number }) {
  const iconStyle = getDocIconStyle(index)
  const href = getSubmissionDownloadUrl(
    credential.fileUrl,
    credential.fileName,
    credential.mimeType,
  )

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="tutor-prof-doc-card"
    >
      <div className="tutor-prof-doc-icon" style={{ background: iconStyle.bg }}>
        {isCredentialImage(credential.mimeType) ? (
          <img
            src={credential.fileUrl}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }}
          />
        ) : (
          <Icon icon="ph:file-text" style={{ color: iconStyle.color, fontSize: 18 }} />
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="tutor-prof-doc-name">{credential.title}</div>
        <div className="tutor-prof-doc-meta">
          {credential.issuingBody}
          {credential.yearIssued ? ` · ${credential.yearIssued}` : ''}
        </div>
      </div>
      <span className={`tutor-prof-doc-status ${credentialDocStatusClass(credential.status)}`}>
        <Icon icon={credentialDocStatusIcon(credential.status)} width={10} />
        {credentialDocStatusLabel(credential.status)}
      </span>
    </a>
  )
}

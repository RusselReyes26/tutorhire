import { useEffect, useState } from 'react'
import { Icon } from '@iconify/react'
import { useSearchParams } from 'react-router-dom'
import { AdminAnnouncementsTab } from '@/components/admin/AdminAnnouncementsTab'
import { AdminOverviewView } from '@/components/admin/AdminOverviewView'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminPlaceholderView } from '@/components/admin/AdminPlaceholderView'
import { AdminReportsTab } from '@/components/admin/AdminReportsTab'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { VerificationStatusBadge } from '@/components/VerificationStatusBadge'
import { TutorRatingDisplay } from '@/components/TutorRatingDisplay'
import { useAdminShell } from '@/context/AdminShellContext'
import { useAuth } from '@/context/AuthContext'
import { shellClasses } from '@/types/ui'
import {
  approveVerificationApplication,
  getAdminStats,
  getPendingApplications,
  listAllTutorsForAdmin,
  listAllUsers,
  rejectVerificationApplication,
  setTutorVerified,
  type AdminStats,
} from '@/services/admin'
import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import type { VerificationApplication } from '@/types/verification'
import type { PendingCredentialReview } from '@/types/tutorCredential'
import type { PendingProfilePhotoReview } from '@/types/tutorProfilePhoto'
import { isCredentialImage, isCredentialPdf } from '@/utils/tutorCredentials'
import { getTutorAvatarUrl } from '@/utils/tutorProfilePhoto'
import { getCredentialFileViewUrl, getSubmissionDownloadUrl } from '@/services/storage'
import {
  approveTutorCredential,
  listPendingCredentialReviews,
  rejectTutorCredential,
} from '@/services/tutorCredentials'
import {
  approveTutorProfilePhoto,
  listPendingProfilePhotoReviews,
  rejectTutorProfilePhoto,
} from '@/services/tutorProfilePhotos'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import {
  adminAvatarStyle,
  formatAdminDate,
  roleIcon,
} from '@/utils/adminUi'

type AdminTab =
  | 'overview'
  | 'analytics'
  | 'revenue'
  | 'users'
  | 'verification'
  | 'credentials'
  | 'tutors'
  | 'reports'
  | 'announcements'
  | 'settings'
  | 'audit'

export function AdminDashboard() {
  const { profile } = useAuth()
  const { refresh: refreshAdminStats } = useAdminShell()
  const [searchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as AdminTab) || 'overview'
  const shell = shellClasses('admin')
  const userSearch = (searchParams.get('search') ?? '').toLowerCase()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [users, setUsers] = useState<AppUser[]>([])
  const [tutors, setTutors] = useState<TutorProfile[]>([])
  const [pending, setPending] = useState<VerificationApplication[]>([])
  const [pendingCredentials, setPendingCredentials] = useState<PendingCredentialReview[]>([])
  const [pendingPhotos, setPendingPhotos] = useState<PendingProfilePhotoReview[]>([])
  const [selected, setSelected] = useState<VerificationApplication | null>(null)
  const [selectedCredential, setSelectedCredential] = useState<PendingCredentialReview | null>(null)
  const [selectedPhoto, setSelectedPhoto] = useState<PendingProfilePhotoReview | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [credentialRejectReason, setCredentialRejectReason] = useState('')
  const [photoRejectReason, setPhotoRejectReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [statsData, pendingApps, usersData, tutorsData, credentialQueue, photoQueue] = await Promise.all([
        getAdminStats(),
        getPendingApplications(),
        listAllUsers(),
        listAllTutorsForAdmin(),
        listPendingCredentialReviews(),
        listPendingProfilePhotoReviews(),
      ])
      setStats(statsData)
      setPending(pendingApps)
      setPendingCredentials(credentialQueue)
      setPendingPhotos(photoQueue)
      setUsers(usersData)
      setTutors(tutorsData)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    if (tab === 'credentials') {
      Promise.all([listPendingCredentialReviews(), listPendingProfilePhotoReviews()])
        .then(([credentials, photos]) => {
          setPendingCredentials(credentials)
          setPendingPhotos(photos)
        })
        .catch((err) => setError(getFirebaseErrorMessage(err)))
    }
  }, [tab])

  const filteredUsers = userSearch
    ? users.filter(
        (u) =>
          u.displayName.toLowerCase().includes(userSearch) ||
          u.email.toLowerCase().includes(userSearch),
      )
    : users

  const filteredTutors = userSearch
    ? tutors.filter(
        (t) =>
          t.displayName.toLowerCase().includes(userSearch) ||
          t.email.toLowerCase().includes(userSearch),
      )
    : tutors

  async function handleApprove(app: VerificationApplication) {
    if (!profile) return
    setActing(true)
    setError('')
    try {
      await approveVerificationApplication(app.id, app.tutorId, profile.uid)
      setMessage(`${app.tutorName} is now a verified tutor.`)
      setSelected(null)
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  async function handleReject(app: VerificationApplication) {
    if (!profile || !rejectReason.trim()) {
      setError('Please provide a rejection reason.')
      return
    }
    setActing(true)
    setError('')
    try {
      await rejectVerificationApplication(app.id, app.tutorId, profile.uid, rejectReason)
      setMessage(`Application from ${app.tutorName} was declined.`)
      setSelected(null)
      setRejectReason('')
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  async function handleApproveCredential(item: PendingCredentialReview) {
    if (!profile) return
    setActing(true)
    setError('')
    try {
      await approveTutorCredential(item.tutorId, item.id, profile.uid)
      setMessage(`Credential "${item.title}" approved for ${item.tutorName}.`)
      setSelectedCredential(null)
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  async function handleRejectCredential(item: PendingCredentialReview) {
    if (!profile || !credentialRejectReason.trim()) {
      setError('Please provide a rejection reason.')
      return
    }
    setActing(true)
    setError('')
    try {
      await rejectTutorCredential(item.tutorId, item.id, profile.uid, credentialRejectReason)
      setMessage(`Credential "${item.title}" from ${item.tutorName} was declined.`)
      setSelectedCredential(null)
      setCredentialRejectReason('')
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  async function handleApprovePhoto(item: PendingProfilePhotoReview) {
    if (!profile) return
    setActing(true)
    setError('')
    try {
      await approveTutorProfilePhoto(item.tutorId, profile.uid)
      setMessage(`Profile photo approved for ${item.tutorName}.`)
      setSelectedPhoto(null)
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  async function handleRejectPhoto(item: PendingProfilePhotoReview) {
    if (!profile || !photoRejectReason.trim()) {
      setError('Please provide a rejection reason.')
      return
    }
    setActing(true)
    setError('')
    try {
      await rejectTutorProfilePhoto(item.tutorId, profile.uid, photoRejectReason)
      setMessage(`Profile photo from ${item.tutorName} was declined.`)
      setSelectedPhoto(null)
      setPhotoRejectReason('')
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  async function handleToggleVerified(tutor: TutorProfile) {
    setActing(true)
    setError('')
    try {
      await setTutorVerified(tutor.uid, !tutor.verified)
      setMessage(
        tutor.verified
          ? `${tutor.displayName} is no longer verified.`
          : `${tutor.displayName} is now verified.`,
      )
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  return (
    <>
      {loading && tab !== 'overview' && (
        <LoadingSpinner label="Loading admin data..." size="sm" variant="admin" />
      )}
      {error && <p className={`mt-4 ${shell.alertError}`}>{error}</p>}
      {message && <p className={`mt-4 ${shell.alertSuccess}`}>{message}</p>}

      {tab === 'overview' && stats && (
        <AdminOverviewView
          stats={stats}
          users={users}
          tutors={tutors}
          onRefresh={() => void load()}
          loading={loading}
        />
      )}

      {tab === 'analytics' && (
        <AdminPlaceholderView
          title="Analytics"
          subtitle="Platform growth and engagement metrics"
          icon="ph:chart-line-up"
          description="Charts for signups, sessions, and retention will appear here."
        />
      )}

      {tab === 'revenue' && (
        <AdminPlaceholderView
          title="Revenue"
          subtitle="Verification fees and platform earnings"
          icon="ph:wallet"
          description="Revenue breakdowns and payout history will be tracked here."
        />
      )}

      {tab === 'reports' && <AdminReportsTab onQueueChanged={refreshAdminStats} />}

      {tab === 'settings' && (
        <AdminPlaceholderView
          title="Settings"
          subtitle="Platform configuration"
          icon="ph:gear-six"
          description="Admin preferences and platform settings will live here."
        />
      )}

      {tab === 'audit' && (
        <AdminPlaceholderView
          title="Audit Log"
          subtitle="Administrative action history"
          icon="ph:file-text"
          description="Immutable logs of admin actions will be recorded here."
        />
      )}

      {tab === 'verification' && (
        <section>
          <AdminPageHeader
            badge="Admin Control Panel"
            title="Verification Queue"
            subtitle="Review credentials and payment screenshots before approving tutors."
          />

          {!loading && pending.length === 0 && (
            <div className="section-card admin-placeholder-panel">
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No pending verification applications.</p>
            </div>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <ul className="space-y-3">
              {pending.map((app) => (
                <li key={app.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(app)}
                    className={`section-card w-full p-4 text-left transition${selected?.id === app.id ? ' ring-1 ring-cyan-500/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{app.tutorName}</p>
                        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{app.email}</p>
                      </div>
                      <VerificationStatusBadge status="pending_review" variant="admin" />
                    </div>
                    <p className="mt-2 text-xs" style={{ color: 'var(--text-faint)' }}>
                      Submitted {new Date(app.submittedAt).toLocaleString('en-PH')}
                    </p>
                  </button>
                </li>
              ))}
            </ul>

            {selected && (
              <div className={shell.panel}>
                <h4 className="admin-detail-section-title">{selected.legalName}</h4>
                <dl className="mt-4 space-y-2 text-sm">
                  <Row label="Phone" value={selected.phone} />
                  <Row label="Address" value={selected.address} />
                  <Row label="Education" value={selected.education} />
                  <Row label="Experience" value={`${selected.experienceYears} years`} />
                  <Row label="ID type" value={selected.idType} />
                </dl>
                <p className="mt-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {selected.teachingStatement}
                </p>

                <div className="mt-4 space-y-2 text-sm">
                  <DocLink label="ID front" url={selected.documents.idFrontUrl} />
                  <DocLink label="ID back" url={selected.documents.idBackUrl} />
                  <DocLink label="Diploma" url={selected.documents.diplomaUrl} />
                  {selected.documents.certificateUrls.map((url, i) => (
                    <DocLink key={url} label={`Certificate ${i + 1}`} url={url} />
                  ))}
                  {selected.documents.resumeUrl && (
                    <DocLink label="Resume" url={selected.documents.resumeUrl} />
                  )}
                  <DocLink label="Payment screenshot" url={selected.paymentScreenshotUrl} />
                </div>

                <p className="mt-4 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Fee paid: ₱{selected.paymentAmount}
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => handleApprove(selected)}
                    className="btn-primary"
                    style={{ background: '#16a34a' }}
                  >
                    Approve
                  </button>
                </div>

                <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                  <label className={shell.label}>Rejection reason</label>
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Explain what needs to be corrected..."
                    className={shell.textarea}
                  />
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => handleReject(selected)}
                    className="mt-2 rounded-lg border border-red-400/40 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-60"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {tab === 'credentials' && (
        <>
        <AdminPageHeader
          badge="Admin Control Panel"
          title="Credential Reviews"
          subtitle="Review profile photos and public credentials before they go live."
        />
        <section>
          <h3 className="admin-detail-section-title">Profile photo queue</h3>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Review tutor profile photos before they replace the default avatar on public profiles.
          </p>

          {!loading && pendingPhotos.length === 0 && (
            <div className="glass-card mt-4 p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No pending profile photo submissions.
            </div>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <ul className="space-y-3">
              {pendingPhotos.map((item) => (
                <li key={item.tutorId}>
                  <button
                    type="button"
                    onClick={() => setSelectedPhoto(item)}
                    className={`glass-card w-full p-4 text-left transition${selectedPhoto?.tutorId === item.tutorId ? ' ring-1 ring-cyan-500/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.tutorName}</p>
                        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                          {item.tutorEmail}
                        </p>
                      </div>
                      <VerificationStatusBadge status="pending_review" variant="admin" />
                    </div>
                    <p className="mt-2 text-xs" style={{ color: 'var(--text-faint)' }}>
                      Submitted {new Date(item.submittedAt).toLocaleString('en-PH')}
                    </p>
                  </button>
                </li>
              ))}
            </ul>

            {selectedPhoto && (
              <div className={shell.panel}>
                <h4 className="admin-detail-section-title">Profile photo review</h4>
                <dl className="mt-4 space-y-2 text-sm">
                  <Row label="Tutor" value={selectedPhoto.tutorName} />
                  <Row label="Email" value={selectedPhoto.tutorEmail} />
                  <Row label="File" value={selectedPhoto.fileName} />
                </dl>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      Currently live
                    </p>
                    <img
                      src={getTutorAvatarUrl({
                        profilePhotoUrl: selectedPhoto.currentApprovedPhotoUrl,
                        gender: selectedPhoto.gender,
                      })}
                      alt="Current public avatar"
                      className="mt-2 h-32 w-32 rounded-xl border object-cover"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    />
                  </div>
                  <div>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      Submitted photo
                    </p>
                    <img
                      src={selectedPhoto.fileUrl}
                      alt="Submitted profile photo"
                      className="mt-2 h-32 w-32 rounded-xl border object-cover"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    />
                  </div>
                </div>

                <a
                  href={selectedPhoto.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-block text-sm font-medium"
                  style={{ color: 'var(--accent)' }}
                >
                  Open full image
                </a>

                <div className="mt-6 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => handleApprovePhoto(selectedPhoto)}
                    className="btn-primary"
                    style={{ background: '#16a34a' }}
                  >
                    Approve
                  </button>
                </div>

                <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                  <label className={shell.label}>Rejection reason</label>
                  <textarea
                    rows={2}
                    value={photoRejectReason}
                    onChange={(e) => setPhotoRejectReason(e.target.value)}
                    placeholder="Explain why this photo cannot be published..."
                    className={shell.textarea}
                  />
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => handleRejectPhoto(selectedPhoto)}
                    className="mt-2 rounded-lg border border-red-400/40 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-60"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="mt-10">
          <h3 className="admin-detail-section-title">Public credentials queue</h3>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Review tutor-submitted certificates and licenses before they appear on public profiles.
          </p>

          {!loading && pendingCredentials.length === 0 && (
            <div className="glass-card mt-4 p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No pending credential submissions.
            </div>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <ul className="space-y-3">
              {pendingCredentials.map((item) => (
                <li key={`${item.tutorId}-${item.id}`}>
                  <button
                    type="button"
                    onClick={() => setSelectedCredential(item)}
                    className={`glass-card w-full p-4 text-left transition${selectedCredential?.id === item.id && selectedCredential?.tutorId === item.tutorId ? ' ring-1 ring-cyan-500/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.title}</p>
                        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                          {item.tutorName} · {item.issuingBody}
                        </p>
                      </div>
                      <VerificationStatusBadge status="pending_review" variant="admin" />
                    </div>
                    <p className="mt-2 text-xs" style={{ color: 'var(--text-faint)' }}>
                      Submitted {new Date(item.submittedAt).toLocaleString('en-PH')}
                    </p>
                  </button>
                </li>
              ))}
            </ul>

            {selectedCredential && (
              <div className={shell.panel}>
                <h4 className="admin-detail-section-title">{selectedCredential.title}</h4>
                <dl className="mt-4 space-y-2 text-sm">
                  <Row label="Tutor" value={selectedCredential.tutorName} />
                  <Row label="Email" value={selectedCredential.tutorEmail} />
                  <Row label="Issuing body" value={selectedCredential.issuingBody} />
                  <Row
                    label="Year issued"
                    value={selectedCredential.yearIssued ? String(selectedCredential.yearIssued) : '—'}
                  />
                  <Row label="File" value={selectedCredential.fileName} />
                </dl>

                {isCredentialImage(selectedCredential.mimeType) ? (
                  <img
                    src={selectedCredential.fileUrl}
                    alt={selectedCredential.title}
                    className="mt-4 max-h-64 w-full rounded-lg border object-contain"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  />
                ) : isCredentialPdf(selectedCredential.mimeType, selectedCredential.fileName) ? (
                  <iframe
                    title={selectedCredential.title}
                    src={getCredentialFileViewUrl(
                      selectedCredential.fileUrl,
                      selectedCredential.mimeType,
                      selectedCredential.fileName,
                    )}
                    className="mt-4 h-96 w-full rounded-lg border"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  />
                ) : (
                  <p className="mt-4 text-sm" style={{ color: 'var(--text-muted)' }}>
                    Document preview unavailable
                  </p>
                )}

                <a
                  href={getSubmissionDownloadUrl(
                    selectedCredential.fileUrl,
                    selectedCredential.fileName,
                    selectedCredential.mimeType,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-block text-sm font-medium"
                  style={{ color: 'var(--accent)' }}
                >
                  Open full file
                </a>

                <div className="mt-6 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => handleApproveCredential(selectedCredential)}
                    className="btn-primary"
                    style={{ background: '#16a34a' }}
                  >
                    Approve
                  </button>
                </div>

                <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
                  <label className={shell.label}>Rejection reason</label>
                  <textarea
                    rows={2}
                    value={credentialRejectReason}
                    onChange={(e) => setCredentialRejectReason(e.target.value)}
                    placeholder="Explain why this credential cannot be published..."
                    className={shell.textarea}
                  />
                  <button
                    type="button"
                    disabled={acting}
                    onClick={() => handleRejectCredential(selectedCredential)}
                    className="mt-2 rounded-lg border border-red-400/40 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-60"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
        </>
      )}

      {tab === 'tutors' && (
        <section>
          <AdminPageHeader
            badge="Admin Control Panel"
            title="Tutor Profiles"
            subtitle="Verify or unverify tutors. Verified tutors can accept bookings."
          />

          <div className="section-card" style={{ overflowX: 'auto' }}>
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Rating</th>
                  <th>Rate</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredTutors.map((tutor) => (
                  <tr key={tutor.uid}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{tutor.displayName}</td>
                    <td>{tutor.email}</td>
                    <td>
                      <VerificationStatusBadge
                        status={tutor.verificationStatus}
                        verified={tutor.verified}
                        variant="admin"
                      />
                    </td>
                    <td>
                      <TutorRatingDisplay
                        averageRating={tutor.averageRating}
                        ratingCount={tutor.ratingCount}
                        variant="admin"
                      />
                    </td>
                    <td>₱{tutor.hourlyRate}/hr</td>
                    <td>
                      <button
                        type="button"
                        disabled={acting}
                        onClick={() => handleToggleVerified(tutor)}
                        className={
                          tutor.verified
                            ? 'rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-60'
                            : 'btn-primary text-xs px-3 py-1.5'
                        }
                        style={tutor.verified ? undefined : { background: '#16a34a' }}
                      >
                        {tutor.verified ? 'Unverify' : 'Verify'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && filteredTutors.length === 0 && (
              <p className="p-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No tutor profiles found.
              </p>
            )}
          </div>
        </section>
      )}

      {tab === 'users' && (
        <section>
          <AdminPageHeader
            badge="Admin Control Panel"
            title="All Users"
            subtitle="Every registered account on the platform."
          />

          <div className="section-card" style={{ overflowX: 'auto' }}>
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const avatar = adminAvatarStyle(user)
                  return (
                  <tr key={user.uid}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="admin-data-avatar" style={avatar.style}>{avatar.initials}</div>
                        <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{user.displayName}</span>
                      </div>
                    </td>
                    <td>{user.email}</td>
                    <td>
                      <span className={`admin-role-tag ${user.role}`}>
                        <Icon icon={roleIcon(user.role)} style={{ fontSize: 10 }} />
                        {user.role}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {formatAdminDate(user.createdAt)}
                    </td>
                  </tr>
                )})}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'announcements' && (
        <section>
          <AdminPageHeader
            badge="Admin Control Panel"
            title="Announcements"
            subtitle="Publish platform-wide updates for students, tutors, and parents."
          />
          <AdminAnnouncementsTab />
        </section>
      )}
    </>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="w-28 shrink-0" style={{ color: 'var(--text-muted)' }}>
        {label}
      </dt>
      <dd style={{ color: 'var(--text-secondary)' }}>{value}</dd>
    </div>
  )
}

function isViewableImageUrl(url: string): boolean {
  return url.includes('/image/upload/') || /\.(jpe?g|png|webp|gif)(\?|$)/i.test(url)
}

function DocLink({ label, url }: { label: string; url: string }) {
  return (
    <div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="admin-link"
      >
        {label} →
      </a>
      {isViewableImageUrl(url) && (
        <img
          src={url}
          alt={label}
          className="mt-2 max-h-56 rounded-lg border border-slate-200 object-contain"
        />
      )}
    </div>
  )
}

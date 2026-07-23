import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { TutorCredentialUploadModal } from '@/components/tutor/TutorCredentialUploadModal'
import type { TutorCredential } from '@/types/tutorCredential'
import { MAX_TUTOR_CREDENTIALS } from '@/constants/tutorProfile'
import { deleteTutorCredential } from '@/services/tutorCredentials'
import { shellClasses } from '@/types/ui'
import {
  canSubmitMoreCredentials,
  countActiveCredentials,
  credentialStatusLabel,
  isCredentialImage,
} from '@/utils/tutorCredentials'
import { getSubmissionDownloadUrl } from '@/services/storage'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

interface TutorCredentialsManagerProps {
  tutorId: string
  verified: boolean
  credentials: TutorCredential[]
  onChange: (credentials: TutorCredential[]) => void
  appearance?: 'default' | 'workspace'
}

export function TutorCredentialsManager({
  tutorId,
  verified,
  credentials,
  onChange,
  appearance = 'default',
}: TutorCredentialsManagerProps) {
  const shell = shellClasses('tutor')
  const isWorkspace = appearance === 'workspace'
  const [uploadOpen, setUploadOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const activeCount = countActiveCredentials(credentials)
  const canAdd = verified && canSubmitMoreCredentials(credentials)

  useEffect(() => {
    if (window.location.hash !== '#tutor-credentials') return
    if (!canAdd) return
    setUploadOpen(true)
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  }, [canAdd])

  async function handleDelete(credentialId: string) {
    if (!window.confirm('Remove this credential from your profile?')) return
    setDeletingId(credentialId)
    setError('')
    try {
      await deleteTutorCredential(tutorId, credentialId)
      onChange(credentials.filter((c) => c.id !== credentialId))
      setMessage('Credential removed.')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  function handleCredentialSubmitted(created: TutorCredential) {
    onChange([...credentials, created])
    setMessage('Credential submitted for admin review.')
    setError('')
  }

  const uploadButton = canAdd ? (
    <button
      type="button"
      className={isWorkspace ? 'tutor-prof-btn-ghost-sm' : 'btn-secondary'}
      onClick={() => setUploadOpen(true)}
    >
      <Icon icon="ph:plus" width={13} />
      Upload
    </button>
  ) : null

  if (!verified) {
    const body = (
      <p className={isWorkspace ? 'tutor-prof-empty' : 'mt-2 text-sm'} style={isWorkspace ? undefined : { color: 'var(--text-muted)' }}>
        Public credentials can be uploaded after you are a verified tutor. Complete{' '}
        <Link to="/tutor/verification" className={shell.link}>
          Get Verified
        </Link>{' '}
        first.
      </p>
    )

    if (isWorkspace) {
      return (
        <div className="tutor-prof-section-card">
          <div className="tutor-prof-section-header">
            <span className="tutor-prof-section-title">
              <Icon icon="ph:files" style={{ color: '#06b6d4', fontSize: 16 }} />
              Credentials & Certificates
            </span>
          </div>
          <div className="tutor-prof-section-body">{body}</div>
        </div>
      )
    }

    return (
      <section className={shell.panel}>
        <h2 className="tutor-detail-section-title">Credentials & certificates</h2>
        {body}
      </section>
    )
  }

  const listContent = credentials.length > 0 && (
    <ul className={isWorkspace ? 'tutor-prof-credentials-list' : 'mt-4 space-y-3'}>
      {credentials.map((credential) => (
        <li
          key={credential.id}
          className={isWorkspace ? undefined : 'glass-card flex flex-wrap gap-4 p-4'}
          style={isWorkspace ? undefined : { background: 'var(--surface-elevated)' }}
        >
          {isWorkspace ? (
            <div className="tutor-prof-credential-edit-row">
              <div className="tutor-prof-doc-icon" style={{ background: 'rgba(6,182,212,0.1)' }}>
                {isCredentialImage(credential.mimeType) ? (
                  <img
                    src={credential.fileUrl}
                    alt={credential.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }}
                  />
                ) : (
                  <Icon icon="ph:file-text" style={{ color: '#06b6d4', fontSize: 18 }} />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="tutor-prof-doc-name">{credential.title}</div>
                <div className="tutor-prof-doc-meta">
                  {credential.issuingBody}
                  {credential.yearIssued ? ` · ${credential.yearIssued}` : ''}
                </div>
                <p className="tutor-prof-field-hint" style={{ marginTop: 4 }}>
                  {credentialStatusLabel(credential.status)}
                </p>
                {credential.status === 'rejected' && credential.rejectionReason && (
                  <p className="tutor-prof-field-error">{credential.rejectionReason}</p>
                )}
                <a
                  href={getSubmissionDownloadUrl(
                    credential.fileUrl,
                    credential.fileName,
                    credential.mimeType,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tutor-link"
                  style={{ display: 'inline-block', marginTop: 6, fontSize: 11 }}
                >
                  View file →
                </a>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(credential.id)}
                disabled={deletingId === credential.id}
                className="tutor-prof-remove-btn"
              >
                {deletingId === credential.id ? 'Removing...' : 'Remove'}
              </button>
            </div>
          ) : (
            <>
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border" style={{ borderColor: 'var(--border-subtle)' }}>
                {isCredentialImage(credential.mimeType) ? (
                  <img
                    src={credential.fileUrl}
                    alt={credential.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Icon icon="ph:file-pdf" width={28} style={{ color: '#f43f5e' }} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{credential.title}</p>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  {credential.issuingBody}
                  {credential.yearIssued ? ` · ${credential.yearIssued}` : ''}
                </p>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-faint)' }}>
                  {credentialStatusLabel(credential.status)}
                </p>
                {credential.status === 'rejected' && credential.rejectionReason && (
                  <p className="mt-2 text-xs text-red-400">Reason: {credential.rejectionReason}</p>
                )}
                <a
                  href={getSubmissionDownloadUrl(
                    credential.fileUrl,
                    credential.fileName,
                    credential.mimeType,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${shell.link} mt-2 inline-block text-xs`}
                >
                  View file →
                </a>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(credential.id)}
                disabled={deletingId === credential.id}
                className="self-start text-xs text-red-400 hover:underline disabled:opacity-60"
              >
                {deletingId === credential.id ? 'Removing...' : 'Remove'}
              </button>
            </>
          )}
        </li>
      ))}
    </ul>
  )

  const maxSlotsMessage = !canAdd && (
    <p className={isWorkspace ? 'tutor-prof-empty' : 'mt-4 text-sm'} style={isWorkspace ? undefined : { color: 'var(--text-muted)' }}>
      You have reached the maximum of {MAX_TUTOR_CREDENTIALS} credentials under review or approved.
      Remove one to submit another.
    </p>
  )

  const modal = (
    <TutorCredentialUploadModal
      open={uploadOpen}
      onClose={() => setUploadOpen(false)}
      tutorId={tutorId}
      credentials={credentials}
      onSubmitted={handleCredentialSubmitted}
    />
  )

  if (isWorkspace) {
    return (
      <>
        <div className="tutor-prof-section-card">
          <div className="tutor-prof-section-header">
            <span className="tutor-prof-section-title">
              <Icon icon="ph:files" style={{ color: '#06b6d4', fontSize: 16 }} />
              Credentials & Certificates
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                {activeCount}/{MAX_TUTOR_CREDENTIALS} slots
              </span>
              {uploadButton}
            </div>
          </div>
          <div className="tutor-prof-section-body">
            <p className="tutor-prof-field-hint" style={{ marginBottom: 14 }}>
              Upload diplomas, licenses, or certificates for admin review. Only the credential type
              appears on your public profile — files and personal details stay private.
            </p>
            {error && <p className={shell.alertError}>{error}</p>}
            {message && <p className={shell.alertSuccess}>{message}</p>}
            {listContent}
            {credentials.length === 0 && !maxSlotsMessage && (
              <p className="tutor-prof-empty">No credentials uploaded yet.</p>
            )}
            {maxSlotsMessage}
          </div>
        </div>
        {modal}
      </>
    )
  }

  return (
    <>
      <section className={`${shell.panel} mt-6`}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 className="tutor-detail-section-title">Credentials & certificates</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
              Upload diplomas, licenses, or certificates for admin review. Only the credential type
              appears on your public profile — files stay private.{' '}
              {activeCount}/{MAX_TUTOR_CREDENTIALS} slots in use (pending + approved).
            </p>
          </div>
          {uploadButton}
        </div>

        {error && <p className={shell.alertError}>{error}</p>}
        {message && <p className={shell.alertSuccess}>{message}</p>}
        {listContent}
        {maxSlotsMessage}
      </section>
      {modal}
    </>
  )
}

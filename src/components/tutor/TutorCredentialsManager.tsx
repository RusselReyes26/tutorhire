import { Icon } from '@iconify/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { TutorCredential } from '@/types/tutorCredential'
import { MAX_TUTOR_CREDENTIALS } from '@/constants/tutorProfile'
import {
  deleteTutorCredential,
  submitTutorCredential,
} from '@/services/tutorCredentials'
import { isUploadConfigured } from '@/services/storage'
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
  const [title, setTitle] = useState('')
  const [issuingBody, setIssuingBody] = useState('')
  const [yearIssued, setYearIssued] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const activeCount = countActiveCredentials(credentials)
  const canAdd = verified && canSubmitMoreCredentials(credentials)

  async function handleSubmit() {
    if (!file || !title.trim() || !issuingBody.trim()) {
      setError('Title, issuing body, and file are required.')
      return
    }

    const year = yearIssued.trim() ? Number(yearIssued) : null
    if (yearIssued.trim() && (Number.isNaN(year) || year! < 1950 || year! > new Date().getFullYear())) {
      setError('Enter a valid year issued.')
      return
    }

    setSubmitting(true)
    setError('')
    setMessage('')

    try {
      const created = await submitTutorCredential(tutorId, {
        title: title.trim(),
        issuingBody: issuingBody.trim(),
        yearIssued: year,
        file,
      })
      onChange([...credentials, created])
      setTitle('')
      setIssuingBody('')
      setYearIssued('')
      setFile(null)
      setMessage('Credential submitted for admin review.')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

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

  const uploadForm = canAdd ? (
    <div className={isWorkspace ? 'tutor-prof-credential-upload' : 'mt-6 space-y-4 border-t pt-6'} style={isWorkspace ? undefined : { borderColor: 'var(--border-subtle)' }}>
      <h3 className={isWorkspace ? 'tutor-prof-field-hint-title' : 'text-sm font-semibold'} style={isWorkspace ? undefined : { color: 'var(--text-secondary)' }}>
        Submit a new credential
      </h3>
      {!isUploadConfigured && (
        <p className={shell.alertWarning}>
          Cloudinary is not configured. Add keys to <code>.env</code> and restart the dev server.
        </p>
      )}
      <div className={isWorkspace ? 'tutor-prof-form-grid tutor-prof-form-grid-2' : 'grid gap-4 sm:grid-cols-2'}>
        <div>
          <label htmlFor="cred-title" className={shell.label}>
            Title
          </label>
          <input
            id="cred-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Licensed Professional Teacher"
            className={shell.input}
          />
        </div>
        <div>
          <label htmlFor="cred-issuer" className={shell.label}>
            Issuing body
          </label>
          <input
            id="cred-issuer"
            required
            value={issuingBody}
            onChange={(e) => setIssuingBody(e.target.value)}
            placeholder="e.g. PRC, STI College Lipa"
            className={shell.input}
          />
        </div>
      </div>
      <div className={isWorkspace ? 'tutor-prof-form-grid tutor-prof-form-grid-2' : 'grid gap-4 sm:grid-cols-2'}>
        <div>
          <label htmlFor="cred-year" className={shell.label}>
            Year issued (optional)
          </label>
          <input
            id="cred-year"
            type="number"
            min={1950}
            max={new Date().getFullYear()}
            value={yearIssued}
            onChange={(e) => setYearIssued(e.target.value)}
            className={shell.input}
          />
        </div>
        <div>
          <label htmlFor="cred-file" className={shell.label}>
            File (PDF, JPG, PNG — max 10 MB)
          </label>
          <input
            id="cred-file"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className={shell.input}
          />
        </div>
      </div>
      {error && <p className={shell.alertError}>{error}</p>}
      {message && <p className={shell.alertSuccess}>{message}</p>}
      <button
        type="button"
        disabled={submitting || !isUploadConfigured}
        onClick={() => handleSubmit()}
        className="btn-primary"
      >
        <Icon icon="ph:upload-simple" width={14} />
        {submitting ? 'Uploading...' : 'Submit for review'}
      </button>
    </div>
  ) : (
    <p className={isWorkspace ? 'tutor-prof-empty' : 'mt-4 text-sm'} style={isWorkspace ? undefined : { color: 'var(--text-muted)' }}>
      You have reached the maximum of {MAX_TUTOR_CREDENTIALS} credentials under review or approved.
      Remove one to submit another.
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
          <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
            {activeCount}/{MAX_TUTOR_CREDENTIALS} slots
          </span>
        </div>
        <div className="tutor-prof-section-body">
          <p className="tutor-prof-field-hint" style={{ marginBottom: 14 }}>
            Upload diplomas, licenses, or certificates. Each file is reviewed by an admin before it
            appears on your public profile.
          </p>
          {listContent}
          {uploadForm}
        </div>
      </div>
    )
  }

  return (
    <section className={`${shell.panel} mt-6`}>
      <h2 className="tutor-detail-section-title">Credentials & certificates</h2>
      <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
        Upload diplomas, licenses, or certificates. Each file is reviewed by an admin before it appears on
        your public profile. {activeCount}/{MAX_TUTOR_CREDENTIALS} slots in use (pending + approved).
      </p>

      {listContent}

      {uploadForm}
    </section>
  )
}

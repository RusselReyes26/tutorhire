import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { MAX_TUTOR_CREDENTIALS } from '@/constants/tutorProfile'
import { submitTutorCredential } from '@/services/tutorCredentials'
import { isUploadConfigured } from '@/services/storage'
import type { TutorCredential } from '@/types/tutorCredential'
import { canSubmitMoreCredentials, countActiveCredentials } from '@/utils/tutorCredentials'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/reports.css'

export interface TutorCredentialUploadModalProps {
  open: boolean
  onClose: () => void
  tutorId: string
  credentials: TutorCredential[]
  onSubmitted: (credential: TutorCredential) => void
}

export function TutorCredentialUploadModal({
  open,
  onClose,
  tutorId,
  credentials,
  onSubmitted,
}: TutorCredentialUploadModalProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [issuingBody, setIssuingBody] = useState('')
  const [yearIssued, setYearIssued] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const activeCount = countActiveCredentials(credentials)
  const canAdd = canSubmitMoreCredentials(credentials)

  useEffect(() => {
    if (!open) return
    setTitle('')
    setIssuingBody('')
    setYearIssued('')
    setFile(null)
    setError('')
    setSubmitting(false)
    if (fileRef.current) fileRef.current.value = ''
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, submitting, onClose])

  if (!open) return null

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

    try {
      const created = await submitTutorCredential(tutorId, {
        title: title.trim(),
        issuingBody: issuingBody.trim(),
        yearIssued: year,
        file,
      })
      onSubmitted(created)
      onClose()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="report-modal-backdrop"
      role="presentation"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="report-modal-box"
        role="dialog"
        aria-labelledby="credential-upload-title"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
        style={{ maxWidth: 520 }}
      >
        <div className="report-modal-header">
          <div className="report-modal-header-text">
            <h2 id="credential-upload-title" className="report-modal-title">
              Credentials &amp; certificates
            </h2>
            <p className="report-modal-subtitle">
              {activeCount}/{MAX_TUTOR_CREDENTIALS} slots · Submit for admin review
            </p>
          </div>
          <button
            type="button"
            className="report-modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
          >
            <Icon icon="ph:x" width={16} />
          </button>
        </div>

        <div className="report-modal-body">
          <p className="report-modal-privacy-note">
            Upload diplomas, licenses, or certificates. Admins review each file. Only the type name
            can appear publicly — the file itself stays private.
          </p>

          {!canAdd ? (
            <p className="report-modal-error">
              You have reached the maximum of {MAX_TUTOR_CREDENTIALS} credentials under review or
              approved. Remove one to submit another.
            </p>
          ) : (
            <>
              {!isUploadConfigured && (
                <p className="report-modal-error">
                  Cloudinary is not configured. Add keys to <code>.env</code> and restart the dev
                  server.
                </p>
              )}

              <div className="report-modal-field">
                <label htmlFor="cred-modal-title" className="report-modal-label">
                  Title
                </label>
                <input
                  id="cred-modal-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Licensed Professional Teacher"
                  className="report-modal-select"
                  disabled={submitting}
                />
              </div>

              <div className="report-modal-field">
                <label htmlFor="cred-modal-issuer" className="report-modal-label">
                  Issuing body
                </label>
                <input
                  id="cred-modal-issuer"
                  value={issuingBody}
                  onChange={(e) => setIssuingBody(e.target.value)}
                  placeholder="e.g. PRC, STI College Lipa"
                  className="report-modal-select"
                  disabled={submitting}
                />
              </div>

              <div className="report-modal-field">
                <label htmlFor="cred-modal-year" className="report-modal-label">
                  Year issued <span className="report-modal-optional">(optional)</span>
                </label>
                <input
                  id="cred-modal-year"
                  type="number"
                  min={1950}
                  max={new Date().getFullYear()}
                  value={yearIssued}
                  onChange={(e) => setYearIssued(e.target.value)}
                  placeholder="e.g. 2024"
                  className="report-modal-select"
                  disabled={submitting}
                />
              </div>

              <div className="report-modal-field">
                <span className="report-modal-label" id="cred-modal-file-label">
                  File <span className="report-modal-optional">(PDF, JPG, PNG — max 10 MB)</span>
                </span>
                <label
                  htmlFor="cred-modal-file"
                  className={`report-modal-upload${submitting ? ' report-modal-upload--disabled' : ''}`}
                  aria-labelledby="cred-modal-file-label"
                >
                  <Icon icon="ph:upload-simple" width={16} />
                  <span>{file ? file.name : 'Choose PDF or image'}</span>
                  <input
                    ref={fileRef}
                    id="cred-modal-file"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    className="report-modal-upload-input"
                    disabled={submitting}
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                {file && (
                  <button
                    type="button"
                    className="report-modal-upload-clear"
                    disabled={submitting}
                    onClick={() => {
                      setFile(null)
                      if (fileRef.current) fileRef.current.value = ''
                    }}
                  >
                    Remove file
                  </button>
                )}
              </div>

              {error && <p className="report-modal-error">{error}</p>}
            </>
          )}
        </div>

        <div className="report-modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          {canAdd && (
            <button
              type="button"
              className="btn-primary"
              disabled={submitting || !isUploadConfigured}
              onClick={() => void handleSubmit()}
            >
              <Icon icon="ph:upload-simple" width={14} />
              {submitting ? 'Uploading…' : 'Submit for review'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_TICKET_CATEGORY_LABELS,
  SUPPORT_TICKET_SUCCESS_MESSAGE,
  type SupportTicketCategory,
} from '@/constants/supportTickets'
import { submitSupportTicket } from '@/services/userReports'
import { isUploadConfigured, uploadReportAttachment } from '@/services/storage'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/reports.css'

const CATEGORY_PLACEHOLDERS: Partial<Record<SupportTicketCategory, string>> = {
  account_deletion:
    'Include your full name and registered email. Explain why you want your account and data removed...',
  payment_issue: 'Describe the booking or payment issue, including dates and amounts if known...',
  platform_issue: 'Describe what went wrong, what you expected, and any steps to reproduce...',
}

function settingsPathForRole(role: string): string {
  if (role === 'parent') return '/parent/settings'
  if (role === 'tutor') return '/tutor/settings'
  if (role === 'admin') return '/admin'
  return '/student/settings'
}

export interface SubmitSupportTicketModalProps {
  open: boolean
  onClose: () => void
  initialCategory?: SupportTicketCategory
  descriptionPlaceholder?: string
  onSubmitted?: () => void
}

export function SubmitSupportTicketModal({
  open,
  onClose,
  initialCategory,
  descriptionPlaceholder,
  onSubmitted,
}: SubmitSupportTicketModalProps) {
  const { profile } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)
  const [category, setCategory] = useState<SupportTicketCategory>(initialCategory ?? 'other')
  const [description, setDescription] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (open) {
      setCategory(initialCategory ?? 'other')
      setDescription('')
      setAttachment(null)
      setError('')
      setSent(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }, [open, initialCategory])

  if (!open || !profile) return null

  const placeholder =
    descriptionPlaceholder ??
    CATEGORY_PLACEHOLDERS[category] ??
    'Describe your issue with enough detail for our team to review...'

  const settingsPath = settingsPathForRole(profile.role)

  async function handleSubmit() {
    if (!profile) return
    if (description.trim().length < 10) {
      setError('Please describe the issue in at least 10 characters.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      let attachmentUrl: string | undefined
      let attachmentFileName: string | undefined
      let attachmentMimeType: string | undefined

      if (attachment) {
        if (!isUploadConfigured) {
          throw new Error('File upload is not configured. Submit without an attachment or try again later.')
        }
        const uploaded = await uploadReportAttachment(profile.uid, attachment)
        attachmentUrl = uploaded.url
        attachmentFileName = uploaded.fileName
        attachmentMimeType = uploaded.mimeType
      }

      await submitSupportTicket({
        reporterId: profile.uid,
        reporterName: profile.displayName,
        reporterRole: profile.role,
        category,
        description,
        attachmentUrl,
        attachmentFileName,
        attachmentMimeType,
      })

      setSent(true)
      onSubmitted?.()
      window.setTimeout(() => {
        setSent(false)
        onClose()
      }, 2200)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="report-modal-backdrop" role="presentation" onClick={sent ? undefined : onClose}>
      <div
        className="report-modal-box"
        role="dialog"
        aria-labelledby="support-ticket-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        {sent ? (
          <div className="report-modal-success">
            <span className="report-modal-success-icon" aria-hidden>
              <Icon icon="ph:check-circle-fill" width={40} />
            </span>
            <h2 id="support-ticket-modal-title" className="report-modal-success-title">
              Ticket sent
            </h2>
            <p className="report-modal-success-text">{SUPPORT_TICKET_SUCCESS_MESSAGE}</p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setSent(false)
                onClose()
              }}
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="report-modal-header">
              <div className="report-modal-header-text">
                <h2 id="support-ticket-modal-title" className="report-modal-title">
                  Submit a support ticket
                </h2>
                <p className="report-modal-subtitle">
                  Send a request to TutorHire support. Track it anytime in{' '}
                  <Link to={settingsPath} onClick={onClose}>
                    Settings → My reports
                  </Link>
                  .
                </p>
              </div>
              <button
                type="button"
                className="report-modal-close"
                onClick={onClose}
                aria-label="Close"
                disabled={submitting}
              >
                <Icon icon="ph:x" width={16} />
              </button>
            </div>

            <div className="report-modal-body">
              <div className="report-modal-field">
                <label className="report-modal-label" htmlFor="support-ticket-category">
                  Category
                </label>
                <select
                  id="support-ticket-category"
                  className="report-modal-select"
                  value={category}
                  onChange={(event) => setCategory(event.target.value as SupportTicketCategory)}
                >
                  {SUPPORT_TICKET_CATEGORIES.map((value) => (
                    <option key={value} value={value}>
                      {SUPPORT_TICKET_CATEGORY_LABELS[value]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="report-modal-field">
                <label className="report-modal-label" htmlFor="support-ticket-description">
                  Details
                </label>
                <textarea
                  id="support-ticket-description"
                  className="report-modal-textarea"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={placeholder}
                  maxLength={2000}
                />
                <div className="report-modal-char-count">{description.trim().length}/2000</div>
              </div>

              <div className="report-modal-field">
                <span className="report-modal-label" id="support-ticket-attachment-label">
                  Attachment <span className="report-modal-optional">(optional)</span>
                </span>
                <label
                  htmlFor="support-ticket-attachment"
                  className="report-modal-upload"
                  aria-labelledby="support-ticket-attachment-label"
                >
                  <Icon icon="ph:paperclip" width={16} />
                  <span>{attachment ? attachment.name : 'Add screenshot or file'}</span>
                  <input
                    ref={fileRef}
                    id="support-ticket-attachment"
                    type="file"
                    className="report-modal-upload-input"
                    accept=".pdf,.jpg,.jpeg,.png,.txt,.doc,.docx,image/*"
                    onChange={(event) => setAttachment(event.target.files?.[0] ?? null)}
                  />
                </label>
                {attachment && (
                  <button
                    type="button"
                    className="report-modal-upload-clear"
                    onClick={() => {
                      setAttachment(null)
                      if (fileRef.current) fileRef.current.value = ''
                    }}
                  >
                    Remove file
                  </button>
                )}
              </div>

              {error && <p className="report-modal-error">{error}</p>}
            </div>

            <div className="report-modal-actions">
              <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => void handleSubmit()}
                disabled={submitting}
              >
                {submitting ? 'Submitting…' : 'Submit ticket'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

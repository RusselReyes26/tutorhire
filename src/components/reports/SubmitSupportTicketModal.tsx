import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  SUPPORT_TICKET_CATEGORIES,
  SUPPORT_TICKET_CATEGORY_LABELS,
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

export interface SubmitSupportTicketModalProps {
  open: boolean
  onClose: () => void
  initialCategory?: SupportTicketCategory
  onSubmitted?: () => void
}

export function SubmitSupportTicketModal({
  open,
  onClose,
  initialCategory,
  onSubmitted,
}: SubmitSupportTicketModalProps) {
  const { profile } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)
  const [category, setCategory] = useState<SupportTicketCategory>(initialCategory ?? 'other')
  const [description, setDescription] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setCategory(initialCategory ?? 'other')
      setDescription('')
      setAttachment(null)
      setError('')
      if (fileRef.current) fileRef.current.value = ''
    }
  }, [open, initialCategory])

  if (!open || !profile) return null

  const placeholder =
    CATEGORY_PLACEHOLDERS[category] ??
    'Describe your issue with enough detail for our team to review...'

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

      onSubmitted?.()
      onClose()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="report-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="report-modal-box"
        role="dialog"
        aria-labelledby="support-ticket-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="report-modal-header">
          <h2 id="support-ticket-modal-title" className="report-modal-title">
            Submit a support ticket
          </h2>
          <button type="button" className="report-modal-close" onClick={onClose} aria-label="Close">
            <Icon icon="ph:x" width={16} />
          </button>
        </div>
        <p className="report-modal-subtitle">
          Send a request to TutorHire support. You can track status under Settings → My reports.
        </p>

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
        </div>

        <div className="report-modal-field">
          <label className="report-modal-label" htmlFor="support-ticket-attachment">
            Attachment (optional)
          </label>
          <input
            ref={fileRef}
            id="support-ticket-attachment"
            type="file"
            className="report-modal-file-input"
            accept=".pdf,.jpg,.jpeg,.png,.txt,.doc,.docx,image/*"
            onChange={(event) => setAttachment(event.target.files?.[0] ?? null)}
          />
          {attachment && (
            <div className="report-attachment-preview">
              <Icon icon="ph:paperclip" width={14} />
              {attachment.name}
              <button
                type="button"
                className="btn-ghost"
                style={{ padding: '2px 8px', fontSize: 10 }}
                onClick={() => {
                  setAttachment(null)
                  if (fileRef.current) fileRef.current.value = ''
                }}
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {error && <p className="report-modal-error">{error}</p>}

        <div className="report-modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={() => void handleSubmit()} disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit ticket'}
          </button>
        </div>
      </div>
    </div>
  )
}

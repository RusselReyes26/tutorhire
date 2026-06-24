import { Icon } from '@iconify/react'
import { useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { submitUserReport } from '@/services/userReports'
import { isUploadConfigured, uploadReportAttachment } from '@/services/storage'
import type { UserRole } from '@/types'
import type { ReportCategory, ReportContextType } from '@/types/userReport'
import { REPORT_CATEGORY_LABELS } from '@/types/userReport'
import { isSupportTicketCategory } from '@/constants/supportTickets'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/reports.css'

const CATEGORIES = (Object.entries(REPORT_CATEGORY_LABELS) as [ReportCategory, string][]).filter(
  ([value]) => !isSupportTicketCategory(value) || value === 'other',
)

export interface ReportTarget {
  userId: string
  userName: string
  userRole: UserRole
}

export interface ReportUserModalProps {
  open: boolean
  onClose: () => void
  target: ReportTarget | null
  contextType?: ReportContextType
  conversationId?: string
  appointmentId?: string
  onSubmitted?: () => void
}

export function ReportUserModal({
  open,
  onClose,
  target,
  contextType = 'profile',
  conversationId,
  appointmentId,
  onSubmitted,
}: ReportUserModalProps) {
  const { profile } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)
  const [category, setCategory] = useState<ReportCategory>('harassment')
  const [description, setDescription] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!open || !target || !profile) return null

  const contextLabel =
    contextType === 'conversation'
      ? 'This report is linked to a conversation.'
      : contextType === 'appointment'
        ? 'This report is linked to an appointment.'
        : null

  async function handleSubmit() {
    if (!profile || !target) return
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
          throw new Error('File upload is not configured. Submit without an attachment or contact support.')
        }
        const uploaded = await uploadReportAttachment(profile.uid, attachment)
        attachmentUrl = uploaded.url
        attachmentFileName = uploaded.fileName
        attachmentMimeType = uploaded.mimeType
      }

      await submitUserReport({
        reporterId: profile.uid,
        reporterName: profile.displayName,
        reporterRole: profile.role,
        reportedUserId: target.userId,
        reportedUserName: target.userName,
        reportedUserRole: target.userRole,
        category,
        description,
        contextType,
        conversationId,
        appointmentId,
        attachmentUrl,
        attachmentFileName,
        attachmentMimeType,
      })

      setCategory('harassment')
      setDescription('')
      setAttachment(null)
      if (fileRef.current) fileRef.current.value = ''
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
        aria-labelledby="report-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="report-modal-title" className="report-modal-title">
          Report
        </h2>
        <p className="report-modal-subtitle">
          Report <strong>{target.userName}</strong> to TutorHire admins. False reports may result in account action.
        </p>

        {contextLabel && <div className="report-modal-context">{contextLabel}</div>}

        <div className="report-modal-field">
          <label className="report-modal-label" htmlFor="report-category">
            Category
          </label>
          <select
            id="report-category"
            className="report-modal-select"
            value={category}
            onChange={(event) => setCategory(event.target.value as ReportCategory)}
          >
            {CATEGORIES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="report-modal-field">
          <label className="report-modal-label" htmlFor="report-description">
            What happened?
          </label>
          <textarea
            id="report-description"
            className="report-modal-textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe the issue with enough detail for our team to review..."
            maxLength={2000}
          />
        </div>

        <div className="report-modal-field">
          <label className="report-modal-label" htmlFor="report-attachment">
            Attachment (optional)
          </label>
          <input
            ref={fileRef}
            id="report-attachment"
            type="file"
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
            {submitting ? 'Submitting…' : 'Submit report'}
          </button>
        </div>
      </div>
    </div>
  )
}

import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'
import {
  APPOINTMENT_REPORT_ELIGIBILITY_NOTE,
  APPOINTMENT_REPORT_ELIGIBILITY_POLICY_PATH,
  APPOINTMENT_REPORT_REFUND_NOTE,
  defaultReportCategory,
  getReportCategoryGuidance,
  USER_REPORT_CATEGORIES,
} from '@/constants/reportCategories'
import { TUTOR_REFUND_POLICY_PATH } from '@/constants/platformPolicies'
import { submitUserReport } from '@/services/userReports'
import { isUploadConfigured, uploadReportAttachment } from '@/services/storage'
import type { UserRole } from '@/types'
import type { ReportCategory, ReportContextType } from '@/types/userReport'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/reports.css'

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
  const [guidelinesOpen, setGuidelinesOpen] = useState(false)

  useEffect(() => {
    if (!open || !target) return
    setCategory(defaultReportCategory(contextType, target.userRole))
    setDescription('')
    setAttachment(null)
    setError('')
    setGuidelinesOpen(false)
    if (fileRef.current) fileRef.current.value = ''
  }, [open, target, contextType])

  if (!open || !target || !profile) return null

  const guidance = getReportCategoryGuidance(category)
  const showAppointmentTips = contextType === 'appointment'
  const showEligibilityTip = showAppointmentTips && target.userRole === 'student'

  const contextChip =
    contextType === 'conversation'
      ? 'Linked to conversation'
      : contextType === 'appointment'
        ? 'Linked to appointment'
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
          throw new Error(
            'File upload is not configured. Submit without an attachment or contact support.',
          )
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
        <div className="report-modal-header">
          <div className="report-modal-header-text">
            <h2 id="report-modal-title" className="report-modal-title">
              Report user
            </h2>
            <p className="report-modal-subtitle">
              Reporting <strong>{target.userName}</strong>
              {contextChip ? (
                <span className="report-modal-context-chip">{contextChip}</span>
              ) : null}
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
            <label className="report-modal-label" htmlFor="report-category">
              Category
            </label>
            <select
              id="report-category"
              className="report-modal-select"
              value={category}
              onChange={(event) => setCategory(event.target.value as ReportCategory)}
            >
              {USER_REPORT_CATEGORIES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <p className="report-modal-category-hint">{guidance.hint}</p>
            {guidance.policyPath && guidance.policyLabel ? (
              <p className="report-modal-category-policy">
                <Link to={guidance.policyPath} target="_blank" rel="noopener noreferrer">
                  {guidance.policyLabel}
                </Link>
              </p>
            ) : null}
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
              placeholder={guidance.placeholder}
              maxLength={2000}
            />
            <div className="report-modal-char-count">{description.trim().length}/2000</div>
          </div>

          <div className="report-modal-field">
            <label className="report-modal-label" htmlFor="report-attachment">
              Evidence <span className="report-modal-optional">(optional)</span>
            </label>
            <label htmlFor="report-attachment" className="report-modal-upload">
              <Icon icon="ph:paperclip" width={16} />
              <span>{attachment ? attachment.name : 'Add screenshot or file'}</span>
              <input
                ref={fileRef}
                id="report-attachment"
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

          <details
            className="report-modal-guidelines"
            open={guidelinesOpen}
            onToggle={(event) => setGuidelinesOpen((event.target as HTMLDetailsElement).open)}
          >
            <summary>
              <Icon icon="ph:info" width={14} />
              Guidelines &amp; policies
            </summary>
            <div className="report-modal-guidelines-body">
              <p>
                Submit only truthful reports with enough detail for our team to investigate. False or
                abusive reports may lead to account action.{' '}
                <Link to={ACCOUNT_SUSPENSION_POLICY_PATH} target="_blank" rel="noopener noreferrer">
                  Suspension policy
                </Link>
              </p>
              {showAppointmentTips && (
                <p>
                  {APPOINTMENT_REPORT_REFUND_NOTE}{' '}
                  <Link to={TUTOR_REFUND_POLICY_PATH} target="_blank" rel="noopener noreferrer">
                    Refund policy
                  </Link>
                </p>
              )}
              {showEligibilityTip && (
                <p>
                  {APPOINTMENT_REPORT_ELIGIBILITY_NOTE}{' '}
                  <Link
                    to={APPOINTMENT_REPORT_ELIGIBILITY_POLICY_PATH}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Eligibility policy
                  </Link>
                </p>
              )}
              <p className="report-modal-guidelines-note">
                This is not a support ticket — use Help Center for app or account issues.
              </p>
            </div>
          </details>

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
            {submitting ? 'Submitting…' : 'Submit report'}
          </button>
        </div>
      </div>
    </div>
  )
}

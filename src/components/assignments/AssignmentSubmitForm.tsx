import { Icon } from '@iconify/react'
import { type DragEvent, type FormEvent, useState } from 'react'
import { getAssignment, submitAssignment } from '@/services/assignments'
import { isUploadConfigured, uploadSubmissionFile } from '@/services/storage'
import type { Assignment } from '@/types/assignment'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'

interface AssignmentSubmitFormProps {
  assignment: Assignment
  studentUid: string
  onSubmitted: (assignment: Assignment) => void
  onCancel?: () => void
  showHeading?: boolean
}

export function AssignmentSubmitForm({
  assignment,
  studentUid,
  onSubmitted,
  onCancel,
  showHeading = true,
}: AssignmentSubmitFormProps) {
  const showToast = useDashboardShellToast()
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  function addFile(next: File | null) {
    if (!next) return
    if (next.size > 10 * 1024 * 1024) {
      showToast(`${next.name} exceeds 10MB limit`, 'ph:warning')
      return
    }
    setFile(next)
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragOver(false)
    addFile(event.dataTransfer.files[0] ?? null)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!file) {
      showToast('Please attach a file to submit', 'ph:warning')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const { url, fileName } = await uploadSubmissionFile(assignment.id, studentUid, file)
      await submitAssignment(assignment.id, url, fileName, notes)
      const updated = await getAssignment(assignment.id)
      if (!updated) throw new Error('Assignment not found after submit.')
      showToast(`"${assignment.title}" submitted successfully!`, 'ph:check-circle-fill')
      onSubmitted(updated)
      setNotes('')
      setFile(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {showHeading && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: 'rgba(6,182,212,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon icon="ph:paper-plane-tilt-fill" width={20} style={{ color: '#06b6d4' }} />
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>
              Submit Assignment
            </div>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '10px 0 20px' }}>
            Submitting:{' '}
            <strong style={{ color: 'var(--text-secondary)' }}>{assignment.title}</strong>
          </p>
        </>
      )}

      <div style={{ marginBottom: 16 }}>
        <label htmlFor="submit-notes" className="assign-detail-section-label">
          Your answer / notes
        </label>
        <textarea
          id="submit-notes"
          className="assign-textarea"
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Type your answer or add notes about your submission..."
        />
        <p style={{ fontSize: 11, color: 'var(--text-ghost)', marginTop: 6 }}>
          Notes are for your reference only until note submission is enabled.
        </p>
      </div>

      <div style={{ marginBottom: 20 }}>
        <div className="assign-detail-section-label" style={{ marginBottom: 8 }}>
          Attach file
        </div>

        {!isUploadConfigured && (
          <div className="assign-alert-warning" style={{ marginBottom: 12 }}>
            Cloudinary is not configured. Add keys to <code>.env</code> and restart the dev server.
          </div>
        )}

        <label
          className={`assign-upload-zone${dragOver ? ' dragover' : ''}${file ? ' has-file' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <Icon icon="ph:upload-simple" width={32} style={{ color: 'var(--text-faint)' }} />
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 8 }}>
            Drag & drop a file here, or{' '}
            <span style={{ color: '#06b6d4', fontWeight: 500 }}>browse</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-ghost)', marginTop: 4 }}>
            PDF, DOCX, JPG, PNG — max 10MB
          </div>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
            className="assign-upload-input"
            onChange={(e) => addFile(e.target.files?.[0] ?? null)}
          />
        </label>

        {file && (
          <div className="assign-file-item">
            <Icon icon="ph:file" width={16} style={{ color: 'var(--text-faint)' }} />
            <span
              style={{
                fontSize: 12,
                color: 'var(--text-secondary)',
                flex: 1,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {file.name}
            </span>
            <span style={{ fontSize: 10, color: 'var(--text-ghost)' }}>
              {(file.size / 1024).toFixed(0)}KB
            </span>
            <button
              type="button"
              className="assign-file-remove"
              onClick={() => setFile(null)}
              aria-label="Remove file"
            >
              <Icon icon="ph:x" width={14} />
            </button>
          </div>
        )}
      </div>

      {error && <p style={{ marginBottom: 12, fontSize: 12, color: '#f43f5e' }}>{error}</p>}

      <div className="assign-modal-actions">
        {onCancel && (
          <button type="button" className="assign-modal-ghost-btn" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="assign-action-btn primary"
          disabled={submitting || !file || !isUploadConfigured}
        >
          <Icon icon="ph:paper-plane-tilt-fill" width={14} />
          {submitting ? 'Submitting...' : 'Submit'}
        </button>
      </div>
    </form>
  )
}

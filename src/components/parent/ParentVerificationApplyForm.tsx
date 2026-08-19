import { type FormEvent, useId, useState } from 'react'
import { Icon } from '@iconify/react'
import { LegalPolicyModal } from '@/components/legal/LegalPolicyModal'
import { submitParentVerificationApplication } from '@/services/parentVerification'
import { isUploadConfigured, uploadParentVerificationFile } from '@/services/storage'
import type { ParentVerificationApplication } from '@/types/parentVerification'
import type { AppUser } from '@/types'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import {
  CONTACT_DIGITS_MAX,
  contactNumberValidationMessage,
  normalizeContactNumberForSave,
  sanitizeContactNumberInput,
} from '@/utils/contactNumber'
import { legalNameValidationMessage } from '@/utils/legalName'
import '@/styles/parent-verification.css'

const ID_TYPES = ['UMID', 'Passport', "Driver's License", 'National ID', 'Other']

interface ParentVerificationApplyFormProps {
  profile: AppUser
  latestApp: ParentVerificationApplication | null
  onSubmitted: () => void
}

export function ParentVerificationApplyForm({
  profile,
  latestApp,
  onSubmitted,
}: ParentVerificationApplyFormProps) {
  const [legalName, setLegalName] = useState(profile.displayName)
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [idType, setIdType] = useState(ID_TYPES[0]!)
  const [idFront, setIdFront] = useState<File | null>(null)
  const [idBack, setIdBack] = useState<File | null>(null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [termsModalOpen, setTermsModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{
    legalName?: string
    phone?: string
    address?: string
  }>({})

  function validateFields(): boolean {
    const next = {
      legalName: legalNameValidationMessage(legalName) ?? undefined,
      phone: contactNumberValidationMessage(phone, { required: true }) ?? undefined,
      address: address.trim() ? undefined : 'Address in Rosario is required.',
    }
    setFieldErrors(next)
    return !next.legalName && !next.phone && !next.address
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (!validateFields()) {
      setError('Please fix the highlighted fields before submitting.')
      return
    }
    if (!idFront || !idBack) {
      setError('Please upload the front and back of your government ID.')
      return
    }
    if (!termsAccepted) {
      setError('Please read and accept the Parent Verification Terms.')
      return
    }

    setSubmitting(true)
    try {
      const [front, back] = await Promise.all([
        uploadParentVerificationFile(profile.uid, idFront),
        uploadParentVerificationFile(profile.uid, idBack),
      ])

      await submitParentVerificationApplication({
        parentId: profile.uid,
        parentName: profile.displayName,
        email: profile.email,
        legalName: legalName.trim(),
        phone: normalizeContactNumberForSave(phone),
        address: address.trim(),
        idType,
        documents: {
          idFrontUrl: front.url,
          idBackUrl: back.url,
        },
      })
      onSubmitted()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="parent-ver-form" noValidate>
      <div className="parent-ver-steps" aria-hidden>
        <span className="parent-ver-step is-active">
          <span className="parent-ver-step-num">1</span>
          Details
        </span>
        <span className="parent-ver-step-line" />
        <span className="parent-ver-step is-active">
          <span className="parent-ver-step-num">2</span>
          ID upload
        </span>
        <span className="parent-ver-step-line" />
        <span className="parent-ver-step is-active">
          <span className="parent-ver-step-num">3</span>
          Submit
        </span>
      </div>

      <section className="tutor-verification-form-section parent-ver-section">
        <div className="parent-ver-section-head">
          <span className="parent-ver-section-icon" style={{ background: 'rgba(6,182,212,.12)', color: '#0891b2' }}>
            <Icon icon="ph:user-circle" width={18} />
          </span>
          <div>
            <h3>Your details</h3>
            <p>Use the name and address that match your government ID.</p>
          </div>
        </div>

        <div className="tutor-verification-form-grid two-col">
          <div className="tutor-verification-field">
            <label htmlFor="parent-ver-legal-name">Legal name *</label>
            <input
              id="parent-ver-legal-name"
              required
              autoComplete="name"
              value={legalName}
              className={fieldErrors.legalName ? 'is-invalid' : undefined}
              onChange={(e) => {
                setLegalName(e.target.value)
                if (fieldErrors.legalName) {
                  setFieldErrors((current) => ({
                    ...current,
                    legalName: legalNameValidationMessage(e.target.value) ?? undefined,
                  }))
                }
              }}
              placeholder="e.g. Juan Dela Cruz"
            />
            {fieldErrors.legalName ? (
              <p className="parent-ver-field-error">{fieldErrors.legalName}</p>
            ) : null}
          </div>
          <div className="tutor-verification-field">
            <label htmlFor="parent-ver-phone">Phone *</label>
            <input
              id="parent-ver-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              required
              value={phone}
              className={fieldErrors.phone ? 'is-invalid' : undefined}
              onChange={(e) => {
                const next = sanitizeContactNumberInput(e.target.value).slice(0, CONTACT_DIGITS_MAX)
                setPhone(next)
                if (fieldErrors.phone) {
                  setFieldErrors((current) => ({
                    ...current,
                    phone: contactNumberValidationMessage(next, { required: true }) ?? undefined,
                  }))
                }
              }}
              placeholder="09XXXXXXXXX"
            />
            {fieldErrors.phone ? <p className="parent-ver-field-error">{fieldErrors.phone}</p> : null}
          </div>
          <div className="tutor-verification-field span-2">
            <label htmlFor="parent-ver-address">Address in Rosario *</label>
            <input
              id="parent-ver-address"
              required
              value={address}
              className={fieldErrors.address ? 'is-invalid' : undefined}
              onChange={(e) => {
                setAddress(e.target.value)
                if (fieldErrors.address) {
                  setFieldErrors((current) => ({
                    ...current,
                    address: e.target.value.trim() ? undefined : 'Address in Rosario is required.',
                  }))
                }
              }}
              placeholder="Barangay, street, house/unit number"
            />
            {fieldErrors.address ? (
              <p className="parent-ver-field-error">{fieldErrors.address}</p>
            ) : (
              <p className="parent-ver-field-hint">Must be within Rosario, Batangas.</p>
            )}
          </div>
          <div className="tutor-verification-field">
            <label htmlFor="parent-ver-id-type">ID type *</label>
            <select id="parent-ver-id-type" value={idType} onChange={(e) => setIdType(e.target.value)}>
              {ID_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="tutor-verification-form-section parent-ver-section">
        <div className="parent-ver-section-head">
          <span className="parent-ver-section-icon" style={{ background: 'rgba(37,99,235,.1)', color: '#2563eb' }}>
            <Icon icon="ph:identification-card" width={18} />
          </span>
          <div>
            <h3>Government ID</h3>
            <p>PDF, JPG, or PNG — max 10 MB each. Clear photos of both sides.</p>
          </div>
        </div>

        <div className="parent-ver-upload-grid">
          <ParentIdUploadCard
            label="ID front"
            file={idFront}
            onChange={setIdFront}
            required
          />
          <ParentIdUploadCard
            label="ID back"
            file={idBack}
            onChange={setIdBack}
            required
          />
        </div>
      </section>

      <section className="tutor-verification-form-section parent-ver-section parent-ver-section--submit">
        <label className="parent-ver-terms">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            required
          />
          <span>
            I have read and agree to the{' '}
            <button
              type="button"
              className="parent-link"
              style={{
                fontWeight: 600,
                textDecoration: 'underline',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                font: 'inherit',
              }}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setTermsModalOpen(true)
              }}
            >
              Parent Verification Terms &amp; Conditions
            </button>
            , and I confirm that I am the parent or legal guardian of the student(s) I link and that the ID
            submitted is authentic.
          </span>
        </label>

        {latestApp?.status === 'rejected' && latestApp.rejectionReason ? (
          <p className="parent-ver-decline">Previous decline reason: {latestApp.rejectionReason}</p>
        ) : null}

        {error ? <p className="parent-ver-error">{error}</p> : null}

        {!isUploadConfigured ? (
          <p className="parent-ver-warn">File uploads are not configured. Contact support before submitting.</p>
        ) : null}

        <button type="submit" disabled={submitting || !isUploadConfigured} className="btn-primary parent-ver-submit">
          <Icon icon={submitting ? 'ph:spinner' : 'ph:shield-check'} width={15} className={submitting ? 'spin' : ''} />
          {submitting ? 'Submitting…' : 'Submit for verification'}
        </button>
      </section>

      <LegalPolicyModal
        kind={termsModalOpen ? 'parent-verification' : null}
        onClose={() => setTermsModalOpen(false)}
      />
    </form>
  )
}

function ParentIdUploadCard({
  label,
  file,
  onChange,
  required,
}: {
  label: string
  file: File | null
  onChange: (file: File | null) => void
  required?: boolean
}) {
  const inputId = useId()

  return (
    <label
      htmlFor={inputId}
      className={`parent-ver-upload${file ? ' has-file' : ''}`}
    >
      <input
        id={inputId}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        required={required}
        className="parent-ver-upload-input"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
      <span className="parent-ver-upload-icon">
        <Icon icon={file ? 'ph:file-check-fill' : 'ph:upload-simple'} width={22} />
      </span>
      <span className="parent-ver-upload-label">
        {label}
        {required ? ' *' : ''}
      </span>
      <span className="parent-ver-upload-meta">
        {file ? file.name : 'Choose PDF, JPG, or PNG'}
      </span>
      {file ? (
        <button
          type="button"
          className="parent-ver-upload-clear"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onChange(null)
          }}
        >
          Remove
        </button>
      ) : null}
    </label>
  )
}

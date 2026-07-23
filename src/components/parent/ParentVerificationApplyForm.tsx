import { type FormEvent, useState } from 'react'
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
  const [idType, setIdType] = useState(ID_TYPES[0])
  const [idFront, setIdFront] = useState<File | null>(null)
  const [idBack, setIdBack] = useState<File | null>(null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [termsModalOpen, setTermsModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const nameError = legalNameValidationMessage(legalName)
    if (nameError) {
      setError(nameError)
      return
    }
    const phoneError = contactNumberValidationMessage(phone, { required: true })
    if (phoneError) {
      setError(phoneError)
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
    setError('')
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
    <form onSubmit={handleSubmit} className="tutor-verification-form">
      <div className="tutor-verification-form-section">
        <h3>Your details</h3>
        <div className="tutor-verification-form-grid two-col">
          <div className="tutor-verification-field">
            <label htmlFor="parent-ver-legal-name">Legal name *</label>
            <input
              id="parent-ver-legal-name"
              required
              autoComplete="name"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="e.g. Juan Dela Cruz"
            />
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
              onChange={(e) =>
                setPhone(sanitizeContactNumberInput(e.target.value).slice(0, CONTACT_DIGITS_MAX))
              }
              placeholder="09XXXXXXXXX"
            />
          </div>
          <div className="tutor-verification-field span-2">
            <label htmlFor="parent-ver-address">Address in Rosario *</label>
            <input
              id="parent-ver-address"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div className="tutor-verification-field">
            <label htmlFor="parent-ver-id-type">ID type *</label>
            <select id="parent-ver-id-type" value={idType} onChange={(e) => setIdType(e.target.value)}>
              {ID_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="tutor-verification-form-section">
        <h3>Government ID</h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
          PDF, JPG, or PNG — max 10 MB each. We use this to confirm you are the parent or legal guardian.
        </p>
        <div className="tutor-verification-form-grid two-col">
          <div className="tutor-verification-field">
            <label>Government ID (front) *</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              required
              onChange={(e) => setIdFront(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="tutor-verification-field">
            <label>Government ID (back) *</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              required
              onChange={(e) => setIdBack(e.target.files?.[0] ?? null)}
            />
          </div>
        </div>
      </div>

      <div className="tutor-verification-form-section">
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            required
            style={{ marginTop: 3 }}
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
      </div>

      {latestApp?.status === 'rejected' && latestApp.rejectionReason && (
        <p style={{ fontSize: 13, color: '#f43f5e', marginBottom: 14 }}>
          Previous decline reason: {latestApp.rejectionReason}
        </p>
      )}

      {error && <p style={{ fontSize: 13, color: '#f43f5e', marginBottom: 14 }}>{error}</p>}

      {!isUploadConfigured && (
        <p style={{ fontSize: 13, color: '#f59e0b', marginBottom: 14 }}>
          File uploads are not configured. Contact support before submitting.
        </p>
      )}

      <button type="submit" disabled={submitting || !isUploadConfigured} className="btn-primary">
        <Icon icon="ph:paper-plane-tilt" style={{ fontSize: 14 }} />
        {submitting ? 'Submitting…' : 'Submit for verification'}
      </button>
      <LegalPolicyModal
        kind={termsModalOpen ? 'parent-verification' : null}
        onClose={() => setTermsModalOpen(false)}
      />
    </form>
  )
}

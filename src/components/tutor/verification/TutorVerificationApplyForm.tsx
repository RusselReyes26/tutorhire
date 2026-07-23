import { type FormEvent, useState } from 'react'
import { Icon } from '@iconify/react'
import { LegalPolicyModal } from '@/components/legal/LegalPolicyModal'
import {
  VERIFICATION_FEE,
  VERIFICATION_PAYMENT_INSTRUCTIONS,
} from '@/constants/verification'
import { useAuth } from '@/context/AuthContext'
import { useTutorShell } from '@/context/TutorShellContext'
import { uploadVerificationFile, isUploadConfigured } from '@/services/storage'
import { getLatestApplication, submitVerificationApplication } from '@/services/verification'
import { getTutorProfile as fetchTutor } from '@/services/tutors'
import type { TutorProfile } from '@/types/tutor'
import type { VerificationApplication } from '@/types/verification'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import {
  CONTACT_DIGITS_MAX,
  contactNumberValidationMessage,
  normalizeContactNumberForSave,
  sanitizeContactNumberInput,
} from '@/utils/contactNumber'
import { legalNameValidationMessage } from '@/utils/legalName'

const ID_TYPES = ['UMID', 'Passport', "Driver's License", 'National ID', 'Other']

interface TutorVerificationApplyFormProps {
  tutor: TutorProfile
  latestApp: VerificationApplication | null
  onSubmitted: (tutor: TutorProfile, application: VerificationApplication | null) => void
}

export function TutorVerificationApplyForm({ tutor, latestApp, onSubmitted }: TutorVerificationApplyFormProps) {
  const { profile } = useAuth()
  const { showToast } = useTutorShell()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const [legalName, setLegalName] = useState(profile?.displayName ?? '')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [education, setEducation] = useState(
    [tutor.degreeProgram, tutor.school].filter(Boolean).join(' — ') || '',
  )
  const [experienceYears, setExperienceYears] = useState(tutor.yearsOfExperience || 1)
  const [teachingStatement, setTeachingStatement] = useState(tutor.bio || '')
  const [idType, setIdType] = useState(ID_TYPES[0])
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [termsModalOpen, setTermsModalOpen] = useState(false)

  const [idFront, setIdFront] = useState<File | null>(null)
  const [idBack, setIdBack] = useState<File | null>(null)
  const [diploma, setDiploma] = useState<File | null>(null)
  const [certificates, setCertificates] = useState<File[]>([])
  const [resume, setResume] = useState<File | null>(null)
  const [paymentScreenshot, setPaymentScreenshot] = useState<File | null>(null)

  async function uploadIfPresent(file: File | null, tutorId: string): Promise<string | null> {
    if (!file) return null
    const { url } = await uploadVerificationFile(tutorId, file)
    return url
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!profile) return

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
    if (!termsAccepted) {
      setError('You must accept the Terms & Conditions.')
      return
    }
    if (!idFront || !idBack || !diploma || !paymentScreenshot) {
      setError('ID (front & back), diploma, and payment screenshot are required.')
      return
    }
    if (!isUploadConfigured) {
      setError('File upload is not configured. Add Cloudinary keys to .env and restart.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const certificateUrls: string[] = []
      for (const file of certificates) {
        const { url } = await uploadVerificationFile(profile.uid, file)
        certificateUrls.push(url)
      }

      const documents = {
        idFrontUrl: (await uploadIfPresent(idFront, profile.uid)) ?? '',
        idBackUrl: (await uploadIfPresent(idBack, profile.uid)) ?? '',
        diplomaUrl: (await uploadIfPresent(diploma, profile.uid)) ?? '',
        certificateUrls,
        resumeUrl: await uploadIfPresent(resume, profile.uid),
      }

      const paymentScreenshotUrl = (await uploadIfPresent(paymentScreenshot, profile.uid)) ?? ''

      await submitVerificationApplication({
        tutorId: profile.uid,
        tutorName: profile.displayName,
        email: profile.email,
        legalName: legalName.trim(),
        phone: normalizeContactNumberForSave(phone),
        address: address.trim(),
        education: education.trim(),
        experienceYears,
        teachingStatement: teachingStatement.trim(),
        idType,
        documents,
        paymentScreenshotUrl,
        termsAcceptedAt: new Date().toISOString(),
      })

      const [updatedTutor, updatedApp] = await Promise.all([
        fetchTutor(profile.uid),
        getLatestApplication(profile.uid),
      ])
      if (updatedTutor) onSubmitted(updatedTutor, updatedApp)
      showToast('Application submitted for admin review.', 'ph:seal-check')
      setTermsAccepted(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : getFirebaseErrorMessage(err)
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="tutor-verification-form-section">
        <h3>Personal & professional info</h3>
        <div className="tutor-verification-form-grid two-col">
          <div className="tutor-verification-field">
            <label htmlFor="ver-legal-name">Legal full name</label>
            <input
              id="ver-legal-name"
              required
              autoComplete="name"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="e.g. Maria Santos Cruz"
            />
          </div>
          <div className="tutor-verification-field">
            <label htmlFor="ver-phone">Phone number</label>
            <input
              id="ver-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              required
              value={phone}
              onChange={(e) => setPhone(sanitizeContactNumberInput(e.target.value).slice(0, CONTACT_DIGITS_MAX))}
              placeholder="09XXXXXXXXX"
            />
          </div>
          <div className="tutor-verification-field span-2">
            <label htmlFor="ver-address">Address / city</label>
            <input id="ver-address" required value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div className="tutor-verification-field">
            <label htmlFor="ver-education">Highest education</label>
            <input id="ver-education" required value={education} onChange={(e) => setEducation(e.target.value)} placeholder="e.g. BS Mathematics" />
          </div>
          <div className="tutor-verification-field">
            <label htmlFor="ver-experience">Years of experience</label>
            <input id="ver-experience" type="number" min={0} required value={experienceYears} onChange={(e) => setExperienceYears(Number(e.target.value))} />
          </div>
          <div className="tutor-verification-field">
            <label htmlFor="ver-id-type">Government ID type</label>
            <select id="ver-id-type" value={idType} onChange={(e) => setIdType(e.target.value)}>
              {ID_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="tutor-verification-field span-2">
            <label htmlFor="ver-statement">Teaching statement</label>
            <textarea id="ver-statement" required rows={4} value={teachingStatement} onChange={(e) => setTeachingStatement(e.target.value)} placeholder="Describe your teaching experience and qualifications..." />
          </div>
        </div>
      </div>

      <div className="tutor-verification-form-section">
        <h3>Documents</h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>PDF, JPG, or PNG — max 10 MB each</p>
        <div className="tutor-verification-form-grid two-col">
          <div className="tutor-verification-field">
            <label>Government ID (front) *</label>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" required onChange={(e) => setIdFront(e.target.files?.[0] ?? null)} />
          </div>
          <div className="tutor-verification-field">
            <label>Government ID (back) *</label>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" required onChange={(e) => setIdBack(e.target.files?.[0] ?? null)} />
          </div>
          <div className="tutor-verification-field">
            <label>Diploma or transcript *</label>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" required onChange={(e) => setDiploma(e.target.files?.[0] ?? null)} />
          </div>
          <div className="tutor-verification-field">
            <label>Certificates (optional)</label>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" multiple onChange={(e) => setCertificates(Array.from(e.target.files ?? []))} />
          </div>
          <div className="tutor-verification-field span-2">
            <label>Resume / CV (optional)</label>
            <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setResume(e.target.files?.[0] ?? null)} />
          </div>
        </div>
      </div>

      <div className="tutor-verification-form-section">
        <h3>Verification fee — ₱{VERIFICATION_FEE}</h3>
        <p style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.6 }}>
          Pay via {VERIFICATION_PAYMENT_INSTRUCTIONS.methods.join(', ')} to{' '}
          <strong>{VERIFICATION_PAYMENT_INSTRUCTIONS.accountName}</strong>
          {VERIFICATION_PAYMENT_INSTRUCTIONS.gcashNumber !== '09XX XXX XXXX' && (
            <> (GCash: {VERIFICATION_PAYMENT_INSTRUCTIONS.gcashNumber})</>
          )}
          . {VERIFICATION_PAYMENT_INSTRUCTIONS.note}
        </p>
        <div className="tutor-verification-field" style={{ marginTop: 14 }}>
          <label>Payment screenshot *</label>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" required onChange={(e) => setPaymentScreenshot(e.target.files?.[0] ?? null)} />
        </div>
      </div>

      <div className="tutor-verification-form-section">
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} required style={{ marginTop: 3 }} />
          <span>
            I have read and agree to the{' '}
            <button
              type="button"
              className="tutor-link"
              style={{
                fontWeight: 600,
                textDecoration: 'underline',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                font: 'inherit',
                color: 'inherit',
              }}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setTermsModalOpen(true)
              }}
            >
              Tutor Verification Terms &amp; Conditions
            </button>
            , including that I am 18 years or older, and I confirm that all documents submitted are
            authentic.
          </span>
        </label>
      </div>

      {latestApp?.status === 'rejected' && latestApp.rejectionReason && (
        <p style={{ fontSize: 13, color: '#f43f5e', marginBottom: 14 }}>
          Previous decline reason: {latestApp.rejectionReason}
        </p>
      )}

      {error && <p style={{ fontSize: 13, color: '#f43f5e', marginBottom: 14 }}>{error}</p>}

      <button type="submit" disabled={submitting || !isUploadConfigured} className="btn-primary">
        <Icon icon="ph:paper-plane-tilt" style={{ fontSize: 14 }} />
        {submitting ? 'Submitting…' : 'Submit for verification'}
      </button>
      <LegalPolicyModal
        kind={termsModalOpen ? 'tutor-verification' : null}
        onClose={() => setTermsModalOpen(false)}
      />
    </form>
  )
}

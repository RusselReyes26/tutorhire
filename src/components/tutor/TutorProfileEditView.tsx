import { Icon } from '@iconify/react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TutorCredentialsManager } from '@/components/tutor/TutorCredentialsManager'
import { TutorProfileAvatar } from '@/components/tutor/TutorProfileAvatar'
import { TutorProfilePageChrome } from '@/components/tutor/TutorProfilePageChrome'
import { DAYS_OF_WEEK, SUBJECTS, TUTORING_MODES } from '@/constants/tutors'
import {
  CERTIFICATION_TAGS,
  EDUCATIONAL_ATTAINMENT_OPTIONS,
  TUTOR_GENDER_OPTIONS,
} from '@/constants/tutorProfile'
import { saveTutorProfile } from '@/services/tutors'
import { submitTutorProfilePhotoForReview } from '@/services/tutorProfilePhotos'
import { isUploadConfigured } from '@/services/storage'
import type {
  AvailabilitySlot,
  DayOfWeek,
  EducationalAttainment,
  TutorGender,
  TutoringMode,
  TutorProfile,
} from '@/types/tutor'
import type { TutorCredential } from '@/types/tutorCredential'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { profilePhotoStatusLabel } from '@/utils/tutorProfilePhoto'
import { getSubjectIcon, getSubjectTagColor } from '@/utils/tutorProfileDisplay'
import { isTutorVerified } from '@/utils/verification'

const emptySlot: AvailabilitySlot = {
  day: 'monday',
  startTime: '09:00',
  endTime: '12:00',
}

const PREDEFINED_CERTS = CERTIFICATION_TAGS.filter((c) => c !== 'Other')

interface TutorProfileEditViewProps {
  tutor: TutorProfile
  userId: string
  userDisplayName: string
  userEmail: string
  onSaved: (tutor: TutorProfile) => void
}

export function TutorProfileEditView({
  tutor: initialTutor,
  userId,
  userDisplayName,
  userEmail,
  onSaved,
}: TutorProfileEditViewProps) {
  const photoInputRef = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [tutor, setTutor] = useState(initialTutor)
  const [credentials, setCredentials] = useState<TutorCredential[]>(initialTutor.credentials ?? [])
  const verified = isTutorVerified(tutor)

  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(initialTutor.profilePhotoUrl)
  const [gender, setGender] = useState<TutorGender>(initialTutor.gender)
  const [professionalTitle, setProfessionalTitle] = useState(initialTutor.professionalTitle)
  const [educationalAttainment, setEducationalAttainment] = useState<EducationalAttainment | ''>(
    initialTutor.educationalAttainment,
  )
  const [school, setSchool] = useState(initialTutor.school)
  const [degreeProgram, setDegreeProgram] = useState(initialTutor.degreeProgram)
  const [yearsOfExperience, setYearsOfExperience] = useState(initialTutor.yearsOfExperience)
  const [certificationTags, setCertificationTags] = useState<string[]>(() => {
    const predefined = initialTutor.certificationTags.filter((t) =>
      PREDEFINED_CERTS.includes(t as (typeof PREDEFINED_CERTS)[number]),
    )
    return predefined
  })
  const [otherCertification, setOtherCertification] = useState(() => {
    const custom = initialTutor.certificationTags.filter(
      (t) => !PREDEFINED_CERTS.includes(t as (typeof PREDEFINED_CERTS)[number]),
    )
    return custom[0] ?? ''
  })
  const [subjects, setSubjects] = useState<string[]>(initialTutor.subjects)
  const [hourlyRate, setHourlyRate] = useState(initialTutor.hourlyRate || 500)
  const [paymentGcash, setPaymentGcash] = useState(initialTutor.paymentGcash ?? '')
  const [paymentMaya, setPaymentMaya] = useState(initialTutor.paymentMaya ?? '')
  const [mode, setMode] = useState<TutoringMode>(initialTutor.mode)
  const [bio, setBio] = useState(initialTutor.bio)
  const [location, setLocation] = useState(initialTutor.location)
  const [availability, setAvailability] = useState<AvailabilitySlot[]>(initialTutor.availability)
  const [slotDraft, setSlotDraft] = useState<AvailabilitySlot>(emptySlot)

  useEffect(() => {
    setTutor(initialTutor)
    setCredentials(initialTutor.credentials ?? [])
    setProfilePhotoUrl(initialTutor.profilePhotoUrl)
    setGender(initialTutor.gender)
    setProfessionalTitle(initialTutor.professionalTitle)
    setEducationalAttainment(initialTutor.educationalAttainment)
    setSchool(initialTutor.school)
    setDegreeProgram(initialTutor.degreeProgram)
    setYearsOfExperience(initialTutor.yearsOfExperience)
    const predefined = initialTutor.certificationTags.filter((t) =>
      PREDEFINED_CERTS.includes(t as (typeof PREDEFINED_CERTS)[number]),
    )
    const custom = initialTutor.certificationTags.filter(
      (t) => !PREDEFINED_CERTS.includes(t as (typeof PREDEFINED_CERTS)[number]),
    )
    setCertificationTags(predefined)
    setOtherCertification(custom[0] ?? '')
    setSubjects(initialTutor.subjects)
    setHourlyRate(initialTutor.hourlyRate || 500)
    setPaymentGcash(initialTutor.paymentGcash ?? '')
    setPaymentMaya(initialTutor.paymentMaya ?? '')
    setMode(initialTutor.mode)
    setBio(initialTutor.bio)
    setLocation(initialTutor.location)
    setAvailability(initialTutor.availability)
  }, [initialTutor])

  function toggleSubject(subject: string) {
    setSubjects((current) =>
      current.includes(subject)
        ? current.filter((s) => s !== subject)
        : [...current, subject],
    )
  }

  function toggleCertification(tag: string) {
    setCertificationTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag],
    )
  }

  function addSlot() {
    if (slotDraft.startTime >= slotDraft.endTime) {
      setError('End time must be after start time.')
      return
    }
    setAvailability((current) => [...current, slotDraft])
    setSlotDraft(emptySlot)
    setError('')
  }

  function removeSlot(index: number) {
    setAvailability((current) => current.filter((_, i) => i !== index))
  }

  async function handlePhotoChange(file: File | null) {
    if (!file) return
    if (!gender) {
      setError('Select your gender before uploading a photo.')
      return
    }
    if (tutor.profilePhotoPending?.status === 'pending') {
      setError('Your photo is already waiting for admin review.')
      return
    }

    setUploadingPhoto(true)
    setError('')
    try {
      const submission = await submitTutorProfilePhotoForReview(userId, file)
      setTutor((current) => ({ ...current, profilePhotoPending: submission }))
      setMessage(
        'Photo submitted for admin review. Your public profile still shows your current photo until approved.',
      )
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setUploadingPhoto(false)
    }
  }

  function buildCertificationTags(): string[] {
    const tags = [...certificationTags]
    const custom = otherCertification.trim()
    if (custom) tags.push(custom)
    return tags
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (subjects.length === 0) {
      setError('Select at least one subject.')
      return
    }
    if (!bio.trim()) {
      setError('Write a short bio about your teaching experience.')
      return
    }
    if (hourlyRate < 100) {
      setError('Hourly rate must be at least ₱100.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const saved = await saveTutorProfile(userId, {
        displayName: userDisplayName,
        email: userEmail,
        gender,
        professionalTitle: professionalTitle.trim(),
        educationalAttainment,
        school: school.trim(),
        degreeProgram: degreeProgram.trim(),
        yearsOfExperience: Math.max(0, yearsOfExperience),
        certificationTags: buildCertificationTags(),
        subjects,
        hourlyRate,
        paymentGcash: paymentGcash.trim(),
        paymentMaya: paymentMaya.trim(),
        mode,
        bio: bio.trim(),
        location: location.trim(),
        availability,
      })
      setTutor(saved)
      onSaved(saved)
      setMessage('Profile saved successfully.')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  function handleCredentialsChange(next: TutorCredential[]) {
    setCredentials(next)
    setTutor((current) => ({ ...current, credentials: next }))
    onSaved({ ...tutor, credentials: next })
  }

  const photoPending = tutor.profilePhotoPending
  const photoStatus = profilePhotoStatusLabel(tutor)
  const photoAwaitingReview = photoPending?.status === 'pending'

  return (
    <div className="tutor-profile-page">
      <TutorProfilePageChrome
        title="Edit Profile"
        subtitle="Update your public profile details, photo, and session settings."
        breadcrumbs={[
          { label: 'Dashboard', to: '/tutor' },
          { label: 'My Profile', to: '/tutor/profile' },
          { label: 'Edit', active: true },
        ]}
        actions={
          <>
            <Link to="/tutor/profile?mode=preview" className="btn-secondary">
              <Icon icon="ph:eye" width={14} />
              Preview
            </Link>
            <Link to="/tutor/profile" className="btn-ghost">
              <Icon icon="ph:x" width={14} />
              Cancel
            </Link>
          </>
        }
      />

      <form onSubmit={handleSubmit} className="tutor-prof-edit-form">
        <div className="tutor-prof-section-card tutor-prof-fade-in tutor-prof-fd2">
          <div className="tutor-prof-section-header">
            <span className="tutor-prof-section-title">
              <Icon icon="ph:user-circle" style={{ color: '#06b6d4', fontSize: 16 }} />
              Basic Information
            </span>
          </div>
          <div className="tutor-prof-section-body">
            <div className="tutor-prof-photo-row">
              <div className="tutor-prof-edit-avatar">
                <TutorProfileAvatar
                  tutor={{ profilePhotoUrl, gender }}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="tutor-prof-field-hint-title">Profile photo</p>
                <p className="tutor-prof-field-hint">
                  Photos are reviewed by an admin before they appear on your public profile. JPG or
                  PNG, max 10 MB.
                </p>
                <div className="tutor-prof-form-grid" style={{ marginTop: 14, maxWidth: 280 }}>
                  <div>
                    <label htmlFor="gender" className="tutor-field-label">
                      Gender (for default avatar)
                    </label>
                    <select
                      id="gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as TutorGender)}
                      className="tutor-field-select"
                    >
                      <option value="">Select...</option>
                      {TUTOR_GENDER_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {photoStatus && <p className="tutor-prof-field-hint" style={{ marginTop: 8 }}>{photoStatus}</p>}
                {photoPending?.status === 'rejected' && photoPending.rejectionReason && (
                  <p className="tutor-prof-field-error">{photoPending.rejectionReason}</p>
                )}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => handlePhotoChange(e.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  disabled={uploadingPhoto || !isUploadConfigured || !gender || photoAwaitingReview}
                  onClick={() => photoInputRef.current?.click()}
                  className="btn-primary"
                  style={{ marginTop: 12, fontSize: 12, padding: '8px 14px' }}
                >
                  <Icon icon="ph:camera" width={14} />
                  {uploadingPhoto
                    ? 'Uploading...'
                    : photoAwaitingReview
                      ? 'Waiting for review'
                      : profilePhotoUrl
                        ? 'Upload new photo'
                        : 'Upload photo'}
                </button>
              </div>
            </div>

            <div className="tutor-prof-form-grid tutor-prof-form-grid-2" style={{ marginTop: 20 }}>
              <div>
                <label className="tutor-field-label">Full name</label>
                <input value={userDisplayName} disabled className="tutor-field-input" />
              </div>
              <div>
                <label htmlFor="title" className="tutor-field-label">
                  Professional title
                </label>
                <input
                  id="title"
                  value={professionalTitle}
                  onChange={(e) => setProfessionalTitle(e.target.value)}
                  placeholder="e.g. Mathematics Tutor"
                  className="tutor-field-input"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="tutor-prof-section-card tutor-prof-fade-in tutor-prof-fd3">
          <div className="tutor-prof-section-header">
            <span className="tutor-prof-section-title">
              <Icon icon="ph:scroll-bar-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
              Qualifications
            </span>
          </div>
          <div className="tutor-prof-section-body">
            <div className="tutor-prof-form-grid tutor-prof-form-grid-2">
              <div>
                <label htmlFor="attainment" className="tutor-field-label">
                  Highest educational attainment
                </label>
                <select
                  id="attainment"
                  value={educationalAttainment}
                  onChange={(e) =>
                    setEducationalAttainment(e.target.value as EducationalAttainment | '')
                  }
                  className="tutor-field-select"
                >
                  <option value="">Select...</option>
                  {EDUCATIONAL_ATTAINMENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="experience" className="tutor-field-label">
                  Years of experience
                </label>
                <input
                  id="experience"
                  type="number"
                  min={0}
                  max={60}
                  value={yearsOfExperience || ''}
                  onChange={(e) => setYearsOfExperience(Number(e.target.value))}
                  className="tutor-field-input"
                />
              </div>
              <div>
                <label htmlFor="school" className="tutor-field-label">
                  School / university
                </label>
                <input
                  id="school"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="e.g. Batangas State University"
                  className="tutor-field-input"
                />
              </div>
              <div>
                <label htmlFor="degree" className="tutor-field-label">
                  Degree program
                </label>
                <input
                  id="degree"
                  value={degreeProgram}
                  onChange={(e) => setDegreeProgram(e.target.value)}
                  placeholder="e.g. BSEd Mathematics"
                  className="tutor-field-input"
                />
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <p className="tutor-field-label">Certifications</p>
              <div className="tutor-prof-checkbox-grid">
                {PREDEFINED_CERTS.map((tag) => (
                  <label
                    key={tag}
                    className={`tutor-prof-checkbox-card${certificationTags.includes(tag) ? ' selected' : ''}`}
                  >
                    <input
                      type="checkbox"
                      className="tutor-field-checkbox"
                      checked={certificationTags.includes(tag)}
                      onChange={() => toggleCertification(tag)}
                    />
                    <span>{tag}</span>
                  </label>
                ))}
              </div>
              <div style={{ marginTop: 12 }}>
                <label htmlFor="other-cert" className="tutor-field-label">
                  Other certification
                </label>
                <input
                  id="other-cert"
                  value={otherCertification}
                  onChange={(e) => setOtherCertification(e.target.value)}
                  placeholder="e.g. Board exam passer — LET"
                  className="tutor-field-input"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="tutor-prof-two-col tutor-prof-fade-in tutor-prof-fd4">
          <div className="tutor-prof-section-card">
            <div className="tutor-prof-section-header">
              <span className="tutor-prof-section-title">
                <Icon icon="ph:article-medium" style={{ color: '#06b6d4', fontSize: 16 }} />
                About You
              </span>
            </div>
            <div className="tutor-prof-section-body">
              <label htmlFor="bio" className="tutor-field-label">
                Bio / about me
              </label>
              <textarea
                id="bio"
                rows={5}
                required
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your experience, teaching style, and what students can expect..."
                className="tutor-field-textarea"
              />

              {(mode === 'home' || mode === 'both') && (
                <div style={{ marginTop: 14 }}>
                  <label htmlFor="location" className="tutor-field-label">
                    Location / area served
                  </label>
                  <input
                    id="location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Brgy. Poblacion, Rosario"
                    className="tutor-field-input"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="tutor-prof-section-card">
            <div className="tutor-prof-section-header">
              <span className="tutor-prof-section-title">
                <Icon icon="ph:clock-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
                Session Settings
              </span>
            </div>
            <div className="tutor-prof-section-body">
              <div className="tutor-prof-form-grid tutor-prof-form-grid-2">
                <div>
                  <label htmlFor="rate" className="tutor-field-label">
                    Hourly rate (₱)
                  </label>
                  <input
                    id="rate"
                    type="number"
                    min={100}
                    max={2000}
                    required
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(Number(e.target.value))}
                    className="tutor-field-input"
                  />
                </div>
                <div>
                  <label htmlFor="mode" className="tutor-field-label">
                    Tutoring mode
                  </label>
                  <select
                    id="mode"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as TutoringMode)}
                    className="tutor-field-select"
                  >
                    {TUTORING_MODES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="tutor-prof-form-grid tutor-prof-form-grid-2" style={{ marginTop: 16 }}>
                <div>
                  <label htmlFor="payment-gcash" className="tutor-field-label">
                    GCash number (for session payments)
                  </label>
                  <input
                    id="payment-gcash"
                    type="text"
                    value={paymentGcash}
                    onChange={(e) => setPaymentGcash(e.target.value)}
                    placeholder="09XX XXX XXXX"
                    className="tutor-field-input"
                  />
                </div>
                <div>
                  <label htmlFor="payment-maya" className="tutor-field-label">
                    Maya number (optional)
                  </label>
                  <input
                    id="payment-maya"
                    type="text"
                    value={paymentMaya}
                    onChange={(e) => setPaymentMaya(e.target.value)}
                    placeholder="09XX XXX XXXX"
                    className="tutor-field-input"
                  />
                </div>
              </div>

              <div className="tutor-prof-info-banner" style={{ marginTop: 16, marginBottom: 0 }}>
                <Icon
                  icon="ph:info"
                  style={{ color: 'var(--tutor-prof-info-text)', fontSize: 16, flexShrink: 0 }}
                />
                <p>Your rate and mode are visible to students when they browse and book sessions.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="tutor-prof-section-card tutor-prof-fade-in tutor-prof-fd5">
          <div className="tutor-prof-section-header">
            <span className="tutor-prof-section-title">
              <Icon icon="ph:books" style={{ color: '#06b6d4', fontSize: 16 }} />
              Subjects
            </span>
          </div>
          <div className="tutor-prof-section-body">
            <div className="tutor-prof-checkbox-grid tutor-prof-checkbox-grid-3">
              {SUBJECTS.map((subject) => (
                <label
                  key={subject}
                  className={`tutor-prof-checkbox-card${subjects.includes(subject) ? ' selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    className="tutor-field-checkbox"
                    checked={subjects.includes(subject)}
                    onChange={() => toggleSubject(subject)}
                  />
                  <Icon
                    icon={getSubjectIcon(subject)}
                    style={{ fontSize: 14, color: getSubjectTagColor(subject), flexShrink: 0 }}
                  />
                  <span>{subject}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="tutor-prof-section-card tutor-prof-fade-in tutor-prof-fd5">
          <div className="tutor-prof-section-header">
            <span className="tutor-prof-section-title">
              <Icon icon="ph:calendar-dots" style={{ color: '#06b6d4', fontSize: 16 }} />
              Weekly Availability
            </span>
          </div>
          <div className="tutor-prof-section-body">
            <p className="tutor-prof-field-hint" style={{ marginBottom: 14 }}>
              Add time slots when you are available to tutor.
            </p>
            <div className="tutor-prof-availability-add">
              <select
                value={slotDraft.day}
                onChange={(e) =>
                  setSlotDraft({ ...slotDraft, day: e.target.value as DayOfWeek })
                }
                className="tutor-field-select"
              >
                {DAYS_OF_WEEK.map((day) => (
                  <option key={day.value} value={day.value}>
                    {day.label}
                  </option>
                ))}
              </select>
              <input
                type="time"
                value={slotDraft.startTime}
                onChange={(e) => setSlotDraft({ ...slotDraft, startTime: e.target.value })}
                className="tutor-field-input"
              />
              <input
                type="time"
                value={slotDraft.endTime}
                onChange={(e) => setSlotDraft({ ...slotDraft, endTime: e.target.value })}
                className="tutor-field-input"
              />
              <button type="button" onClick={addSlot} className="btn-secondary">
                <Icon icon="ph:plus" width={14} />
                Add slot
              </button>
            </div>

            {availability.length > 0 ? (
              <ul className="tutor-prof-availability-list">
                {availability.map((slot, index) => (
                  <li key={`${slot.day}-${slot.startTime}-${index}`} className="tutor-prof-availability-item">
                    <span>
                      <Icon icon="ph:clock" width={14} style={{ color: 'var(--text-faint)' }} />
                      {DAYS_OF_WEEK.find((d) => d.value === slot.day)?.label}: {slot.startTime} –{' '}
                      {slot.endTime}
                    </span>
                    <button type="button" onClick={() => removeSlot(index)} className="tutor-prof-remove-btn">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tutor-prof-empty" style={{ marginTop: 12 }}>
                No availability slots added yet.
              </p>
            )}
          </div>
        </div>

        {error && <p className="tutor-alert-error">{error}</p>}
        {message && (
          <p className="tutor-alert-success">
            {message}{' '}
            {!verified && (
              <Link to="/tutor/verification" className="tutor-link">
                Go to Get Verified →
              </Link>
            )}
          </p>
        )}

        <div className="tutor-prof-form-footer">
          <Link to="/tutor/profile" className="btn-ghost">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="btn-primary">
            <Icon icon="ph:floppy-disk" width={14} />
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>

      <div id="tutor-credentials" style={{ marginTop: 18 }}>
        <TutorCredentialsManager
          tutorId={userId}
          verified={verified}
          credentials={credentials}
          onChange={handleCredentialsChange}
          appearance="workspace"
        />
      </div>
    </div>
  )
}

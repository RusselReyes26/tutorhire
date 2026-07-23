import { Icon } from '@iconify/react'
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TutorCredentialsManager } from '@/components/tutor/TutorCredentialsManager'
import { TutorProfileAvatar } from '@/components/tutor/TutorProfileAvatar'
import { TutorProfilePageChrome } from '@/components/tutor/TutorProfilePageChrome'
import { BarangayMultiSelect } from '@/components/location/BarangayMultiSelect'
import { RosarioAddressFields } from '@/components/location/RosarioAddressFields'
import { DAYS_OF_WEEK, SUBJECTS, TUTORING_MODES } from '@/constants/tutors'
import { MEETING_PLACE_OPTIONS, ROSARIO_ADDRESS_INCOMPLETE_MESSAGE, ROSARIO_ADDRESS_LINE_HINT_TUTOR_HOME, type MeetingPlace } from '@/constants/rosarioLocation'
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
import {
  dedupeAvailabilitySlots,
  hasExactAvailabilityDuplicate,
} from '@/utils/scheduling'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import {
  CONTACT_DIGITS_MAX,
  contactNumberValidationMessage,
  normalizeContactNumberForSave,
  sanitizeContactNumberInput,
} from '@/utils/contactNumber'
import { profilePhotoStatusLabel } from '@/utils/tutorProfilePhoto'
import { getSubjectIcon, getSubjectTagColor } from '@/utils/tutorProfileDisplay'
import {
  allowsDegreeProgram,
  isCollegeRequiredCertification,
  validateTutorEducation,
} from '@/utils/tutorEducationValidation'
import { isTutorVerified } from '@/utils/verification'

const emptySlot: AvailabilitySlot = {
  day: 'monday',
  startTime: '09:00',
  endTime: '12:00',
}

const PREDEFINED_CERTS = CERTIFICATION_TAGS.filter((c) => c !== 'Other')
const MAX_SUBJECTS = 6
const MAX_CUSTOM_SUBJECTS = 3

function normalizeSubjectName(value: string): string {
  return value.trim().toLowerCase()
}

function canonicalizeSubjectName(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const norm = normalizeSubjectName(trimmed)
  const match = SUBJECTS.find((s) => normalizeSubjectName(s) === norm)
  return match ?? trimmed
}

function isCuratedSubject(value: string): boolean {
  const norm = normalizeSubjectName(value)
  return SUBJECTS.some((s) => normalizeSubjectName(s) === norm)
}

function countCustomSubjects(list: string[]): number {
  return list.filter((s) => !isCuratedSubject(s)).length
}

interface TutorProfileEditViewProps {
  tutor: TutorProfile
  userId: string
  userDisplayName: string
  userEmail: string
  isNewProfile?: boolean
  onSaved: (tutor: TutorProfile) => void
}

export function TutorProfileEditView({
  tutor: initialTutor,
  userId,
  userDisplayName,
  userEmail,
  isNewProfile = false,
  onSaved,
}: TutorProfileEditViewProps) {
  const photoInputRef = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [photoMessage, setPhotoMessage] = useState('')
  const [photoError, setPhotoError] = useState('')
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
  const [customSubjectDraft, setCustomSubjectDraft] = useState('')
  const [hourlyRate, setHourlyRate] = useState(initialTutor.hourlyRate || 500)
  const [paymentGcash, setPaymentGcash] = useState(initialTutor.paymentGcash ?? '')
  const [paymentMaya, setPaymentMaya] = useState(initialTutor.paymentMaya ?? '')
  const [mode, setMode] = useState<TutoringMode>(initialTutor.mode)
  const [bio, setBio] = useState(initialTutor.bio)
  const [phone, setPhone] = useState(initialTutor.phone ?? '')
  const [barangay, setBarangay] = useState(initialTutor.barangay)
  const [addressLine, setAddressLine] = useState(initialTutor.addressLine)
  const [serviceBarangays, setServiceBarangays] = useState<string[]>(initialTutor.serviceBarangays ?? [])
  const [meetingPlaces, setMeetingPlaces] = useState<MeetingPlace[]>(initialTutor.meetingPlaces ?? [])
  const [availability, setAvailability] = useState<AvailabilitySlot[]>(initialTutor.availability)
  const [slotDraft, setSlotDraft] = useState<AvailabilitySlot>(emptySlot)

  const degreeAllowed = allowsDegreeProgram(educationalAttainment)
  const educationCheck = useMemo(
    () =>
      validateTutorEducation({
        educationalAttainment,
        degreeProgram,
        certificationTags,
        otherCertification,
      }),
    [educationalAttainment, degreeProgram, certificationTags, otherCertification],
  )

  useEffect(() => {
    setTutor(initialTutor)
    setCredentials(initialTutor.credentials ?? [])
    setProfilePhotoUrl(initialTutor.profilePhotoUrl)
    setGender(initialTutor.gender)
    setProfessionalTitle(initialTutor.professionalTitle)
    setEducationalAttainment(initialTutor.educationalAttainment)
    setSchool(initialTutor.school)
    const allowDegree = allowsDegreeProgram(initialTutor.educationalAttainment)
    setDegreeProgram(allowDegree ? initialTutor.degreeProgram : '')
    setYearsOfExperience(initialTutor.yearsOfExperience)
    const predefined = initialTutor.certificationTags.filter((t) =>
      PREDEFINED_CERTS.includes(t as (typeof PREDEFINED_CERTS)[number]),
    )
    const custom = initialTutor.certificationTags.filter(
      (t) => !PREDEFINED_CERTS.includes(t as (typeof PREDEFINED_CERTS)[number]),
    )
    setCertificationTags(
      allowDegree ? predefined : predefined.filter((t) => !isCollegeRequiredCertification(t)),
    )
    setOtherCertification(custom[0] ?? '')
    const unique = new Map<string, string>()
    for (const raw of initialTutor.subjects) {
      const canonical = canonicalizeSubjectName(raw)
      const key = normalizeSubjectName(canonical)
      if (!key) continue
      if (!unique.has(key)) unique.set(key, canonical)
    }
    setSubjects(Array.from(unique.values()).slice(0, MAX_SUBJECTS))
    setHourlyRate(initialTutor.hourlyRate || 500)
    setPaymentGcash(initialTutor.paymentGcash ?? '')
    setPaymentMaya(initialTutor.paymentMaya ?? '')
    setMode(initialTutor.mode)
    setBio(initialTutor.bio)
    setPhone(initialTutor.phone ?? '')
    setBarangay(initialTutor.barangay)
    setAddressLine(initialTutor.addressLine)
    setServiceBarangays(initialTutor.serviceBarangays ?? [])
    setMeetingPlaces(initialTutor.meetingPlaces ?? [])
    setAvailability(dedupeAvailabilitySlots(initialTutor.availability))
  }, [initialTutor])

  function toggleSubject(subject: string) {
    const canonical = canonicalizeSubjectName(subject)
    const key = normalizeSubjectName(canonical)
    if (!key) return

    setError('')
    setSubjects((current) => {
      const exists = current.some((s) => normalizeSubjectName(s) === key)
      if (exists) {
        return current.filter((s) => normalizeSubjectName(s) !== key)
      }
      if (current.length >= MAX_SUBJECTS) {
        setError(`You can select up to ${MAX_SUBJECTS} subjects.`)
        return current
      }
      return [...current, canonical]
    })
  }

  function addCustomSubject() {
    const canonical = canonicalizeSubjectName(customSubjectDraft)
    const key = normalizeSubjectName(canonical)
    if (!key) return

    if (key.length < 2) {
      setError('Custom subject is too short.')
      return
    }

    if (customSubjectDraft.trim().length > 40) {
      setError('Custom subject is too long (max 40 characters).')
      return
    }

    const already = subjects.some((s) => normalizeSubjectName(s) === key)
    if (already) {
      setCustomSubjectDraft('')
      setError('')
      return
    }

    if (subjects.length >= MAX_SUBJECTS) {
      setError(`You can select up to ${MAX_SUBJECTS} subjects.`)
      return
    }

    // Curated names typed into the custom box count as regular subjects, not custom slots
    if (!isCuratedSubject(canonical) && countCustomSubjects(subjects) >= MAX_CUSTOM_SUBJECTS) {
      setError(`You can add up to ${MAX_CUSTOM_SUBJECTS} custom subjects.`)
      return
    }

    setError('')
    setSubjects((current) => [...current, canonical])
    setCustomSubjectDraft('')
  }

  function toggleCertification(tag: string) {
    if (!allowsDegreeProgram(educationalAttainment) && isCollegeRequiredCertification(tag)) {
      setError(
        `${tag} requires college-level attainment. Change Highest educational attainment first, or leave this unchecked.`,
      )
      return
    }
    setError('')
    setCertificationTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag],
    )
  }

  function handleAttainmentChange(value: EducationalAttainment | '') {
    setEducationalAttainment(value)
    setError('')
    if (!allowsDegreeProgram(value)) {
      setDegreeProgram('')
      setCertificationTags((current) => current.filter((t) => !isCollegeRequiredCertification(t)))
    }
  }

  function addSlot() {
    if (slotDraft.startTime >= slotDraft.endTime) {
      setError('End time must be after start time.')
      return
    }
    if (hasExactAvailabilityDuplicate(availability, slotDraft)) {
      setError('That exact time slot is already listed. Remove the duplicate or pick a different range.')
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
      setPhotoError('Select your gender before uploading a photo.')
      return
    }
    if (tutor.profilePhotoPending?.status === 'pending') {
      setPhotoError('Your photo is already waiting for admin review.')
      return
    }
    if (!isUploadConfigured) {
      setPhotoError('File upload is not configured. Add Cloudinary keys to your .env file and restart the dev server.')
      return
    }

    setUploadingPhoto(true)
    setPhotoError('')
    setPhotoMessage('')
    try {
      const submission = await submitTutorProfilePhotoForReview(userId, file, {
        gender,
        displayName: userDisplayName,
        email: userEmail,
      })
      const nextTutor = { ...tutor, profilePhotoPending: submission, gender }
      setTutor(nextTutor)
      onSaved(nextTutor)
      setPhotoMessage(
        'Photo submitted for admin review. Your public profile still shows your current photo until approved.',
      )
    } catch (err) {
      setPhotoError(getFirebaseErrorMessage(err))
    } finally {
      setUploadingPhoto(false)
    }
  }

  function toggleMeetingPlace(place: MeetingPlace) {
    setMeetingPlaces((current) =>
      current.includes(place) ? current.filter((item) => item !== place) : [...current, place],
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (subjects.length === 0) {
      setError('Select at least one subject.')
      return
    }
    if (subjects.length > MAX_SUBJECTS) {
      setError(`You can select up to ${MAX_SUBJECTS} subjects.`)
      return
    }
    if (countCustomSubjects(subjects) > MAX_CUSTOM_SUBJECTS) {
      setError(`You can add up to ${MAX_CUSTOM_SUBJECTS} custom subjects.`)
      return
    }
    if (!bio.trim()) {
      setError('Write a short bio about your teaching experience.')
      return
    }
    const phoneError = contactNumberValidationMessage(phone)
    if (phoneError) {
      setError(phoneError)
      return
    }
    if (hourlyRate < 100) {
      setError('Hourly rate must be at least ₱100.')
      return
    }
    if (!paymentGcash.trim() && !paymentMaya.trim()) {
      setError('Add at least one payment number (GCash or Maya) so students can pay you.')
      document.getElementById('tutor-payment')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      document.getElementById('payment-gcash')?.focus({ preventScroll: true })
      return
    }
    if (!barangay.trim() || !addressLine.trim()) {
      setError(ROSARIO_ADDRESS_INCOMPLETE_MESSAGE)
      return
    }
    if (mode === 'home' || mode === 'both') {
      if (serviceBarangays.length === 0) {
        setError('Please select at least one barangay in Rosario for home tutoring.')
        return
      }
      if (meetingPlaces.length === 0) {
        setError('Select at least one meeting place for home-based sessions.')
        return
      }
    }

    const educationValidation = validateTutorEducation({
      educationalAttainment,
      degreeProgram,
      certificationTags,
      otherCertification,
    })
    if (educationValidation.errors.length > 0) {
      setError(educationValidation.errors[0])
      document.getElementById('attainment')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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
        degreeProgram: educationValidation.normalized.degreeProgram,
        yearsOfExperience: Math.max(0, yearsOfExperience),
        certificationTags: (() => {
          const tags = [...educationValidation.normalized.certificationTags]
          const custom = otherCertification.trim()
          if (custom) tags.push(custom)
          return tags
        })(),
        subjects,
        hourlyRate,
        paymentGcash: paymentGcash.trim(),
        paymentMaya: paymentMaya.trim(),
        mode,
        bio: bio.trim(),
        phone: normalizeContactNumberForSave(phone),
        barangay: barangay.trim(),
        addressLine: addressLine.trim(),
        serviceBarangays: mode === 'online' ? [] : serviceBarangays,
        meetingPlaces: mode === 'online' ? [] : meetingPlaces,
        availability: dedupeAvailabilitySlots(availability),
      })
      setAvailability(dedupeAvailabilitySlots(availability))
      setTutor(saved)
      setDegreeProgram(saved.degreeProgram)
      const predefined = saved.certificationTags.filter((t) =>
        PREDEFINED_CERTS.includes(t as (typeof PREDEFINED_CERTS)[number]),
      )
      const custom = saved.certificationTags.filter(
        (t) => !PREDEFINED_CERTS.includes(t as (typeof PREDEFINED_CERTS)[number]),
      )
      setCertificationTags(predefined)
      setOtherCertification(custom[0] ?? '')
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
  const customSelectedSubjects = subjects.filter(
    (s) => !SUBJECTS.some((p) => normalizeSubjectName(p) === normalizeSubjectName(s)),
  )

  return (
    <div className="tutor-profile-page">
      <TutorProfilePageChrome
        title={isNewProfile ? 'Set Up Your Profile' : 'Edit Profile'}
        subtitle={
          isNewProfile
            ? 'Add your subjects, rate, bio, and availability to get started on TutorHire.'
            : 'Update your public profile details, photo, and session settings.'
        }
        breadcrumbs={[
          { label: 'Dashboard', to: '/tutor' },
          { label: 'My Profile', to: '/tutor/profile' },
          { label: isNewProfile ? 'Set up' : 'Edit', active: true },
        ]}
        actions={
          isNewProfile ? undefined : (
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
          )
        }
      />

      {isNewProfile && (
        <div className="tutor-prof-section-card tutor-prof-fade-in" style={{ marginBottom: 18, padding: '16px 18px' }}>
          <p style={{ fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Welcome to TutorHire</p>
          <p style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
            Complete the form below and save your profile. After that, you can apply for verification from the dashboard.
          </p>
        </div>
      )}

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
                  tutor={{
                    profilePhotoUrl: profilePhotoUrl ?? tutor.profilePhotoPending?.fileUrl ?? null,
                    gender,
                  }}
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
                  onChange={(e) => {
                    void handlePhotoChange(e.target.files?.[0] ?? null)
                    e.target.value = ''
                  }}
                />
                {!isUploadConfigured && (
                  <p className="tutor-prof-field-error" style={{ marginTop: 12 }}>
                    Uploads are unavailable until Cloudinary is configured in your .env file.
                  </p>
                )}
                {photoError && <p className="tutor-prof-field-error" style={{ marginTop: 12 }}>{photoError}</p>}
                {photoMessage && <p className="tutor-prof-field-hint" style={{ marginTop: 12, color: '#10b981' }}>{photoMessage}</p>}
                <button
                  type="button"
                  disabled={uploadingPhoto || !gender || photoAwaitingReview}
                  onClick={() => {
                    setPhotoError('')
                    photoInputRef.current?.click()
                  }}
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
              {tutor.birthdate.trim() ? (
                <div>
                  <label className="tutor-field-label" htmlFor="tutor-birthdate-locked">
                    Birth date
                  </label>
                  <input
                    id="tutor-birthdate-locked"
                    value={tutor.birthdate}
                    disabled
                    readOnly
                    className="tutor-field-input"
                    aria-readonly="true"
                  />
                </div>
              ) : null}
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
              <div>
                <label htmlFor="tutor-contact" className="tutor-field-label">
                  Contact number <span style={{ fontWeight: 500, color: 'var(--text-faint)' }}>(optional)</span>
                </label>
                <input
                  id="tutor-contact"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) =>
                    setPhone(sanitizeContactNumberInput(e.target.value).slice(0, CONTACT_DIGITS_MAX))
                  }
                  placeholder="09XXXXXXXXX"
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
            <div className="tutor-prof-subsection">
              <p className="tutor-prof-subsection-title">
                <Icon icon="ph:article-medium" style={{ color: '#06b6d4', fontSize: 15 }} />
                About You
              </p>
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

              <RosarioAddressFields
                barangay={barangay}
                addressLine={addressLine}
                onBarangayChange={setBarangay}
                onAddressLineChange={setAddressLine}
                required
                labelClass="tutor-field-label"
                inputClass="tutor-field-input"
                selectClass="tutor-field-input"
                textareaClass="tutor-field-textarea"
                hintClass="tutor-field-hint"
                barangayId="tutor-home-barangay"
                addressLineId="tutor-home-address-line"
                addressLineHint={ROSARIO_ADDRESS_LINE_HINT_TUTOR_HOME}
              />

              {(mode === 'home' || mode === 'both') && (
                <div className="tutor-prof-home-session-block">
                  <BarangayMultiSelect
                    selected={serviceBarangays}
                    onChange={setServiceBarangays}
                    label="Areas you offer home sessions in Rosario"
                  />

                  <div className="tutor-prof-meeting-places">
                    <div className="tutor-prof-meeting-places-header">
                      <div className="tutor-field-label" style={{ marginBottom: 0 }}>
                        Meeting places offered
                      </div>
                      <p className="tutor-field-hint" style={{ margin: '6px 0 0' }}>
                        Choose where home-based sessions can take place.
                      </p>
                    </div>
                    <div className="tutor-prof-meeting-places-grid">
                      {MEETING_PLACE_OPTIONS.map((option) => {
                        const selected = meetingPlaces.includes(option.value)
                        const icon =
                          option.value === 'student_home' ? 'ph:house-line' : 'ph:chalkboard-teacher'
                        return (
                          <button
                            key={option.value}
                            type="button"
                            className={`tutor-prof-meeting-place-card${selected ? ' selected' : ''}`}
                            onClick={() => toggleMeetingPlace(option.value)}
                            aria-pressed={selected}
                          >
                            <span className="tutor-prof-meeting-place-icon">
                              <Icon icon={icon} width={20} />
                            </span>
                            <span className="tutor-prof-meeting-place-copy">
                              <span className="tutor-prof-meeting-place-title">{option.label}</span>
                              <span className="tutor-prof-meeting-place-desc">
                                {option.value === 'student_home'
                                  ? 'You travel to the student'
                                  : 'The student visits your home'}
                              </span>
                            </span>
                            <Icon
                              icon={selected ? 'ph:check-circle-fill' : 'ph:circle'}
                              width={18}
                              className="tutor-prof-meeting-place-check"
                            />
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="tutor-prof-subsection-divider" />

            <div className="tutor-prof-form-grid tutor-prof-form-grid-2">
              <div>
                <label htmlFor="attainment" className="tutor-field-label">
                  Highest educational attainment
                </label>
                <select
                  id="attainment"
                  value={educationalAttainment}
                  onChange={(e) =>
                    handleAttainmentChange(e.target.value as EducationalAttainment | '')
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
                  placeholder={
                    degreeAllowed
                      ? 'e.g. Batangas State University'
                      : 'e.g. Rosario National High School'
                  }
                  className="tutor-field-input"
                />
              </div>
              <div>
                <label htmlFor="degree" className="tutor-field-label">
                  Degree program{' '}
                  <span style={{ fontWeight: 500, color: 'var(--text-faint)' }}>
                    {degreeAllowed ? '(optional)' : '(college attainment required)'}
                  </span>
                </label>
                <input
                  id="degree"
                  value={degreeProgram}
                  onChange={(e) => setDegreeProgram(e.target.value)}
                  placeholder="e.g. BSEd Mathematics"
                  className="tutor-field-input"
                  disabled={!degreeAllowed}
                  readOnly={!degreeAllowed}
                  title={
                    degreeAllowed
                      ? undefined
                      : 'Available when Highest educational attainment is college level or higher'
                  }
                />
              </div>
            </div>

            {educationCheck.warnings.length > 0 && (
              <p className="tutor-alert-warning" style={{ marginTop: 14 }} role="status">
                {educationCheck.warnings[0]}
              </p>
            )}

            <div style={{ marginTop: 18 }}>
              <p className="tutor-field-label">Certifications</p>
              <div className="tutor-prof-checkbox-grid">
                {PREDEFINED_CERTS.map((tag) => {
                  const blocked =
                    !degreeAllowed && isCollegeRequiredCertification(tag)
                  return (
                    <label
                      key={tag}
                      className={`tutor-prof-checkbox-card${certificationTags.includes(tag) ? ' selected' : ''}${blocked ? ' is-disabled' : ''}`}
                      title={
                        blocked
                          ? 'Requires college-level educational attainment'
                          : undefined
                      }
                    >
                      <input
                        type="checkbox"
                        className="tutor-field-checkbox"
                        checked={certificationTags.includes(tag)}
                        disabled={blocked}
                        onChange={() => toggleCertification(tag)}
                      />
                      <span>{tag}</span>
                    </label>
                  )
                })}
              </div>
              <div style={{ marginTop: 12 }}>
                <label htmlFor="other-cert" className="tutor-field-label">
                  Other certification
                </label>
                <input
                  id="other-cert"
                  value={otherCertification}
                  onChange={(e) => {
                    setOtherCertification(e.target.value)
                    setError('')
                  }}
                  placeholder={
                    degreeAllowed
                      ? 'e.g. Board exam passer — LET'
                      : 'e.g. TESDA short course (not LPT / LET / board)'
                  }
                  className="tutor-field-input"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="tutor-prof-section-card tutor-prof-fade-in tutor-prof-fd4">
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

              <div className="tutor-prof-info-banner" style={{ marginTop: 16, marginBottom: 0 }}>
                <Icon
                  icon="ph:info"
                  style={{ color: 'var(--tutor-prof-info-text)', fontSize: 16, flexShrink: 0 }}
                />
                <p>Your rate and mode are visible to students when they browse and book sessions.</p>
              </div>
          </div>
        </div>

        <div
          id="tutor-payment"
          className="tutor-prof-section-card tutor-prof-fade-in tutor-prof-fd4"
          style={{ scrollMarginTop: 88 }}
        >
          <div className="tutor-prof-section-header">
            <span className="tutor-prof-section-title">
              <Icon icon="ph:wallet-fill" style={{ color: '#10b981', fontSize: 16 }} />
              Payment details
            </span>
          </div>
          <div className="tutor-prof-section-body">
            <p className="tutor-field-hint" style={{ marginTop: 0, marginBottom: 14 }}>
              Required — add at least one number. Students send session deposits and fees here.
            </p>
            <div className="tutor-prof-form-grid tutor-prof-form-grid-2">
              <div>
                <label htmlFor="payment-gcash" className="tutor-field-label">
                  GCash number
                  {!paymentGcash.trim() && !paymentMaya.trim() ? (
                    <span style={{ color: 'var(--danger-text, #f43f5e)' }}> *</span>
                  ) : null}
                </label>
                <input
                  id="payment-gcash"
                  type="text"
                  value={paymentGcash}
                  onChange={(e) => setPaymentGcash(e.target.value)}
                  placeholder="09XX XXX XXXX"
                  className="tutor-field-input"
                  aria-required={!paymentMaya.trim()}
                />
              </div>
              <div>
                <label htmlFor="payment-maya" className="tutor-field-label">
                  Maya number
                  {!paymentGcash.trim() && !paymentMaya.trim() ? (
                    <span style={{ color: 'var(--danger-text, #f43f5e)' }}> *</span>
                  ) : (
                    <span style={{ color: 'var(--text-faint)', fontWeight: 500 }}> (optional if GCash is set)</span>
                  )}
                </label>
                <input
                  id="payment-maya"
                  type="text"
                  value={paymentMaya}
                  onChange={(e) => setPaymentMaya(e.target.value)}
                  placeholder="09XX XXX XXXX"
                  className="tutor-field-input"
                  aria-required={!paymentGcash.trim()}
                />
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

            <div style={{ marginTop: 14 }}>
              <p className="tutor-field-hint" style={{ marginBottom: 8 }}>
                Select up to 6 subjects from the list. Want to teach something else? Add up to 3 custom
                subjects.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={customSubjectDraft}
                  onChange={(e) => setCustomSubjectDraft(e.target.value)}
                  placeholder="e.g. Oral Communication, Creative Writing, Entrance Exam Review"
                  className="tutor-field-input"
                  style={{ flex: '1 1 220px' }}
                  disabled={
                    subjects.length >= MAX_SUBJECTS ||
                    customSelectedSubjects.length >= MAX_CUSTOM_SUBJECTS
                  }
                />
                <button
                  type="button"
                  onClick={addCustomSubject}
                  disabled={
                    !customSubjectDraft.trim() ||
                    subjects.length >= MAX_SUBJECTS ||
                    customSelectedSubjects.length >= MAX_CUSTOM_SUBJECTS
                  }
                  className="btn-secondary"
                  style={{ fontSize: 12, padding: '8px 14px' }}
                >
                  <Icon icon="ph:plus" width={14} />
                  Add
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                <span className="tutor-field-hint" style={{ margin: 0 }}>
                  Selected: {subjects.length}/{MAX_SUBJECTS}
                </span>
                <span className="tutor-field-hint" style={{ margin: 0 }}>
                  Custom: {customSelectedSubjects.length}/{MAX_CUSTOM_SUBJECTS}
                </span>
                {subjects.length >= MAX_SUBJECTS && (
                  <span className="tutor-field-hint" style={{ margin: 0, color: 'var(--danger-text)' }}>
                    Subject limit reached. Remove one to add another.
                  </span>
                )}
                {subjects.length < MAX_SUBJECTS &&
                  customSelectedSubjects.length >= MAX_CUSTOM_SUBJECTS && (
                    <span className="tutor-field-hint" style={{ margin: 0, color: 'var(--danger-text)' }}>
                      Custom subject limit reached. Choose from the list above, or remove a custom subject.
                    </span>
                  )}
              </div>

              {customSelectedSubjects.length > 0 && (
                <div style={{ marginTop: 10, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {customSelectedSubjects.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSubject(s)}
                      className="btn-ghost"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 10px',
                        borderRadius: 999,
                        border: '1px solid var(--border-subtle)',
                        background: 'var(--bg-inset)',
                        fontSize: 12,
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Icon icon={getSubjectIcon(s)} width={14} style={{ color: getSubjectTagColor(s) }} />
                      {s}
                      <Icon icon="ph:x" width={12} style={{ color: 'var(--text-ghost)' }} />
                    </button>
                  ))}
                </div>
              )}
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

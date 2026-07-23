import { type FormEvent, useMemo, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { LegalPolicyModal, type LegalPolicyModalKind } from '@/components/legal/LegalPolicyModal'
import { AuthFormField, AuthSelectField, PasswordStrengthBar } from '@/components/auth/AuthFormField'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/types'
import { STUDENT_ELIGIBILITY_PATH, TEEN_PARENT_CONSENT_LABEL } from '@/constants/studentEligibility'
import { STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY } from '@/constants/studentEligibilityPolicy'
import { TUTOR_AGE_REQUIREMENT_SHORT } from '@/constants/tutorEligibility'
import {
  REGISTER_PARENT_ROLE_NOTE,
  REGISTER_TUTOR_ROLE_NOTE_AFTER_POLICY,
  REGISTER_TUTOR_ROLE_NOTE_BEFORE_POLICY,
  TUTOR_REFUND_POLICY_LINK_LABEL,
} from '@/constants/platformLegal'
import { PlatformTermsAcceptanceCheckbox } from '@/components/legal/PlatformTermsAcceptanceCheckbox'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { authPathWithRedirect, resolvePostAuthPath, sanitizeRedirectPath } from '@/utils/authRedirect'
import {
  emailValidationMessage,
  formatPersonDisplayName,
  passwordValidationMessage,
  personNamePartValidationMessage,
} from '@/utils/legalName'
import {
  computeRequiresTeenParentConsent,
  getStudentAgeBand,
  validateStudentBirthdateForRegistration,
  validateTutorBirthdateForRegistration,
} from '@/utils/studentSafety'
import { AuthFooterLink, AuthLayout } from '@/layouts/AuthLayout'
import { AuthPolicyLinks } from '@/components/legal/AuthPolicyLinks'

const roles: { value: UserRole; label: string }[] = [
  { value: 'student', label: 'Student' },
  { value: 'parent', label: 'Parent' },
  { value: 'tutor', label: 'Tutor' },
]

export function RegisterPage() {
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect')
  const redirectTarget = sanitizeRedirectPath(redirect)
  const { signUp, user, profile, firebaseReady } = useAuth()
  const [firstName, setFirstName] = useState('')
  const [middleName, setMiddleName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('student')
  const [birthdate, setBirthdate] = useState('')
  const [parentConsentAccepted, setParentConsentAccepted] = useState(false)
  const [platformTermsAccepted, setPlatformTermsAccepted] = useState(false)
  const [openPolicy, setOpenPolicy] = useState<LegalPolicyModalKind | null>(null)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{
    firstName?: string
    middleName?: string
    lastName?: string
    email?: string
    password?: string
  }>({})
  const [submitting, setSubmitting] = useState(false)

  const isStudent = role === 'student'
  const isTutor = role === 'tutor'
  const studentAgeBand = useMemo(
    () => (isStudent && birthdate ? getStudentAgeBand(birthdate) : 'unknown'),
    [isStudent, birthdate],
  )
  const needsTeenConsent = isStudent && birthdate ? computeRequiresTeenParentConsent(birthdate) : false

  if (user && profile) {
    return <Navigate to={resolvePostAuthPath(profile.role, redirectTarget)} replace />
  }

  function validateFields() {
    const next = {
      firstName:
        personNamePartValidationMessage(firstName, { label: 'First name', required: true }) ??
        undefined,
      middleName:
        personNamePartValidationMessage(middleName, { label: 'Middle name', required: false }) ??
        undefined,
      lastName:
        personNamePartValidationMessage(lastName, { label: 'Last name', required: true }) ??
        undefined,
      email: emailValidationMessage(email) ?? undefined,
      password: passwordValidationMessage(password) ?? undefined,
    }
    setFieldErrors(next)
    return !next.firstName && !next.middleName && !next.lastName && !next.email && !next.password
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (!validateFields()) {
      setError('Please fix the highlighted fields before creating your account.')
      return
    }

    setSubmitting(true)

    const displayName = formatPersonDisplayName(firstName, middleName, lastName)

    try {
      if (!platformTermsAccepted) {
        setError('You must accept the Terms of Service and Privacy Policy to create an account.')
        return
      }
      if (isStudent) {
        const birthdateError = validateStudentBirthdateForRegistration(birthdate)
        if (birthdateError) {
          setError(birthdateError)
          return
        }
        if (needsTeenConsent && !parentConsentAccepted) {
          setError('Students aged 15–17 must confirm parental permission to register.')
          return
        }
        await signUp(email.trim(), password, displayName, role, {
          platformTermsAccepted: true,
          studentDetails: {
            birthdate: birthdate.trim(),
            parentConsentAccepted,
            firstName: firstName.trim(),
            middleName: middleName.trim(),
            lastName: lastName.trim(),
          },
        })
      } else if (isTutor) {
        const birthdateError = validateTutorBirthdateForRegistration(birthdate)
        if (birthdateError) {
          setError(birthdateError)
          return
        }
        await signUp(email.trim(), password, displayName, role, {
          platformTermsAccepted: true,
          tutorDetails: {
            birthdate: birthdate.trim(),
          },
        })
      } else {
        await signUp(email.trim(), password, displayName, role, {
          platformTermsAccepted: true,
        })
      }
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title={
        <>
          Join <span className="auth-form-title-accent">TutorHire.</span>
        </>
      }
      subtitle="Create your free account as a student, parent, or tutor in Rosario."
      footer={
        <>
          Already have an account?{' '}
          <AuthFooterLink to={authPathWithRedirect('/login', redirectTarget)}>Sign in</AuthFooterLink>
        </>
      }
    >
      {!firebaseReady && (
        <div className="auth-alert auth-alert--warning" style={{ marginBottom: '0.625rem' }}>
          Firebase is not configured yet. Copy <code>.env.example</code> to <code>.env</code> and add your Firebase
          keys.
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form-stack" noValidate>
        <AuthFormField
          id="firstName"
          name="given-name"
          type="text"
          icon="ph:user"
          label="First name"
          placeholder="e.g. Juan"
          autoComplete="given-name"
          required
          value={firstName}
          error={fieldErrors.firstName}
          onChange={(e) => {
            setFirstName(e.target.value)
            if (fieldErrors.firstName) {
              setFieldErrors((current) => ({
                ...current,
                firstName:
                  personNamePartValidationMessage(e.target.value, {
                    label: 'First name',
                    required: true,
                  }) ?? undefined,
              }))
            }
          }}
          onBlur={() =>
            setFieldErrors((current) => ({
              ...current,
              firstName:
                personNamePartValidationMessage(firstName, {
                  label: 'First name',
                  required: true,
                }) ?? undefined,
            }))
          }
        />

        <AuthFormField
          id="middleName"
          name="additional-name"
          type="text"
          icon="ph:user"
          label="Middle name (optional)"
          placeholder="e.g. Santos"
          autoComplete="additional-name"
          value={middleName}
          error={fieldErrors.middleName}
          onChange={(e) => {
            setMiddleName(e.target.value)
            if (fieldErrors.middleName) {
              setFieldErrors((current) => ({
                ...current,
                middleName:
                  personNamePartValidationMessage(e.target.value, {
                    label: 'Middle name',
                    required: false,
                  }) ?? undefined,
              }))
            }
          }}
          onBlur={() =>
            setFieldErrors((current) => ({
              ...current,
              middleName:
                personNamePartValidationMessage(middleName, {
                  label: 'Middle name',
                  required: false,
                }) ?? undefined,
            }))
          }
        />

        <AuthFormField
          id="lastName"
          name="family-name"
          type="text"
          icon="ph:user"
          label="Last name"
          placeholder="e.g. Dela Cruz"
          autoComplete="family-name"
          required
          value={lastName}
          error={fieldErrors.lastName}
          onChange={(e) => {
            setLastName(e.target.value)
            if (fieldErrors.lastName) {
              setFieldErrors((current) => ({
                ...current,
                lastName:
                  personNamePartValidationMessage(e.target.value, {
                    label: 'Last name',
                    required: true,
                  }) ?? undefined,
              }))
            }
          }}
          onBlur={() =>
            setFieldErrors((current) => ({
              ...current,
              lastName:
                personNamePartValidationMessage(lastName, {
                  label: 'Last name',
                  required: true,
                }) ?? undefined,
            }))
          }
        />

        <AuthFormField
          id="email"
          name="email"
          type="email"
          icon="ph:envelope"
          label="Email"
          placeholder="Email address"
          autoComplete="email"
          required
          value={email}
          error={fieldErrors.email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (fieldErrors.email) {
              setFieldErrors((current) => ({
                ...current,
                email: emailValidationMessage(e.target.value) ?? undefined,
              }))
            }
          }}
          onBlur={() =>
            setFieldErrors((current) => ({
              ...current,
              email: emailValidationMessage(email) ?? undefined,
            }))
          }
        />

        <AuthFormField
          id="password"
          name="password"
          type="password"
          icon="ph:lock"
          label="Password"
          placeholder="At least 6 characters"
          autoComplete="new-password"
          required
          minLength={6}
          showPasswordToggle
          value={password}
          error={fieldErrors.password}
          onChange={(e) => {
            setPassword(e.target.value)
            if (fieldErrors.password) {
              setFieldErrors((current) => ({
                ...current,
                password: passwordValidationMessage(e.target.value) ?? undefined,
              }))
            }
          }}
          onBlur={() =>
            setFieldErrors((current) => ({
              ...current,
              password: passwordValidationMessage(password) ?? undefined,
            }))
          }
          strengthBar={<PasswordStrengthBar password={password} />}
        />

        <AuthSelectField
          id="role"
          label="I am a"
          icon="ph:identification-card"
          value={role}
          onChange={(value) => {
            setRole(value as UserRole)
            if (value !== 'student') {
              setParentConsentAccepted(false)
            }
            if (value !== 'student' && value !== 'tutor') {
              setBirthdate('')
            }
          }}
        >
          {roles.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </AuthSelectField>

        {role === 'parent' && (
          <p className="register-role-policy-note">{REGISTER_PARENT_ROLE_NOTE}</p>
        )}
        {isTutor && (
          <p className="register-role-policy-note">
            {TUTOR_AGE_REQUIREMENT_SHORT}{' '}
            {REGISTER_TUTOR_ROLE_NOTE_BEFORE_POLICY}
            <button
              type="button"
              className="register-role-policy-link"
              onClick={() => setOpenPolicy('tutor-refund')}
            >
              {TUTOR_REFUND_POLICY_LINK_LABEL}
            </button>
            {REGISTER_TUTOR_ROLE_NOTE_AFTER_POLICY}
          </p>
        )}

        {isStudent && (
          <>
            <AuthFormField
              id="birthdate"
              name="birthdate"
              type="date"
              icon="ph:calendar"
              label="Date of birth"
              required
              value={birthdate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => {
                setBirthdate(e.target.value)
                setParentConsentAccepted(false)
              }}
            />
            <p className="auth-field-hint" style={{ marginTop: -8, fontSize: 12, color: 'var(--text-faint)' }}>
              Required for student accounts. See our{' '}
              <Link to={STUDENT_ELIGIBILITY_PATH} className="auth-footer-link">
                Student Eligibility &amp; Age Requirements
              </Link>
              .
            </p>
            {studentAgeBand === 'child' && (
              <div className="auth-alert auth-alert--warning" style={{ fontSize: 12 }}>
                {STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY}
              </div>
            )}
            {needsTeenConsent && (
              <label className="auth-consent-row" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 12, lineHeight: 1.5 }}>
                <input
                  type="checkbox"
                  checked={parentConsentAccepted}
                  onChange={(e) => setParentConsentAccepted(e.target.checked)}
                  style={{ marginTop: 3 }}
                  required
                />
                <span>
                  {TEEN_PARENT_CONSENT_LABEL}{' '}
                  <Link to={STUDENT_ELIGIBILITY_PATH} className="auth-footer-link">
                    Learn more
                  </Link>
                </span>
              </label>
            )}
          </>
        )}

        {isTutor && (
          <>
            <AuthFormField
              id="tutor-birthdate"
              name="birthdate"
              type="date"
              icon="ph:calendar"
              label="Date of birth"
              required
              value={birthdate}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setBirthdate(e.target.value)}
            />
            <p className="auth-field-hint" style={{ marginTop: -8, fontSize: 12, color: 'var(--text-faint)' }}>
              {TUTOR_AGE_REQUIREMENT_SHORT} Your birth date cannot be changed after registration.
            </p>
          </>
        )}

        <PlatformTermsAcceptanceCheckbox
          checked={platformTermsAccepted}
          onChange={setPlatformTermsAccepted}
          className="auth-consent-row"
        />

        {error && <div className="auth-alert auth-alert--error">{error}</div>}

        <button type="submit" className="auth-btn-primary" disabled={submitting || !firebaseReady}>
          {submitting ? <span className="auth-btn-spinner" aria-label="Creating account" /> : 'Create account'}
        </button>
      </form>

      <AuthPolicyLinks />

      <LegalPolicyModal kind={openPolicy} onClose={() => setOpenPolicy(null)} />
    </AuthLayout>
  )
}

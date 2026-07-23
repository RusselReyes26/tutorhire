import { Icon } from '@iconify/react'
import { type FormEvent, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AuthFormField } from '@/components/auth/AuthFormField'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { STUDENT_ELIGIBILITY_PATH, TEEN_PARENT_CONSENT_LABEL } from '@/constants/studentEligibility'
import { STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY } from '@/constants/studentEligibilityPolicy'
import { AuthLayout } from '@/layouts/AuthLayout'
import { studentEligibilitySetupComplete } from '@/services/studentSafety'
import { completeStudentEligibilitySetup } from '@/services/students'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import {
  computeRequiresTeenParentConsent,
  getStudentAgeBand,
  validateStudentBirthdateForRegistration,
} from '@/utils/studentSafety'

export function StudentEligibilitySetupPage() {
  const { profile, loading } = useAuth()
  const [birthdate, setBirthdate] = useState('')
  const [parentConsentAccepted, setParentConsentAccepted] = useState(false)
  const [checking, setChecking] = useState(true)
  const [alreadyComplete, setAlreadyComplete] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const needsTeenConsent = birthdate ? computeRequiresTeenParentConsent(birthdate) : false
  const ageBand = birthdate ? getStudentAgeBand(birthdate) : 'unknown'

  useEffect(() => {
    if (!profile) return
    void studentEligibilitySetupComplete(profile.uid).then((complete) => {
      setAlreadyComplete(complete)
      setChecking(false)
    })
  }, [profile])

  if (loading || checking) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <LoadingSpinner label="Loading…" size="sm" />
      </div>
    )
  }

  if (!profile || profile.role !== 'student') {
    return <Navigate to="/login" replace />
  }

  if (alreadyComplete) {
    return <Navigate to="/student" replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!profile) return
    setError('')
    const birthdateError = validateStudentBirthdateForRegistration(birthdate)
    if (birthdateError) {
      setError(birthdateError)
      return
    }
    if (needsTeenConsent && !parentConsentAccepted) {
      setError('Confirm parental permission to continue.')
      return
    }

    setSubmitting(true)
    try {
      await completeStudentEligibilitySetup(profile.uid, {
        birthdate: birthdate.trim(),
        parentConsentAccepted,
      })
      window.location.assign('/student')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title={<>Complete your student profile</>}
      subtitle="We need your date of birth to apply TutorHire age and safety rules before you continue."
      footer={
        <Link to={STUDENT_ELIGIBILITY_PATH} className="auth-footer-link">
          Student Eligibility &amp; Age Requirements
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="auth-form-stack">
        <AuthFormField
          id="setup-birthdate"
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

        {ageBand === 'child' && (
          <div className="auth-alert auth-alert--warning" style={{ fontSize: 12 }}>
            <Icon icon="ph:users-three" style={{ marginRight: 6, verticalAlign: 'middle' }} />
            {STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY}
          </div>
        )}

        {needsTeenConsent && (
          <label
            className="auth-consent-row"
            style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 12, lineHeight: 1.5 }}
          >
            <input
              type="checkbox"
              checked={parentConsentAccepted}
              onChange={(e) => setParentConsentAccepted(e.target.checked)}
              style={{ marginTop: 3 }}
              required
            />
            <span>{TEEN_PARENT_CONSENT_LABEL}</span>
          </label>
        )}

        {error && <div className="auth-alert auth-alert--error">{error}</div>}

        <button type="submit" className="auth-btn-primary" disabled={submitting}>
          {submitting ? <span className="auth-btn-spinner" aria-label="Saving" /> : 'Continue to dashboard'}
        </button>
      </form>
    </AuthLayout>
  )
}

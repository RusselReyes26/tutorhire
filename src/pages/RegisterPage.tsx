import { type FormEvent, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { AuthFormField, AuthSelectField, PasswordStrengthBar } from '@/components/auth/AuthFormField'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/types'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { AuthFooterLink, AuthLayout } from '@/layouts/AuthLayout'

const roles: { value: UserRole; label: string }[] = [
  { value: 'student', label: 'Student' },
  { value: 'parent', label: 'Parent' },
  { value: 'tutor', label: 'Tutor' },
]

export function RegisterPage() {
  const { signUp, user, profile, firebaseReady } = useAuth()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('student')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user && profile) {
    return <Navigate to={`/${profile.role}`} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await signUp(email, password, displayName, role)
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
          Already have an account? <AuthFooterLink to="/login">Sign in</AuthFooterLink>
        </>
      }
    >
      {!firebaseReady && (
        <div className="auth-alert auth-alert--warning" style={{ marginBottom: '0.625rem' }}>
          Firebase is not configured yet. Copy <code>.env.example</code> to <code>.env</code> and add your Firebase
          keys.
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form-stack">
        <AuthFormField
          id="name"
          name="name"
          type="text"
          icon="ph:user"
          label="Full name"
          placeholder="Your full name"
          autoComplete="name"
          required
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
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
          onChange={(e) => setEmail(e.target.value)}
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
          onChange={(e) => setPassword(e.target.value)}
          strengthBar={<PasswordStrengthBar password={password} />}
        />

        <AuthSelectField
          id="role"
          label="I am a"
          icon="ph:identification-card"
          value={role}
          onChange={(value) => setRole(value as UserRole)}
        >
          {roles.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </AuthSelectField>

        {error && <div className="auth-alert auth-alert--error">{error}</div>}

        <button type="submit" className="auth-btn-primary" disabled={submitting || !firebaseReady}>
          {submitting ? <span className="auth-btn-spinner" aria-label="Creating account" /> : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  )
}

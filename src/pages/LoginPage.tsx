import { type FormEvent, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { AuthFormField } from '@/components/auth/AuthFormField'
import { useAuth } from '@/context/AuthContext'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { authPathWithRedirect, resolvePostAuthPath, sanitizeRedirectPath } from '@/utils/authRedirect'
import { AuthFooterLink, AuthLayout } from '@/layouts/AuthLayout'
import { AuthPolicyLinks } from '@/components/legal/AuthPolicyLinks'

export function LoginPage() {
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect')
  const redirectTarget = sanitizeRedirectPath(redirect)
  const { signIn, resetPassword, user, profile, firebaseReady } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resetting, setResetting] = useState(false)

  if (user && profile) {
    return <Navigate to={resolvePostAuthPath(profile.role, redirectTarget)} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)

    try {
      await signIn(email, password)
    } catch {
      setError('Invalid email or password.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleReset() {
    if (!firebaseReady) {
      setError('Firebase is not configured yet.')
      return
    }

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Enter your email first to reset your password.')
      return
    }

    setResetting(true)
    setError('')
    setMessage('')

    try {
      await resetPassword(trimmedEmail)
      setMessage('Please check your inbox, you will receive a reset link shortly.')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setResetting(false)
    }
  }

  return (
    <AuthLayout
      titleClassName="auth-form-title--large"
      title={
        <>
          Welcome <span className="auth-form-title-accent">back.</span>
        </>
      }
      subtitle={
        redirectTarget
          ? 'Sign in to continue to the page you requested.'
          : 'Sign in to your TutorHire workspace — students, parents, and tutors.'
      }
      footer={
        <>
          Don&apos;t have an account?{' '}
          <AuthFooterLink to={authPathWithRedirect('/register', redirectTarget)}>Create one</AuthFooterLink>
        </>
      }
    >
      {!firebaseReady && (
        <div className="auth-alert auth-alert--warning" style={{ marginBottom: '1.25rem' }}>
          Firebase is not configured yet. Copy <code>.env.example</code> to <code>.env</code> and add your Firebase
          keys.
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form-stack">
        <AuthFormField
          id="email"
          name="email"
          type="email"
          icon="ph:envelope"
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
          placeholder="Password"
          autoComplete="current-password"
          required
          showPasswordToggle
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <div className="auth-alert auth-alert--error">{error}</div>}
        {message && <div className="auth-alert auth-alert--success">{message}</div>}

        <button type="submit" className="auth-btn-primary" disabled={submitting || !firebaseReady}>
          {submitting ? <span className="auth-btn-spinner" aria-label="Signing in" /> : 'Sign in'}
        </button>
      </form>

      <button
        type="button"
        className="auth-btn-ghost"
        disabled={resetting || !firebaseReady}
        onClick={handleReset}
      >
        {resetting ? 'Sending reset link...' : 'Forgot password?'}
      </button>

      <AuthPolicyLinks />
    </AuthLayout>
  )
}

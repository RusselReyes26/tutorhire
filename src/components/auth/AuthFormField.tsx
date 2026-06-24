import { Icon } from '@iconify/react'
import { type InputHTMLAttributes, type ReactNode, useState } from 'react'

interface AuthFormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  icon: string
  label?: string
  error?: string
  showPasswordToggle?: boolean
  strengthBar?: ReactNode
}

export function AuthFormField({
  icon,
  label,
  error,
  showPasswordToggle,
  strengthBar,
  className = '',
  type = 'text',
  ...inputProps
}: AuthFormFieldProps) {
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword && revealed ? 'text' : type

  return (
    <div className="auth-field">
      {label && (
        <label htmlFor={inputProps.id} className="auth-field-label">
          {label}
        </label>
      )}
      <div className="auth-input-wrap">
        <input
          {...inputProps}
          type={inputType}
          className={`auth-input ${error ? 'auth-input--error' : ''} ${className}`}
          style={showPasswordToggle ? { paddingRight: 46 } : undefined}
        />
        <Icon icon={icon} className="auth-field-icon" aria-hidden />
        {showPasswordToggle && isPassword && (
          <button
            type="button"
            className="auth-pw-toggle"
            onClick={() => setRevealed((current) => !current)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
          >
            <Icon icon={revealed ? 'ph:eye-slash' : 'ph:eye'} />
          </button>
        )}
      </div>
      {strengthBar}
      {error && <p className="auth-field-error">{error}</p>}
    </div>
  )
}

interface AuthSelectFieldProps {
  id: string
  label: string
  icon: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}

export function AuthSelectField({ id, label, icon, value, onChange, children }: AuthSelectFieldProps) {
  return (
    <div className="auth-field">
      <label htmlFor={id} className="auth-field-label">
        {label}
      </label>
      <div className="auth-input-wrap">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="auth-select"
        >
          {children}
        </select>
        <Icon icon={icon} className="auth-field-icon" aria-hidden />
      </div>
    </div>
  )
}

export function PasswordStrengthBar({ password }: { password: string }) {
  if (!password) {
    return <div className="auth-strength-bar" aria-hidden />
  }

  let score = 0
  if (password.length >= 6) score++
  if (password.length >= 10) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  const percent = Math.min((score / 5) * 100, 100)
  const color = score <= 1 ? '#ef4444' : score <= 3 ? '#eab308' : '#22c55e'

  return (
    <div className="auth-strength-bar visible" aria-hidden>
      <div className="auth-strength-fill" style={{ width: `${percent}%`, background: color }} />
    </div>
  )
}

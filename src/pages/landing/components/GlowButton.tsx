import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/types'

function getDashboardPath(role: UserRole | undefined): string {
  if (!role) return '/login'
  return `/${role}`
}

interface GlowButtonProps {
  to: string
  variant?: 'primary' | 'ghost'
  size?: 'default' | 'lg'
  pulse?: boolean
  children: ReactNode
}

export function GlowButton({ to, variant = 'primary', size, pulse, children }: GlowButtonProps) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const btn = e.currentTarget
    const ripple = document.createElement('span')
    ripple.className = 'landing-btn__ripple'
    const rect = btn.getBoundingClientRect()
    const size = Math.max(rect.width, rect.height)
    ripple.style.width = ripple.style.height = `${size}px`
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`
    btn.appendChild(ripple)
    setTimeout(() => ripple.remove(), 600)
  }

  const classes = [
    'landing-btn',
    'landing-btn--glow',
    variant === 'primary' ? 'landing-btn--primary' : 'landing-btn--ghost',
    size === 'lg' ? 'landing-btn--lg' : '',
    pulse ? 'landing-btn--pulse' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Link to={to} className={classes} onClick={handleClick}>
      {children}
    </Link>
  )
}

interface EnterButtonProps {
  label?: ReactNode
  size?: 'default' | 'lg'
  pulse?: boolean
}

export function EnterPlatformButton({ label, size, pulse }: EnterButtonProps) {
  const { user, profile } = useAuth()
  const to = user ? getDashboardPath(profile?.role) : '/login'
  return (
    <GlowButton to={to} size={size} pulse={pulse}>
      {label ?? (
        <>
          <i className="fa-solid fa-rocket" aria-hidden="true" /> Enter Platform
        </>
      )}
    </GlowButton>
  )
}

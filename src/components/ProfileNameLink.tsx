import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

interface ProfileNameLinkProps {
  to: string
  children: ReactNode
  className?: string
  onClick?: () => void
}

/** Clickable person name → profile / workspace page. */
export function ProfileNameLink({ to, children, className = '', onClick }: ProfileNameLinkProps) {
  return (
    <Link
      to={to}
      className={`profile-name-link${className ? ` ${className}` : ''}`}
      onClick={onClick}
    >
      {children}
    </Link>
  )
}

import { Icon } from '@iconify/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AuthCursorGlow } from '@/components/auth/AuthCursorGlow'
import { AuthShowcasePanel } from '@/components/auth/AuthShowcasePanel'
import { Logo } from '@/components/ui/Logo'
import '@/styles/auth.css'

interface AuthLayoutProps {
  title: ReactNode
  subtitle: string
  children: ReactNode
  footer: ReactNode
  titleClassName?: string
}

export function AuthLayout({ title, subtitle, children, footer, titleClassName }: AuthLayoutProps) {
  return (
    <div className="auth-page">
      <AuthCursorGlow />
      <AuthShowcasePanel />

      <main className="auth-right-panel" role="main">
        <div className="auth-right-decor" aria-hidden>
          <div className="auth-right-glow" />
          <svg className="auth-right-circle-lines" viewBox="0 0 220 220" fill="none">
            <circle cx="110" cy="110" r="88" stroke="currentColor" strokeWidth="1" opacity="0.35" />
            <circle cx="110" cy="110" r="58" stroke="currentColor" strokeWidth="1" opacity="0.22" />
            <circle cx="110" cy="110" r="28" stroke="currentColor" strokeWidth="1" opacity="0.15" />
            <line x1="110" y1="22" x2="110" y2="198" stroke="currentColor" strokeWidth="1" opacity="0.12" />
            <line x1="22" y1="110" x2="198" y2="110" stroke="currentColor" strokeWidth="1" opacity="0.12" />
            <line x1="48" y1="48" x2="172" y2="172" stroke="currentColor" strokeWidth="1" opacity="0.1" />
            <line x1="172" y1="48" x2="48" y2="172" stroke="currentColor" strokeWidth="1" opacity="0.1" />
            <line x1="110" y1="22" x2="168" y2="52" stroke="currentColor" strokeWidth="1" opacity="0.08" />
            <line x1="110" y1="22" x2="52" y2="52" stroke="currentColor" strokeWidth="1" opacity="0.08" />
            <line x1="198" y1="110" x2="168" y2="168" stroke="currentColor" strokeWidth="1" opacity="0.08" />
            <line x1="22" y1="110" x2="52" y2="168" stroke="currentColor" strokeWidth="1" opacity="0.08" />
          </svg>
        </div>

        <div className="auth-form-wrap">
          <Link to="/" className="auth-back-link">
            <Icon icon="ph:arrow-left" width={16} aria-hidden />
            Back to home
          </Link>

          <div className="auth-mobile-logo">
            <Logo to="/" size="md" />
          </div>

          <header className="auth-form-header">
            <h1 className={`auth-form-title${titleClassName ? ` ${titleClassName}` : ''}`}>{title}</h1>
            <p className="auth-form-subtitle">{subtitle}</p>
          </header>

          {children}

          <footer className="auth-form-footer">{footer}</footer>
        </div>
      </main>
    </div>
  )
}

export function AuthFooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="auth-link">
      {children}
    </Link>
  )
}

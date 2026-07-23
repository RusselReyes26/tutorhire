import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PlatformPoliciesFooter } from '@/components/layout/PlatformPoliciesFooter'
import { ButtonLink } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'

interface PublicLayoutProps {
  children: ReactNode
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:px-4"
            >
              Log in
            </Link>
            <ButtonLink to="/register" size="sm">
              Get started
            </ButtonLink>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white">
        <PlatformPoliciesFooter variant="public" />
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 border-t border-slate-200 px-4 py-8 text-center sm:flex-row sm:px-6 sm:text-left">
          <Logo to="/" size="sm" />
          <p className="text-sm text-slate-500">
            TutorHire — Online tutoring with scheduling, messaging & assignments
          </p>
        </div>
      </footer>
    </div>
  )
}

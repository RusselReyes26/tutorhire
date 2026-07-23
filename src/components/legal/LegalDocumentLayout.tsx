import { Icon } from '@iconify/react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { tutorhireLogo } from '@/assets'
import { PLATFORM_LEGAL_POLICY_LINKS } from '@/constants/platformPolicies'
import { useLegalBack } from '@/hooks/useLegalBack'
import '@/styles/legal-document.css'

interface LegalDocumentLayoutProps {
  title: string
  subtitle?: string
  children: ReactNode
  relatedLinks?: { label: string; to: string }[]
  /** Defaults to policy chrome. Use "article" for About-style pages (no policy sidebar). */
  variant?: 'policy' | 'article'
  eyebrow?: string
  eyebrowIcon?: string
  meta?: string | null
  /** Optional visual beside the hero title (e.g. mascot). */
  heroAside?: ReactNode
}

function isActivePolicyLink(currentPath: string, linkTo: string): boolean {
  const base = linkTo.split('#')[0]
  return currentPath === base || currentPath.startsWith(`${base}#`)
}

export function LegalDocumentLayout({
  title,
  subtitle,
  children,
  relatedLinks = [],
  variant = 'policy',
  eyebrow = 'Policies & information',
  eyebrowIcon = 'ph:scales',
  meta = 'Last updated · June 2026 · TutorHire platform policies',
  heroAside,
}: LegalDocumentLayoutProps) {
  const { pathname } = useLocation()
  const { goBack, fallback } = useLegalBack()

  const dashboardLabel = fallback === '/' ? 'Home' : 'Dashboard'
  const dashboardIcon = fallback === '/' ? 'ph:house' : 'ph:squares-four'
  const isArticle = variant === 'article'

  return (
    <div className={`legal-doc${isArticle ? ' legal-doc--article' : ''}${heroAside ? ' legal-doc--with-hero-aside' : ''}`}>
      <header className="legal-doc__header">
        <div className="legal-doc__header-inner">
          <Link to="/" className="legal-doc__brand">
            <img src={tutorhireLogo} alt="TutorHire" className="legal-doc__brand-logo" />
          </Link>
          <div className="legal-doc__header-actions">
            <button type="button" className="legal-doc__back-btn" onClick={goBack}>
              <Icon icon="ph:arrow-left" width={16} />
              Back
            </button>
            <Link to={fallback} className="legal-doc__home-btn">
              <Icon icon={dashboardIcon} width={16} />
              {dashboardLabel}
            </Link>
          </div>
        </div>
      </header>

      <div className="legal-doc__hero">
        <div className="legal-doc__hero-copy">
          <p className="legal-doc__eyebrow">
            <Icon icon={eyebrowIcon} width={14} />
            {eyebrow}
          </p>
          <h1 className="legal-doc__title">{title}</h1>
          {subtitle ? <p className="legal-doc__subtitle">{subtitle}</p> : null}
          {meta ? <p className="legal-doc__meta">{meta}</p> : null}
        </div>
        {heroAside ? <div className="legal-doc__hero-aside">{heroAside}</div> : null}
      </div>

      <div className="legal-doc__body">
        {!isArticle && (
          <aside className="legal-doc__sidebar">
            <div className="legal-doc__sidebar-card">
              <p className="legal-doc__sidebar-title">All policies</p>
              <nav className="legal-doc__sidebar-nav" aria-label="Platform policies">
                {PLATFORM_LEGAL_POLICY_LINKS.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`legal-doc__sidebar-link${
                      isActivePolicyLink(pathname, link.to) ? ' is-active' : ''
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>
          </aside>
        )}

        <div className="legal-doc__content">
          {children}

          {relatedLinks.length > 0 && (
            <div className="legal-doc__related">
              <p className="legal-doc__related-label">{isArticle ? 'Explore' : 'Related policies'}</p>
              <div className="legal-doc__related-links">
                {relatedLinks.map((link) => (
                  <Link key={link.to} to={link.to} className="legal-doc__related-link">
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <footer className="legal-doc__footer">
        © 2026 TutorHire · Rosario, Batangas
      </footer>
    </div>
  )
}

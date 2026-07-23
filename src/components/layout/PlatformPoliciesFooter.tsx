import { Link } from 'react-router-dom'
import {
  PRIVACY_POLICY_PATH,
  PRIVACY_POLICY_TITLE,
  TERMS_OF_SERVICE_PATH,
  TERMS_OF_SERVICE_TITLE,
} from '@/constants/platformLegal'
import {
  BOOKING_PAYMENT_TERMS_PATH,
  BOOKING_PAYMENT_TERMS_TITLE,
  PLATFORM_INFO_LINKS,
  PLATFORM_LEGAL_POLICY_LINKS,
} from '@/constants/platformPolicies'
import '@/styles/platform-policies.css'

interface PlatformPoliciesFooterProps {
  variant: 'dashboard' | 'public' | 'landing'
  helpPath?: string
  helpLabel?: string
  className?: string
}

const DASHBOARD_PRIMARY_PATHS = new Set([
  TERMS_OF_SERVICE_PATH,
  PRIVACY_POLICY_PATH,
  BOOKING_PAYMENT_TERMS_PATH,
])

export function PlatformPoliciesFooter({
  variant,
  helpPath,
  helpLabel = 'Help Center',
  className = '',
}: PlatformPoliciesFooterProps) {
  const policyLinks = PLATFORM_LEGAL_POLICY_LINKS
  const infoLinks = PLATFORM_INFO_LINKS.filter(
    (link) => variant === 'landing' || variant === 'public' || link.to !== '/tutor/verification/terms',
  )

  if (variant === 'dashboard') {
    const primary = policyLinks.filter((link) => DASHBOARD_PRIMARY_PATHS.has(link.to))
    const more = policyLinks.filter((link) => !DASHBOARD_PRIMARY_PATHS.has(link.to))

    return (
      <div className={`platform-policies-footer platform-policies-footer--dashboard ${className}`.trim()}>
        <details className="platform-policies-footer__details">
          <summary className="platform-policies-footer__summary">
            <span className="platform-policies-footer__heading">Policies</span>
            <nav className="platform-policies-footer__primary" aria-label="Primary policies">
              {primary.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="platform-policies-footer__link"
                  onClick={(e) => e.stopPropagation()}
                >
                  {link.label === TERMS_OF_SERVICE_TITLE
                    ? 'Terms'
                    : link.label === PRIVACY_POLICY_TITLE
                      ? 'Privacy'
                      : link.label === BOOKING_PAYMENT_TERMS_TITLE
                        ? 'Booking & payment'
                        : link.label}
                </Link>
              ))}
              {helpPath ? (
                <Link
                  to={helpPath}
                  className="platform-policies-footer__link"
                  onClick={(e) => e.stopPropagation()}
                >
                  {helpLabel === 'Help Center' ? 'Help' : helpLabel}
                </Link>
              ) : null}
            </nav>
            <span className="platform-policies-footer__more-label">
              More policies
              <span className="platform-policies-footer__chevron" aria-hidden>
                ▾
              </span>
            </span>
          </summary>
          <nav className="platform-policies-footer__more" aria-label="All platform policies">
            {more.map((link) => (
              <Link key={link.to} to={link.to} className="platform-policies-footer__link">
                {link.label}
              </Link>
            ))}
            {infoLinks.map((link) => (
              <Link key={link.to} to={link.to} className="platform-policies-footer__link">
                {link.label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    )
  }

  if (variant === 'landing') {
    return (
      <div className={`platform-policies-footer platform-policies-footer--landing ${className}`.trim()}>
        <div className="platform-policies-footer__landing-grid">
          <div>
            <p className="platform-policies-footer__heading">Policies</p>
            <nav className="platform-policies-footer__landing-list" aria-label="Platform policies">
              {policyLinks.map((link) => (
                <Link key={link.to} to={link.to} className="platform-policies-footer__landing-link">
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <div>
            <p className="platform-policies-footer__heading">Information</p>
            <nav className="platform-policies-footer__landing-list" aria-label="Platform information">
              {infoLinks.map((link) => (
                <Link key={link.to} to={link.to} className="platform-policies-footer__landing-link">
                  {link.label}
                </Link>
              ))}
              <Link to={TERMS_OF_SERVICE_PATH} className="platform-policies-footer__landing-link">
                {TERMS_OF_SERVICE_TITLE}
              </Link>
              <Link to={PRIVACY_POLICY_PATH} className="platform-policies-footer__landing-link">
                {PRIVACY_POLICY_TITLE}
              </Link>
              <Link to={BOOKING_PAYMENT_TERMS_PATH} className="platform-policies-footer__landing-link">
                How booking payments work
              </Link>
              <Link to="/register" className="platform-policies-footer__landing-link">
                Create an account
              </Link>
              <Link to="/login" className="platform-policies-footer__landing-link">
                Log in
              </Link>
            </nav>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`platform-policies-footer platform-policies-footer--public ${className}`.trim()}>
      <div className="platform-policies-footer__public-inner">
        <p className="platform-policies-footer__heading">Policies & information</p>
        <nav className="platform-policies-footer__public-grid" aria-label="Platform policies">
          {policyLinks.map((link) => (
            <Link key={link.to} to={link.to} className="platform-policies-footer__public-link">
              <span className="platform-policies-footer__public-link-label">{link.label}</span>
              {link.description ? (
                <span className="platform-policies-footer__public-link-desc">{link.description}</span>
              ) : null}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  )
}

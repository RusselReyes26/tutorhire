import { Link } from 'react-router-dom'
import { PlatformPoliciesFooter } from '@/components/layout/PlatformPoliciesFooter'
import { PlatformLegalFooterLinks } from '@/components/layout/PlatformLegalFooterLinks'

const footerLinkStyle = {
  fontSize: 11,
  color: 'var(--text-faint)',
  textDecoration: 'none' as const,
}

export function TutorFooter() {
  return (
    <footer className="tutor-dash-footer">
      <PlatformPoliciesFooter variant="dashboard" helpPath="/tutor/help" />
      <div className="tutor-dash-footer-bottom">
        <div style={{ fontSize: 11, color: 'var(--text-ghost)' }}>
          © 2026 TutorHire · Rosario, Batangas
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <PlatformLegalFooterLinks className="tutor-dash-footer-link" />
          <Link to="/tutor/help" style={footerLinkStyle}>
            Help
          </Link>
        </div>
      </div>
    </footer>
  )
}

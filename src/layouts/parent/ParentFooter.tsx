import { Link } from 'react-router-dom'
import { PlatformPoliciesFooter } from '@/components/layout/PlatformPoliciesFooter'
import { PlatformLegalFooterLinks } from '@/components/layout/PlatformLegalFooterLinks'

export function ParentFooter() {
  return (
    <footer className="parent-dash-footer">
      <PlatformPoliciesFooter variant="dashboard" helpPath="/parent/help" />
      <div className="parent-dash-footer-bottom">
        <div style={{ fontSize: 11, color: 'var(--text-ghost)' }}>
          © 2026 TutorHire · Rosario, Batangas
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <PlatformLegalFooterLinks
            className="parent-dash-footer-link"
          />
          <Link
            to="/parent/help"
            className="parent-dash-footer-link"
            style={{ fontSize: 11, color: 'var(--text-faint)', textDecoration: 'none' }}
          >
            Help
          </Link>
        </div>
      </div>
    </footer>
  )
}

import { Link } from 'react-router-dom'
import { PlatformPoliciesFooter } from '@/components/layout/PlatformPoliciesFooter'
import { PlatformLegalFooterLinks } from '@/components/layout/PlatformLegalFooterLinks'

export function StudentFooter() {
  return (
    <footer className="student-dash-footer">
      <PlatformPoliciesFooter variant="dashboard" helpPath="/student/help" />
      <div className="student-dash-footer-bottom">
        <div className="student-dash-footer-text">
          © 2026 TutorHire · Rosario, Batangas
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <PlatformLegalFooterLinks className="student-dash-footer-link" />
          <Link to="/student/help" className="student-dash-footer-link">
            Help
          </Link>
        </div>
      </div>
    </footer>
  )
}

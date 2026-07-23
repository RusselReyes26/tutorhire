import { PlatformPoliciesFooter } from '@/components/layout/PlatformPoliciesFooter'

export function AdminFooter() {
  return (
    <footer className="admin-dash-footer">
      <PlatformPoliciesFooter variant="dashboard" />
      <div className="admin-dash-footer-bottom">
        <div style={{ fontSize: 11, color: 'var(--text-ghost)' }}>
          © 2026 TutorHire · Rosario, Batangas
        </div>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <a
            href="mailto:tutorhiresupport@gmail.com"
            style={{ fontSize: 11, color: 'var(--text-faint)', textDecoration: 'none' }}
          >
            tutorhiresupport@gmail.com
          </a>
        </div>
      </div>
    </footer>
  )
}

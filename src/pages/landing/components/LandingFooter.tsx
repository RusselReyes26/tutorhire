import { Link } from 'react-router-dom'
import { PlatformPoliciesFooter } from '@/components/layout/PlatformPoliciesFooter'
import { tutorhireBarLogo } from '@/assets'

export function LandingFooter() {
  return (
    <footer className="landing-footer">
      <div className="landing-footer__inner">
        <div>
          <Link to="/" className="landing-footer__logo">
            <img
              src={tutorhireBarLogo}
              alt="TutorHire — Learn Today, Lead Tomorrow"
              className="landing-footer__logo-img"
            />
          </Link>
          <p className="landing-footer__tagline">Empowering Education Through Technology</p>
          <p className="landing-footer__tagline" style={{ marginTop: '0.5rem', opacity: 0.85 }}>
            Rosario, Batangas
          </p>
        </div>

        <div className="landing-footer__stats">
          <div>
            <p className="landing-footer__stat-value">Local</p>
            <p className="landing-footer__stat-label">Rosario tutors</p>
          </div>
          <div>
            <p className="landing-footer__stat-value">GCash</p>
            <p className="landing-footer__stat-label">Payment flow</p>
          </div>
          <div>
            <p className="landing-footer__stat-value">Verified</p>
            <p className="landing-footer__stat-label">Tutor review</p>
          </div>
        </div>
      </div>

      <PlatformPoliciesFooter variant="landing" />

      <p className="landing-footer__copy">
        &copy; {new Date().getFullYear()} TutorHire. All rights reserved.
      </p>
    </footer>
  )
}

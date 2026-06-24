import { Link } from 'react-router-dom'
import { tutorhireBarLogo } from '@/assets'

export function LandingFooter() {
  return (
    <footer className="landing-footer">
      <div className="landing-footer__inner">
        <div>
          <Link to="/" className="landing-nav__logo">
            <img
              src={tutorhireBarLogo}
              alt="TutorHire — Learn Today, Lead Tomorrow"
              className="landing-nav__logo-img landing-nav__logo-img--footer"
            />
          </Link>
          <p className="landing-footer__tagline">Empowering Education Through Technology</p>
        </div>

        <div className="landing-footer__stats">
          <div>
            <p className="landing-footer__stat-value">500+</p>
            <p className="landing-footer__stat-label">Tutors</p>
          </div>
          <div>
            <p className="landing-footer__stat-value">5,000+</p>
            <p className="landing-footer__stat-label">Students</p>
          </div>
          <div>
            <p className="landing-footer__stat-value">25,000+</p>
            <p className="landing-footer__stat-label">Lessons</p>
          </div>
        </div>

        <div className="landing-footer__social">
          <a href="#" aria-label="Facebook"><i className="fa-brands fa-facebook-f" /></a>
          <a href="#" aria-label="Twitter"><i className="fa-brands fa-x-twitter" /></a>
          <a href="#" aria-label="Instagram"><i className="fa-brands fa-instagram" /></a>
          <a href="#" aria-label="LinkedIn"><i className="fa-brands fa-linkedin-in" /></a>
        </div>
      </div>

      <p className="landing-footer__copy">
        &copy; {new Date().getFullYear()} TutorHire. All rights reserved.
      </p>
    </footer>
  )
}

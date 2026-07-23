import { useState } from 'react'
import { Link } from 'react-router-dom'
import { tutorhireBarLogo } from '@/assets'
import { LANDING_NAV_LINKS } from '../landingNavLinks'

interface LandingNavProps {
  visible: boolean
}

function scrollToSection(sectionId: string) {
  document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function LandingNav({ visible }: LandingNavProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  const handleNavClick = (sectionId: string) => {
    scrollToSection(sectionId)
    setMenuOpen(false)
  }

  return (
    <nav className={`landing-nav ${visible ? 'landing-nav--visible' : ''}`} aria-label="Main navigation">
      <div className="landing-nav__inner">
        <Link to="/" className="landing-nav__logo" onClick={() => setMenuOpen(false)}>
          <img
            src={tutorhireBarLogo}
            alt="TutorHire — Learn Today, Lead Tomorrow"
            className="landing-nav__logo-img landing-nav__logo-img--bar"
          />
        </Link>

        <div className="landing-nav__links" role="menubar" aria-label="Page sections">
          {LANDING_NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className="landing-nav__link"
              role="menuitem"
              onClick={(e) => {
                e.preventDefault()
                handleNavClick(link.id)
              }}
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="landing-nav__actions">
          <Link to="/login" className="landing-btn landing-btn--ghost" onClick={() => setMenuOpen(false)}>
            Log in
          </Link>
          <Link to="/register" className="landing-btn landing-btn--primary" onClick={() => setMenuOpen(false)}>
            Get Started
          </Link>
        </div>

        <button
          type="button"
          className="landing-nav__toggle"
          aria-expanded={menuOpen}
          aria-controls="landing-nav-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <i className={`fa-solid ${menuOpen ? 'fa-xmark' : 'fa-bars'}`} aria-hidden="true" />
        </button>
      </div>

      <div
        id="landing-nav-menu"
        className={`landing-nav__mobile ${menuOpen ? 'landing-nav__mobile--open' : ''}`}
        hidden={!menuOpen}
      >
        <div className="landing-nav__mobile-links">
          {LANDING_NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className="landing-nav__mobile-link"
              onClick={(e) => {
                e.preventDefault()
                handleNavClick(link.id)
              }}
            >
              {link.label}
            </a>
          ))}
        </div>
        <div className="landing-nav__mobile-actions">
          <Link to="/login" className="landing-btn landing-btn--ghost landing-btn--block" onClick={() => setMenuOpen(false)}>
            Log in
          </Link>
          <Link to="/register" className="landing-btn landing-btn--primary landing-btn--block" onClick={() => setMenuOpen(false)}>
            Get Started
          </Link>
        </div>
      </div>
    </nav>
  )
}

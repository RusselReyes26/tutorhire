import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useRef } from 'react'
import { tutorhireBarLogo } from '@/assets'

interface LandingNavProps {
  visible: boolean
}

export function LandingNav({ visible }: LandingNavProps) {
  const logoRef = useRef<HTMLAnchorElement>(null)

  const handleLogoClick = () => {
    gsap.to(logoRef.current, {
      rotation: 360,
      duration: 0.8,
      ease: 'power2.out',
    })
  }

  return (
    <nav className={`landing-nav ${visible ? 'landing-nav--visible' : ''}`} aria-label="Main navigation">
      <Link to="/" className="landing-nav__logo" ref={logoRef} onClick={handleLogoClick}>
        <img
          src={tutorhireBarLogo}
          alt="TutorHire — Learn Today, Lead Tomorrow"
          className="landing-nav__logo-img"
        />
      </Link>
      <div className="landing-nav__actions">
        <Link to="/login" className="landing-btn landing-btn--ghost">
          Log in
        </Link>
        <Link to="/register" className="landing-btn landing-btn--primary">
          Get Started
        </Link>
      </div>
    </nav>
  )
}

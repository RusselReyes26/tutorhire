import { EnterPlatformButton, GlowButton } from './GlowButton'

export function HeroSection() {
  return (
    <section className="landing-hero" aria-labelledby="hero-heading">
      <div className="landing-hero__content">
        <p className="landing-section__label">
          <i className="fa-solid fa-sparkles" aria-hidden="true" />
          Next-Generation Learning
        </p>
        <h1 id="hero-heading" className="landing-hero__heading">
          Empowering Every Student Through Personalized Learning
        </h1>
        <p className="landing-hero__sub">
          TutorHire connects students with trusted tutors through a smart and engaging
          learning platform designed for academic success.
        </p>
        <div className="landing-hero__actions">
          <EnterPlatformButton />
          <GlowButton to="/register" variant="ghost">
            <i className="fa-solid fa-play" aria-hidden="true" /> Watch Demo
          </GlowButton>
        </div>
      </div>

      <div className="landing-hero__scene" aria-hidden="true">
        <div className="landing-hero__ray" />
        <div className="landing-hero__holo">
          <div className="landing-hero__tutor" />
        </div>
        <div className="landing-hero__student" />
        <div className="landing-hero__desk" />

        <div className="landing-hero__book landing-hero__book--1" style={{ top: '50%', left: '50%' }}>
          <i className="fa-solid fa-book" />
        </div>
        <div className="landing-hero__book landing-hero__book--2" style={{ top: '50%', left: '50%' }}>
          <i className="fa-solid fa-flask" />
        </div>
        <div className="landing-hero__book landing-hero__book--3" style={{ top: '50%', left: '50%' }}>
          <i className="fa-solid fa-calculator" />
        </div>

        <span className="landing-hero__badge landing-hero__badge--1">🏆 Top Scholar</span>
        <span className="landing-hero__badge landing-hero__badge--2">⭐ 5.0 Rating</span>
        <span className="landing-hero__badge landing-hero__badge--3">📈 +22% Growth</span>
      </div>
    </section>
  )
}

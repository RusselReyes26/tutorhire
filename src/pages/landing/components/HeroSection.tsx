import { EnterPlatformButton } from './GlowButton'
import { HeroLogoShowcase } from './HeroLogoShowcase'

export function HeroSection() {
  return (
    <section className="landing-hero" aria-labelledby="hero-heading">
      <div className="landing-hero__content">
        <h1 id="hero-heading" className="landing-hero__heading">
          Empowering Every Student Through Personalized Learning
        </h1>
        <p className="landing-hero__sub">
          TutorHire connects students with trusted tutors through a smart and engaging
          learning platform designed for academic success.
        </p>
        <div className="landing-hero__actions">
          <EnterPlatformButton size="lg" />
        </div>
      </div>

      <HeroLogoShowcase />
    </section>
  )
}

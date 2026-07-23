import { EnterPlatformButton, GlowButton } from './GlowButton'

export function CTASection() {
  return (
    <section className="landing-section" data-aos="zoom-in" aria-labelledby="cta-heading">
      <div className="landing-cta landing-glass">
        <div className="landing-cta__glow" aria-hidden="true" />
        <div className="landing-cta__content">
          <h2 id="cta-heading" className="landing-cta__title landing-display">
            Start Your Learning Journey Today
          </h2>
          <p className="landing-cta__subtitle">
            Unlock personalized education and connect with expert tutors in just a few clicks.
          </p>
          <div className="landing-cta__actions">
            <EnterPlatformButton
              label={
                <>
                  <i className="fa-solid fa-rocket" aria-hidden="true" /> ENTER TUTORHIRE
                </>
              }
              size="lg"
              pulse
            />
            <GlowButton to="/register" variant="ghost" size="lg">
              <i className="fa-solid fa-book-open" aria-hidden="true" /> START LEARNING
            </GlowButton>
          </div>
        </div>
      </div>
    </section>
  )
}

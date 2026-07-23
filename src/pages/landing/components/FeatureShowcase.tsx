import { FEATURES } from '../landingData'

export function FeatureShowcase() {
  return (
    <section id="landing-features" className="landing-section" data-aos="fade-up" aria-labelledby="features-heading">
      <p className="landing-section__label">
        <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
        Platform Features
      </p>
      <h2 id="features-heading" className="landing-section__title landing-display">
        Futuristic Feature Showcase
      </h2>
      <p className="landing-section__subtitle">
        Everything you need for a world-class tutoring experience, built for the future.
      </p>

      <div className="landing-features__grid">
        {FEATURES.map((feature) => (
          <article key={feature.title} className="landing-feature-card landing-glass landing-glass--hover">
            <span className="landing-feature-card__icon" aria-hidden="true">
              <i className={`fa-solid ${feature.icon}`} />
            </span>
            <h3 className="landing-feature-card__title">{feature.title}</h3>
            <p className="landing-feature-card__desc">{feature.desc}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

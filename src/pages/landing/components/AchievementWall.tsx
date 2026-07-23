import { VALUE_HIGHLIGHTS } from '../landingData'

function HighlightCard({ title, desc, icon }: (typeof VALUE_HIGHLIGHTS)[number]) {
  return (
    <div className="landing-achievement landing-glass landing-glass--hover">
      <span className="landing-achievement__badge" aria-hidden="true">
        <i className="fa-solid fa-medal" />
      </span>
      <i className={`fa-solid ${icon}`} style={{ fontSize: '1.5rem', color: '#fbbf24', marginBottom: '0.75rem' }} aria-hidden="true" />
      <p className="landing-achievement__value" style={{ fontSize: '1.25rem' }}>{title}</p>
      <p className="landing-achievement__label">{desc}</p>
    </div>
  )
}

export function AchievementWall() {
  return (
    <section className="landing-section" data-aos="fade-up" aria-labelledby="achievements-heading">
      <p className="landing-section__label">
        <i className="fa-solid fa-trophy" aria-hidden="true" />
        Core Capabilities
      </p>
      <h2 id="achievements-heading" className="landing-section__title landing-display">
        Everything in One Place
      </h2>
      <p className="landing-section__subtitle">
        Verification, bookings, assignments, messaging, and admin tools — designed for a real tutoring workflow.
      </p>

      <div className="landing-achievements__grid">
        {VALUE_HIGHLIGHTS.map((item) => (
          <HighlightCard key={item.title} {...item} />
        ))}
      </div>
    </section>
  )
}

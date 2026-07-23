import { IMPACT_STATS } from '../landingData'

function StatCard({ headline, detail, label, icon, backText }: (typeof IMPACT_STATS)[number]) {
  return (
    <div className="landing-stat-card landing-glass">
      <div className="landing-stat-card__inner">
        <div className="landing-stat-card__front">
          <i className={`fa-solid ${icon} landing-stat-card__icon`} aria-hidden="true" />
          <p className="landing-stat-card__value">
            {headline}
            {detail ? <span className="landing-stat-card__value-detail">{detail}</span> : null}
          </p>
          <p className="landing-stat-card__label">{label}</p>
        </div>
        <div className="landing-stat-card__back">
          <p className="landing-stat-card__back-text">{backText}</p>
        </div>
      </div>
    </div>
  )
}

export function ImpactSection() {
  return (
    <section id="landing-overview" className="landing-section" data-aos="fade-up" aria-labelledby="impact-heading">
      <div style={{ textAlign: 'center' }}>
        <p className="landing-section__label" style={{ margin: '0 auto 1rem' }}>
          <i className="fa-solid fa-chart-line" aria-hidden="true" />
          Platform Overview
        </p>
        <h2 id="impact-heading" className="landing-section__title landing-display">
          Built for Rosario Learners
        </h2>
        <p className="landing-section__subtitle" style={{ margin: '0.75rem auto 0', textAlign: 'center' }}>
          A tutoring platform connecting students, parents, and verified tutors in Rosario, Batangas.
        </p>
      </div>
      <div className="landing-impact__grid">
        {IMPACT_STATS.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>
    </section>
  )
}

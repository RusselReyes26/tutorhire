import { IMPACT_STATS } from '../landingData'
import { useCountUp } from '../hooks/useCountUp'

function StatCard({ value, suffix, label, icon }: (typeof IMPACT_STATS)[number]) {
  const { ref, formatted } = useCountUp({ end: value, suffix, duration: 2500 })

  return (
    <div className="landing-stat-card landing-glass landing-glass--hover" ref={ref}>
      <div className="landing-stat-card__inner">
        <div className="landing-stat-card__front">
          <i className={`fa-solid ${icon} landing-stat-card__icon`} aria-hidden="true" />
          <p className="landing-stat-card__value">{formatted}</p>
          <p className="landing-stat-card__label">{label}</p>
        </div>
        <div className="landing-stat-card__back landing-glass">
          Trusted by thousands of learners achieving their academic goals every day.
        </div>
      </div>
    </div>
  )
}

export function ImpactSection() {
  return (
    <section className="landing-section" data-aos="fade-up" aria-labelledby="impact-heading">
      <div style={{ textAlign: 'center' }}>
        <p className="landing-section__label" style={{ margin: '0 auto 1rem' }}>
          <i className="fa-solid fa-chart-line" aria-hidden="true" />
          Platform Impact
        </p>
        <h2 id="impact-heading" className="landing-section__title landing-display">
          Trusted By Future Achievers
        </h2>
      </div>
      <div className="landing-impact__grid">
        {IMPACT_STATS.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>
    </section>
  )
}

import { ACHIEVEMENTS } from '../landingData'
import { useCountUp } from '../hooks/useCountUp'

function AchievementCard({ value, suffix, label, icon }: (typeof ACHIEVEMENTS)[number]) {
  const { ref, formatted } = useCountUp({ end: value, suffix, duration: 2200 })

  return (
    <div className="landing-achievement landing-glass landing-glass--hover" ref={ref}>
      <span className="landing-achievement__badge" aria-hidden="true">🏅</span>
      <i className={`fa-solid ${icon}`} style={{ fontSize: '1.5rem', color: '#fbbf24', marginBottom: '0.75rem' }} aria-hidden="true" />
      <p className="landing-achievement__value">{formatted}</p>
      <p className="landing-achievement__label">{label}</p>
    </div>
  )
}

export function AchievementWall() {
  return (
    <section className="landing-section" data-aos="fade-up" aria-labelledby="achievements-heading">
      <p className="landing-section__label">
        <i className="fa-solid fa-trophy" aria-hidden="true" />
        Success Stories
      </p>
      <h2 id="achievements-heading" className="landing-section__title landing-display">
        Achievement Wall
      </h2>
      <p className="landing-section__subtitle">
        Real results from real learners — grades improved, goals reached, futures unlocked.
      </p>

      <div className="landing-achievements__grid">
        {ACHIEVEMENTS.map((item) => (
          <AchievementCard key={item.label} {...item} />
        ))}
      </div>
    </section>
  )
}

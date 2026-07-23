import { TIMELINE_STEPS } from '../landingData'

export function TimelineSection() {
  return (
    <section id="landing-how-it-works" className="landing-section" data-aos="fade-up" aria-labelledby="timeline-heading">
      <p className="landing-section__label">
        <i className="fa-solid fa-route" aria-hidden="true" />
        Your Journey
      </p>
      <h2 id="timeline-heading" className="landing-section__title landing-display">
        Learning Journey Timeline
      </h2>
      <p className="landing-section__subtitle">
        From registration to success — every step designed for seamless learning.
      </p>

      <div className="landing-timeline" role="list">
        {TIMELINE_STEPS.map((step) => (
          <div key={step.id} className="landing-timeline__step" role="listitem">
            <div className="landing-timeline__icon-wrap">
              <i className={`fa-solid ${step.icon}`} aria-hidden="true" />
            </div>
            <p className="landing-timeline__title">{step.title}</p>
            <p className="landing-timeline__desc">{step.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

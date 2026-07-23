import { PLATFORM_HIGHLIGHTS } from '../landingData'

export function LiveUsersSection() {
  return (
    <section className="landing-section" data-aos="fade-up" aria-labelledby="highlights-heading">
      <div className="landing-live landing-glass">
        <div className="landing-live__header">
          <h2 id="highlights-heading" className="landing-display" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
            What TutorHire Offers
          </h2>
        </div>

        <div className="landing-live__grid">
          {PLATFORM_HIGHLIGHTS.map((item) => (
            <div key={item.title} className="landing-live__metric landing-glass">
              <p style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }} aria-hidden="true">
                <i className={`fa-solid ${item.icon}`} />
              </p>
              <p className="landing-live__metric-value" style={{ fontSize: '1.125rem' }}>
                {item.title}
              </p>
              <p className="landing-live__metric-label">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

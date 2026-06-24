const BAR_HEIGHTS = [40, 65, 45, 80, 55, 90, 70, 85, 60, 95, 75, 88]

export function DashboardPreview() {
  return (
    <section className="landing-section" data-aos="fade-up" aria-labelledby="dashboard-heading">
      <p className="landing-section__label">
        <i className="fa-solid fa-gauge-high" aria-hidden="true" />
        Live Preview
      </p>
      <h2 id="dashboard-heading" className="landing-section__title landing-display">
        Your Learning Command Center
      </h2>
      <p className="landing-section__subtitle">
        A powerful dashboard that puts lessons, progress, and achievements at your fingertips.
      </p>

      <div className="landing-dashboard">
        <div className="landing-dashboard__mockup landing-glass">
          <div className="landing-dashboard__header">
            <div>
              <p style={{ fontWeight: 700, fontSize: '1.125rem' }}>Student Dashboard</p>
              <p style={{ fontSize: '0.8125rem', color: 'var(--landing-muted)' }}>Welcome back, Maria!</p>
            </div>
            <span className="landing-section__label" style={{ margin: 0 }}>
              <span className="landing-live__dot" style={{ width: 8, height: 8 }} />
              Online
            </span>
          </div>

          <div className="landing-dashboard__grid">
            <div className="landing-dashboard__card landing-glass landing-glass--hover">
              <p className="landing-dashboard__card-title">Today&apos;s Lessons</p>
              <p className="landing-dashboard__card-value">3</p>
              <div className="landing-dashboard__session">
                <div className="landing-dashboard__avatar">AC</div>
                <div>
                  <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>Algebra II</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--landing-muted)' }}>2:00 PM today</p>
                </div>
              </div>
            </div>

            <div className="landing-dashboard__card landing-glass landing-glass--hover">
              <p className="landing-dashboard__card-title">Upcoming Session</p>
              <div className="landing-dashboard__session" style={{ marginTop: '0.75rem' }}>
                <div className="landing-dashboard__avatar">DR</div>
                <div>
                  <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>Dr. Reyes — Chemistry</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--landing-muted)' }}>Tomorrow, 4:30 PM</p>
                </div>
              </div>
            </div>

            <div className="landing-dashboard__card landing-glass landing-glass--hover">
              <p className="landing-dashboard__card-title">Progress</p>
              <p className="landing-dashboard__card-value">87%</p>
              <div style={{ marginTop: '0.5rem', height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.1)' }}>
                <div style={{ width: '87%', height: '100%', borderRadius: 999, background: 'linear-gradient(90deg, #2e87f5, #5eb0ff)' }} />
              </div>
            </div>

            <div className="landing-dashboard__card landing-glass landing-glass--hover">
              <p className="landing-dashboard__card-title">Achievements</p>
              <p style={{ fontSize: '1.5rem', marginTop: '0.5rem' }}>🏅 🎯 ⭐ 🏆</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--landing-muted)', marginTop: '0.5rem' }}>12 badges earned</p>
            </div>

            <div className="landing-dashboard__card landing-glass landing-glass--hover">
              <p className="landing-dashboard__card-title">Tutor Rating</p>
              <div className="landing-dashboard__stars" style={{ fontSize: '1.25rem', marginTop: '0.5rem' }}>
                <i className="fa-solid fa-star" /> <i className="fa-solid fa-star" /> <i className="fa-solid fa-star" /> <i className="fa-solid fa-star" /> <i className="fa-solid fa-star" />
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--landing-muted)', marginTop: '0.25rem' }}>Based on 24 sessions</p>
            </div>

            <div className="landing-dashboard__card landing-glass landing-glass--hover landing-dashboard__card--wide">
              <p className="landing-dashboard__card-title">Weekly Learning Statistics</p>
              <div className="landing-dashboard__chart">
                {BAR_HEIGHTS.map((h, i) => (
                  <div
                    key={i}
                    className="landing-dashboard__bar"
                    style={{ height: `${h}%`, animationDelay: `${i * 0.08}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

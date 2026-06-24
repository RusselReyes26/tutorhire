import { useEffect, useState } from 'react'
import { LIVE_METRICS } from '../landingData'

export function LiveUsersSection() {
  const [metrics, setMetrics] = useState<number[]>(LIVE_METRICS.map((m) => m.value))

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics((prev) =>
        prev.map((v, i) => {
          const delta = Math.floor(Math.random() * 5) - 2
          const base = LIVE_METRICS[i].value
          return Math.max(base - 20, Math.min(base + 30, v + delta))
        }),
      )
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  return (
    <section className="landing-section" data-aos="fade-up" aria-labelledby="live-heading">
      <div className="landing-live landing-glass">
        <div className="landing-live__header">
          <span className="landing-live__dot" aria-hidden="true" />
          <h2 id="live-heading" className="landing-display" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
            Live Platform Activity
          </h2>
        </div>

        <div className="landing-live__grid">
          {LIVE_METRICS.map((metric, i) => (
            <div key={metric.label} className="landing-live__metric landing-glass">
              <p style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }} aria-hidden="true">
                {i === 0 ? '🟢' : i === 1 ? '👨‍🏫' : i === 2 ? '👨‍🎓' : '📹'}
              </p>
              <p className="landing-live__metric-value">{metrics[i].toLocaleString()}</p>
              <p className="landing-live__metric-label">{metric.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

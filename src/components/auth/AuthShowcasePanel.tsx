import { Icon } from '@iconify/react'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { RISING_BUBBLES, RISING_DOTS } from '@/components/auth/authParticles'
import { AuthTestimonialRotator } from '@/components/auth/AuthTestimonialRotator'
import { Logo } from '@/components/ui/Logo'
import { useAnimatedCounter } from '@/hooks/useAnimatedCounter'

export function AuthShowcasePanel() {
  const statRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const [statsActive, setStatsActive] = useState(false)

  const tutors = useAnimatedCounter(120, statsActive, { suffix: '+' })
  const sessions = useAnimatedCounter(2400, statsActive, { suffix: '+' })
  const subjects = useAnimatedCounter(18, statsActive)
  const rating = useAnimatedCounter(4.9, statsActive, { suffix: '★', decimals: 1 })

  useEffect(() => {
    const node = statRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStatsActive(true)
          observer.disconnect()
        }
      },
      { threshold: 0.3 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const panel = panelRef.current
    if (!panel || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    function onMove(event: MouseEvent) {
      if (!panel) return
      const rect = panel.getBoundingClientRect()
      const x = (event.clientX - rect.left) / rect.width - 0.5
      const y = (event.clientY - rect.top) / rect.height - 0.5

      panel.querySelectorAll<HTMLElement>('.auth-geo-shape').forEach((shape, index) => {
        const factor = (index + 1) * 12
        shape.style.transform = `translate(${x * factor}px, ${y * factor}px)`
      })

      panel.querySelectorAll<HTMLElement>('.auth-orb').forEach((orb, index) => {
        const factor = (index + 1) * 8
        orb.style.transform = `translate(${x * factor}px, ${y * factor}px)`
      })
    }

    panel.addEventListener('mousemove', onMove)
    return () => panel.removeEventListener('mousemove', onMove)
  }, [])

  return (
    <aside ref={panelRef} className="auth-left-panel" aria-label="TutorHire highlights">
      <div className="auth-grid-pattern" aria-hidden />
      <div className="auth-orb auth-orb--1" aria-hidden />
      <div className="auth-orb auth-orb--2" aria-hidden />
      <div className="auth-orb auth-orb--3" aria-hidden />
      <div className="auth-geo-shape auth-geo-ring" aria-hidden />
      <div className="auth-geo-shape auth-geo-diamond" aria-hidden />
      <div className="auth-geo-shape auth-geo-square" aria-hidden />

      <div className="auth-dot-cluster auth-dot-cluster--1" aria-hidden>
        {Array.from({ length: 15 }).map((_, i) => (
          <span key={i} />
        ))}
      </div>
      <div className="auth-dot-cluster auth-dot-cluster--2" aria-hidden>
        {Array.from({ length: 15 }).map((_, i) => (
          <span key={i} />
        ))}
      </div>

      <svg className="auth-diag-lines" viewBox="0 0 400 800" preserveAspectRatio="none" aria-hidden>
        <line x1="0" y1="200" x2="400" y2="0" />
        <line x1="0" y1="300" x2="400" y2="100" />
        <line x1="0" y1="400" x2="400" y2="200" />
        <line x1="0" y1="500" x2="400" y2="300" />
        <line x1="0" y1="600" x2="400" y2="400" />
        <line x1="0" y1="700" x2="400" y2="500" />
        <line x1="0" y1="800" x2="400" y2="600" />
      </svg>

      <div className="auth-left-floaters" aria-hidden>
        {RISING_BUBBLES.map((bubble) => (
          <div
            key={`bubble-${bubble.id}`}
            className="auth-bubble"
            style={
              {
                left: bubble.left,
                top: bubble.top,
                width: bubble.size,
                height: bubble.size,
                '--bubble-delay': bubble.delay,
                '--bubble-duration': bubble.duration,
                '--bubble-rise': `${bubble.rise}px`,
              } as CSSProperties
            }
          />
        ))}

        {RISING_DOTS.map((dot) => (
          <div
            key={`dot-${dot.id}`}
            className="auth-particle"
            style={
              {
                left: dot.left,
                top: dot.top,
                '--particle-delay': dot.delay,
                '--particle-duration': dot.duration,
                '--particle-size': `${dot.size}px`,
                '--particle-peak': dot.peak,
                '--particle-rise': `${dot.rise}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="auth-left-shell">
        <div className="auth-brand-row">
          <Logo to="/" size="lg" variant="icon" />
          <p className="auth-brand-tagline">
            Connect with verified tutors in Rosario. Book sessions, join live classes, and learn on your schedule.
          </p>
        </div>

        <div ref={statRef} className="auth-left-section">
          <div className="auth-stat-grid">
          <div className="auth-stat-card">
            <div className="auth-stat-value" style={{ color: 'var(--auth-accent-soft)' }}>
              {tutors}
            </div>
            <div className="auth-stat-label">Verified tutors</div>
          </div>
          <div className="auth-stat-card">
            <div className="auth-stat-value" style={{ color: 'var(--auth-highlight)' }}>
              {sessions}
            </div>
            <div className="auth-stat-label">Sessions booked</div>
          </div>
          <div className="auth-stat-card">
            <div className="auth-stat-value">{subjects}</div>
            <div className="auth-stat-label">Subjects covered</div>
          </div>
          <div className="auth-stat-card">
            <div className="auth-stat-value" style={{ color: 'var(--auth-accent-soft)' }}>
              {rating}
            </div>
            <div className="auth-stat-label">Average rating</div>
          </div>
          </div>
        </div>

        <div className="auth-left-section auth-left-section--bottom">
          <AuthTestimonialRotator />

        <div className="auth-tag-pills">
          <span className="auth-tag-pill auth-tag-pill--accent">
            <Icon icon="ph:seal-check" width={12} />
            Verified tutors
          </span>
          <span className="auth-tag-pill auth-tag-pill--highlight">
            <Icon icon="ph:calendar-check" width={12} />
            Easy booking
          </span>
          <span className="auth-tag-pill auth-tag-pill--muted">
            <Icon icon="ph:map-pin" width={12} />
            Rosario local
          </span>
        </div>
        </div>
      </div>
    </aside>
  )
}

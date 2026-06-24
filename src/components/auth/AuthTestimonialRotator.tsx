import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { AUTH_TESTIMONIALS } from '@/components/auth/authTestimonials'

const ROTATE_MS = 9000
const FADE_MS = 700

export function AuthTestimonialRotator() {
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(true)
  const [motionOk, setMotionOk] = useState(true)
  const indexRef = useRef(index)
  const review = AUTH_TESTIMONIALS[index]

  useEffect(() => {
    indexRef.current = index
  }, [index])

  useEffect(() => {
    setMotionOk(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])

  useEffect(() => {
    if (!motionOk) return

    let fadeTimer: ReturnType<typeof window.setTimeout> | undefined

    const timer = window.setInterval(() => {
      setVisible(false)
      fadeTimer = window.setTimeout(() => {
        const next = (indexRef.current + 1) % AUTH_TESTIMONIALS.length
        setIndex(next)
        setVisible(true)
      }, FADE_MS)
    }, ROTATE_MS)

    return () => {
      window.clearInterval(timer)
      if (fadeTimer) window.clearTimeout(fadeTimer)
    }
  }, [motionOk])

  return (
    <div className="auth-testimonial">
      <div
        className={`auth-testimonial-content${visible ? ' is-visible' : ' is-hidden'}`}
        aria-live="polite"
      >
        <div className="auth-testimonial-stars" aria-label={`${review.stars} out of 5 stars`}>
          {Array.from({ length: 5 }).map((_, starIndex) => (
            <Icon
              key={starIndex}
              icon={starIndex < review.stars ? 'ph:star-fill' : 'ph:star'}
              width={14}
              style={{
                color: starIndex < review.stars ? 'var(--auth-highlight)' : 'var(--auth-fg-muted)',
                opacity: starIndex < review.stars ? 1 : 0.35,
              }}
            />
          ))}
        </div>

        <p className="auth-testimonial-quote">&ldquo;{review.quote}&rdquo;</p>
        <div className="auth-testimonial-author">
          <div className="auth-testimonial-avatar">{review.initials}</div>
          <div>
            <div className="auth-testimonial-name">{review.name}</div>
            <div className="auth-testimonial-role">{review.role}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { tutorhireLogo } from '@/assets'

interface CinematicIntroProps {
  onComplete: () => void
  skip?: boolean
}

const INTRO_MAX_MS = 5500

export function CinematicIntro({ onComplete, skip = false }: CinematicIntroProps) {
  const [done, setDone] = useState(skip)
  const introRef = useRef<HTMLDivElement>(null)
  const logoRef = useRef<HTMLDivElement>(null)
  const welcomeRef = useRef<HTMLParagraphElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const taglineRef = useRef<HTMLParagraphElement>(null)
  const finishedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)

  onCompleteRef.current = onComplete

  const finishIntro = () => {
    if (finishedRef.current) return
    finishedRef.current = true
    setDone(true)
    onCompleteRef.current()
  }

  useEffect(() => {
    if (skip) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      finishIntro()
      return
    }

    const failsafe = window.setTimeout(finishIntro, INTRO_MAX_MS)

    const ctx = gsap.context(() => {
      const logo = logoRef.current
      const welcome = welcomeRef.current
      const title = titleRef.current
      const tagline = taglineRef.current
      const intro = introRef.current

      if (!logo || !welcome || !title || !tagline || !intro) {
        finishIntro()
        return
      }

      gsap.set([welcome, title, tagline], { opacity: 0, y: 20 })
      gsap.set(title, { y: 30 })
      gsap.set(logo, { scale: 1, opacity: 1 })

      const tl = gsap.timeline({
        onComplete: () => {
          window.setTimeout(finishIntro, 400)
        },
      })

      tl.fromTo(logo, { scale: 0.35, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.8, ease: 'back.out(1.7)' })
        .to(welcome, { opacity: 1, y: 0, duration: 0.4 }, '+=0.3')
        .to(title, { opacity: 1, y: 0, duration: 0.6 }, '+=0.2')
        .to(tagline, { opacity: 1, y: 0, duration: 0.5 }, '+=0.3')
        .to(intro, { opacity: 0, duration: 0.8, delay: 1.2 })
    }, introRef)

    return () => {
      window.clearTimeout(failsafe)
      ctx.revert()
    }
  }, [skip])

  const handleSkip = () => {
    finishIntro()
  }

  if (skip) return null

  const handleLogoClick = () => {
    gsap.to(logoRef.current, {
      rotation: 360,
      scale: 1.12,
      duration: 0.6,
      ease: 'back.out(1.7)',
      yoyo: true,
      repeat: 1,
    })
  }

  return (
    <div
      ref={introRef}
      className={`landing-intro ${done ? 'landing-intro--done' : ''}`}
      aria-hidden={done}
      onClick={handleSkip}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          handleSkip()
        }
      }}
      role="button"
      tabIndex={done ? -1 : 0}
      aria-label="Skip intro"
    >
      <div className="landing-intro__particles" aria-hidden="true">
        {Array.from({ length: 20 }).map((_, i) => (
          <span
            key={i}
            className="landing-intro__particle"
            style={{
              left: `${(i * 17) % 100}%`,
              top: `${(i * 23) % 100}%`,
              animation: `float-icon ${3 + (i % 4)}s ease-in-out infinite`,
              animationDelay: `${(i % 5) * 0.4}s`,
            }}
          />
        ))}
      </div>

      <div className="landing-intro__logo-wrap">
        <div className="landing-intro__ring" aria-hidden="true" />
        <div className="landing-intro__ring landing-intro__ring--2" aria-hidden="true" />
        <div
          ref={logoRef}
          className="landing-intro__logo"
          onClick={(e) => {
            e.stopPropagation()
            handleLogoClick()
          }}
          role="img"
          aria-label="TutorHire logo"
        >
          <img src={tutorhireLogo} alt="" loading="eager" decoding="async" />
        </div>
      </div>

      <div className="landing-intro__text">
        <p ref={welcomeRef} className="landing-intro__welcome">Welcome to</p>
        <h1 ref={titleRef} className="landing-intro__title">TUTORHIRE</h1>
        <p ref={taglineRef} className="landing-intro__tagline">
          Learn Today, Lead Tomorrow
        </p>
      </div>
    </div>
  )
}

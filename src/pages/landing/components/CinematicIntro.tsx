import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { tutorhireLogo } from '@/assets'

interface CinematicIntroProps {
  onComplete: () => void
}

export function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const [done, setDone] = useState(false)
  const introRef = useRef<HTMLDivElement>(null)
  const logoRef = useRef<HTMLDivElement>(null)
  const welcomeRef = useRef<HTMLParagraphElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const taglineRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setDone(true)
      onComplete()
      return
    }

    const tl = gsap.timeline({
      onComplete: () => {
        setTimeout(() => {
          setDone(true)
          onComplete()
        }, 400)
      },
    })

    tl.from(logoRef.current, { scale: 0, opacity: 0, duration: 0.8, ease: 'back.out(1.7)' })
      .to(welcomeRef.current, { opacity: 1, duration: 0.4 }, '+=0.3')
      .from(welcomeRef.current, { y: 20, duration: 0.4 }, '<')
      .to(titleRef.current, { opacity: 1, duration: 0.6 }, '+=0.2')
      .from(titleRef.current, { y: 30, duration: 0.6 }, '<')
      .to(taglineRef.current, { opacity: 1, duration: 0.5 }, '+=0.3')
      .from(taglineRef.current, { y: 20, duration: 0.5 }, '<')
      .to(introRef.current, { opacity: 0, duration: 0.8, delay: 1.2 })

    return () => { tl.kill() }
  }, [onComplete])

  const handleLogoClick = () => {
    gsap.to(logoRef.current, {
      rotation: 360,
      scale: 1.15,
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
    >
      <div className="landing-intro__particles" aria-hidden="true">
        {Array.from({ length: 20 }).map((_, i) => (
          <span
            key={i}
            className="landing-intro__particle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animation: `float-icon ${3 + Math.random() * 4}s ease-in-out infinite`,
              animationDelay: `${Math.random() * 2}s`,
              opacity: 0.6,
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
          onClick={handleLogoClick}
          role="img"
          aria-label="TutorHire logo"
        >
          <img src={tutorhireLogo} alt="" />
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

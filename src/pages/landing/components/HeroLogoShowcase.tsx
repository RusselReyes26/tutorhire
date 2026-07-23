import { useRef } from 'react'
import gsap from 'gsap'
import { tutorhireLogo } from '@/assets'

export function HeroLogoShowcase() {
  const logoRef = useRef<HTMLButtonElement>(null)
  const ringPulseRef1 = useRef<HTMLDivElement>(null)
  const ringPulseRef2 = useRef<HTMLDivElement>(null)

  const handleClick = () => {
    const logo = logoRef.current
    if (!logo) return

    gsap.killTweensOf(logo)
    gsap
      .timeline()
      .to(logo, {
        rotation: '+=360',
        scale: 1.12,
        duration: 0.6,
        ease: 'back.out(1.7)',
      })
      .to(logo, {
        scale: 1,
        duration: 0.28,
        ease: 'power2.out',
      })

    for (const ref of [ringPulseRef1, ringPulseRef2]) {
      const ring = ref.current
      if (!ring) continue

      gsap.killTweensOf(ring)
      gsap.fromTo(
        ring,
        { scale: 1 },
        { scale: 1.07, duration: 0.32, ease: 'power2.out', yoyo: true, repeat: 1 },
      )
    }
  }

  return (
    <div className="landing-hero__scene">
      <div className="landing-hero__logo-glow" aria-hidden="true" />

      <div className="landing-hero__logo-wrap">
        <div className="landing-hero__ring-orbit landing-hero__ring-orbit--1" aria-hidden="true">
          <div ref={ringPulseRef1} className="landing-hero__ring-body landing-hero__ring-body--1" />
        </div>
        <div className="landing-hero__ring-orbit landing-hero__ring-orbit--2" aria-hidden="true">
          <div ref={ringPulseRef2} className="landing-hero__ring-body landing-hero__ring-body--2" />
        </div>

        <button
          ref={logoRef}
          type="button"
          className="landing-hero__logo"
          onClick={handleClick}
          aria-label="TutorHire logo"
        >
          <img src={tutorhireLogo} alt="" />
        </button>
      </div>
    </div>
  )
}

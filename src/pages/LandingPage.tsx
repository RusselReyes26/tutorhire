import { useCallback, useEffect, useState } from 'react'
import AOS from 'aos'
import 'aos/dist/aos.css'

import './landing/landing.css'

import { useMouseParallax } from './landing/hooks/useMouseParallax'
import { BackgroundEffects } from './landing/components/BackgroundEffects'
import { ParticleCanvas } from './landing/components/ParticleCanvas'
import { DigitalGlobe } from './landing/components/DigitalGlobe'
import { CinematicIntro } from './landing/components/CinematicIntro'
import { LandingNav } from './landing/components/LandingNav'
import { HeroSection } from './landing/components/HeroSection'
import { DashboardPreview } from './landing/components/DashboardPreview'
import { ImpactSection } from './landing/components/ImpactSection'
import { TimelineSection } from './landing/components/TimelineSection'
import { FeatureShowcase } from './landing/components/FeatureShowcase'
import { LiveUsersSection } from './landing/components/LiveUsersSection'
import { TestimonialsSection } from './landing/components/TestimonialsSection'
import { AchievementWall } from './landing/components/AchievementWall'
import { CTASection } from './landing/components/CTASection'
import { LandingFooter } from './landing/components/LandingFooter'

export function LandingPage() {
  const [introComplete, setIntroComplete] = useState(false)
  const containerRef = useMouseParallax(0.015)

  const handleIntroComplete = useCallback(() => {
    setIntroComplete(true)
    setTimeout(() => AOS.refresh(), 100)
  }, [])

  useEffect(() => {
    AOS.init({
      duration: 800,
      easing: 'ease-out-cubic',
      once: true,
      offset: 80,
      disable: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    })
  }, [])

  return (
    <div ref={containerRef} className="landing-page">
      <CinematicIntro onComplete={handleIntroComplete} skip={introComplete} />

      <BackgroundEffects />
      <ParticleCanvas />
      <DigitalGlobe />

      <LandingNav visible={introComplete} />

      <main>
        <HeroSection />
        <DashboardPreview />
        <ImpactSection />
        <TimelineSection />
        <FeatureShowcase />
        <LiveUsersSection />
        <TestimonialsSection />
        <AchievementWall />
        <CTASection />
      </main>

      <LandingFooter />
    </div>
  )
}

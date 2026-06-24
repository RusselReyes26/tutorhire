import { FLOATING_ICONS } from '../landingData'

const POSITIONS = [
  { top: '8%', left: '5%' },
  { top: '15%', right: '12%' },
  { top: '35%', left: '3%' },
  { top: '55%', right: '8%' },
  { top: '70%', left: '10%' },
  { top: '85%', right: '15%' },
  { top: '25%', left: '85%' },
  { top: '45%', right: '3%' },
  { top: '60%', left: '92%' },
  { top: '78%', left: '80%' },
]

export function BackgroundEffects() {
  return (
    <>
      <div className="landing-aurora" aria-hidden="true">
        <div className="landing-aurora__blob landing-aurora__blob--1" />
        <div className="landing-aurora__blob landing-aurora__blob--2" />
        <div className="landing-aurora__blob landing-aurora__blob--3" />
      </div>

      {FLOATING_ICONS.map((icon, i) => (
        <div
          key={icon}
          className="landing-float-icon"
          style={{
            ...POSITIONS[i],
            animationDelay: `${i * 0.5}s`,
          }}
          aria-hidden="true"
        >
          <i className={`fa-solid ${icon}`} />
        </div>
      ))}
    </>
  )
}

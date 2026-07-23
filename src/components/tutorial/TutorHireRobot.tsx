import { useRef } from 'react'
import { useRobotHeadTrack } from '@/hooks/useRobotHeadTrack'
import '@/styles/tutorhire-robot.css'

interface TutorHireRobotProps {
  className?: string
  trackHead?: boolean
}

export function TutorHireRobot({ className = '', trackHead = true }: TutorHireRobotProps) {
  const robotRef = useRef<HTMLSpanElement>(null)
  useRobotHeadTrack(robotRef, trackHead)

  return (
    <span
      ref={robotRef}
      className={`tutorhire-robot tutorhire-robot-hero tutorhire-robot--welcome ${className}`.trim()}
      aria-hidden
    >
      <span className="tutorhire-robot-head">
        <span className="tutorhire-robot-hub tutorhire-robot-hub-left" />
        <span className="tutorhire-robot-hub tutorhire-robot-hub-right" />
        <span className="tutorhire-robot-fin tutorhire-robot-fin-left" />
        <span className="tutorhire-robot-fin tutorhire-robot-fin-right" />
        <span className="tutorhire-robot-crown" />
        <span className="tutorhire-robot-core" />
        <span className="tutorhire-robot-visor" />
        <span className="tutorhire-robot-eye" />
        <span className="tutorhire-robot-eye" />
        <span className="tutorhire-robot-mouth" />
      </span>
      <span className="tutorhire-robot-float-glow" aria-hidden />
    </span>
  )
}

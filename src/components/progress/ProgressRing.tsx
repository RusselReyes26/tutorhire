import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react'

interface ProgressRingProps {
  percent: number
  size?: number
  strokeWidth?: number
  color?: string
  gradient?: boolean
  gradientColors?: [string, string]
  delay?: number
  label?: ReactNode
  className?: string
  /** Soft continuous shimmer / glow motion after fill settles */
  living?: boolean
}

export function ProgressRing({
  percent,
  size = 160,
  strokeWidth = 10,
  color = '#06b6d4',
  gradient = false,
  gradientColors = ['#06b6d4', '#8b5cf6'],
  delay = 500,
  label,
  className = '',
  living = true,
}: ProgressRingProps) {
  const uid = useId().replace(/:/g, '')
  const gradId = `pr-grad-${uid}`
  const clamped = Math.min(100, Math.max(0, percent))
  const radius = (size - strokeWidth) / 2 - 4
  const cx = size / 2
  const cy = size / 2
  const circumference = 2 * Math.PI * radius
  const targetOffset = circumference - (clamped / 100) * circumference
  const [offset, setOffset] = useState(circumference)
  const [settled, setSettled] = useState(false)
  const from = gradient ? gradientColors[0] : color
  const to = gradient ? gradientColors[1] : color
  const stroke = gradient ? `url(#${gradId})` : color

  useEffect(() => {
    setSettled(false)
    setOffset(circumference)
    const fillTimer = window.setTimeout(() => setOffset(targetOffset), delay)
    const settleTimer = window.setTimeout(() => setSettled(true), delay + 1600)
    return () => {
      window.clearTimeout(fillTimer)
      window.clearTimeout(settleTimer)
    }
  }, [circumference, targetOffset, delay])

  return (
    <div
      className={[
        'progress-ring-container',
        living ? 'progress-ring--living' : 'progress-ring--crisp',
        settled && clamped > 0 ? 'is-settled' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          ['--ring-accent' as string]: from,
          ['--ring-accent-2' as string]: to,
        } as CSSProperties
      }
    >
      <svg
        className="progress-ring-svg"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={from}>
              {living && (
                <animate
                  attributeName="stop-color"
                  values={`${from};${to};${from}`}
                  dur="4s"
                  repeatCount="indefinite"
                />
              )}
            </stop>
            <stop offset="100%" stopColor={to}>
              {living && (
                <animate
                  attributeName="stop-color"
                  values={`${to};${from};${to}`}
                  dur="4s"
                  repeatCount="indefinite"
                />
              )}
            </stop>
            {living && (
              <animateTransform
                attributeName="gradientTransform"
                type="rotate"
                from="0 0.5 0.5"
                to="360 0.5 0.5"
                dur="6s"
                repeatCount="indefinite"
              />
            )}
          </linearGradient>
        </defs>

        {living && (
          <circle
            className="progress-ring-halo"
            cx={cx}
            cy={cy}
            r={radius}
            strokeWidth={strokeWidth + 10}
            stroke={from}
          />
        )}

        <circle
          className="progress-ring-track"
          cx={cx}
          cy={cy}
          r={radius}
          strokeWidth={strokeWidth}
          stroke={from}
        />

        <circle
          className="progress-ring-fill"
          cx={cx}
          cy={cy}
          r={radius}
          strokeWidth={strokeWidth}
          stroke={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />

        {living && clamped > 0 && (
          <circle
            className="progress-ring-tip"
            cx={cx}
            cy={cy}
            r={radius}
            strokeWidth={strokeWidth + 2}
            stroke={to}
            strokeDasharray={`0.01 ${circumference}`}
            strokeDashoffset={offset}
          />
        )}
      </svg>
      {label && <div className="progress-ring-label">{label}</div>}
    </div>
  )
}

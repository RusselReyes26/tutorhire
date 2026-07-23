import { useEffect, useId, useState, type ReactNode } from 'react'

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
}: ProgressRingProps) {
  const gradId = useId().replace(/:/g, '')
  const radius = (size - strokeWidth) / 2 - 4
  const cx = size / 2
  const cy = size / 2
  const circumference = 2 * Math.PI * radius
  const targetOffset = circumference - (percent / 100) * circumference
  const [offset, setOffset] = useState(circumference)

  useEffect(() => {
    const t = setTimeout(() => setOffset(targetOffset), delay)
    return () => clearTimeout(t)
  }, [targetOffset, delay])

  return (
    <div className={`progress-ring-container ${className}`.trim()}>
      <svg className="progress-ring-svg" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          className="progress-ring-track"
          cx={cx}
          cy={cy}
          r={radius}
          strokeWidth={strokeWidth}
        />
        <circle
          className="progress-ring-fill"
          cx={cx}
          cy={cy}
          r={radius}
          strokeWidth={strokeWidth}
          stroke={gradient ? `url(#${gradId})` : color}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
        {gradient && (
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradientColors[0]} />
              <stop offset="100%" stopColor={gradientColors[1]} />
            </linearGradient>
          </defs>
        )}
      </svg>
      {label && <div className="progress-ring-label">{label}</div>}
    </div>
  )
}

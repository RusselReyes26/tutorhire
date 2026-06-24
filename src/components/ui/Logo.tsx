import { Link } from 'react-router-dom'
import { tutorhireBarLogo, tutorhireLogo } from '@/assets'

interface LogoProps {
  to?: string
  size?: 'sm' | 'md' | 'lg'
  variant?: 'bar' | 'icon'
  /** @deprecated Use variant="bar" on dark backgrounds; bar logo includes its own styling */
  light?: boolean
}

const ICON_SIZES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
} as const

const BAR_HEIGHTS = {
  sm: 'h-8',
  md: 'h-10',
  lg: 'h-12',
} as const

export function Logo({ to = '/', size = 'md', variant = 'bar' }: LogoProps) {
  const content =
    variant === 'icon' ? (
      <img
        src={tutorhireLogo}
        alt="TutorHire"
        className={`${ICON_SIZES[size]} object-contain`}
      />
    ) : (
      <img
        src={tutorhireBarLogo}
        alt="TutorHire — Learn Today, Lead Tomorrow"
        className={`${BAR_HEIGHTS[size]} w-auto object-contain`}
      />
    )

  if (to) {
    return (
      <Link to={to} className="inline-block shrink-0">
        {content}
      </Link>
    )
  }

  return content
}

export { tutorhireLogo, tutorhireBarLogo }

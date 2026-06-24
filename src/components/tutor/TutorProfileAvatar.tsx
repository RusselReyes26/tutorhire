import type { CSSProperties } from 'react'
import type { TutorProfile } from '@/types/tutor'
import { getTutorAvatarUrl } from '@/utils/tutorProfilePhoto'

interface TutorProfileAvatarProps {
  tutor: Pick<TutorProfile, 'profilePhotoUrl' | 'gender'>
  className?: string
  style?: CSSProperties
  alt?: string
}

export function TutorProfileAvatar({ tutor, className, style, alt = '' }: TutorProfileAvatarProps) {
  return (
    <img
      src={getTutorAvatarUrl(tutor)}
      alt={alt}
      className={className}
      style={style}
    />
  )
}

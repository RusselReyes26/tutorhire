import { useAuth } from '@/context/AuthContext'
import type { UiVariant } from '@/types/ui'

export function useUiVariant(): UiVariant {
  const { profile } = useAuth()
  if (profile?.role === 'student') return 'student'
  if (profile?.role === 'tutor') return 'tutor'
  if (profile?.role === 'parent') return 'parent'
  if (profile?.role === 'admin') return 'admin'
  return 'default'
}

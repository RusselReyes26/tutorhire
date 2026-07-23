import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

function dashboardPathForRole(role: string | undefined): string {
  switch (role) {
    case 'student':
      return '/student'
    case 'parent':
      return '/parent'
    case 'tutor':
      return '/tutor'
    case 'admin':
      return '/admin'
    default:
      return '/'
  }
}

export function useLegalBack() {
  const navigate = useNavigate()
  const { profile } = useAuth()

  const fallback = dashboardPathForRole(profile?.role)

  const goBack = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1)
      return
    }
    navigate(fallback)
  }, [navigate, fallback])

  return { goBack, fallback }
}

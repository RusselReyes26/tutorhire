import { Navigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

/** Send unknown paths to the right home instead of the public landing page. */
export function CatchAllRedirect() {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-500">Loading...</p>
      </div>
    )
  }

  if (user && profile) {
    return <Navigate to={`/${profile.role}`} replace />
  }

  return <Navigate to="/" replace />
}

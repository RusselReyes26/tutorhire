import type { UserRole } from '@/types'

/** Allow only in-app relative paths (blocks open redirects). */
export function sanitizeRedirectPath(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null

  const path = raw.trim()
  if (!path.startsWith('/')) return null
  if (path.startsWith('//')) return null
  if (path.includes('://')) return null
  if (path === '/' || path.startsWith('/login') || path.startsWith('/register')) return null

  return path
}

export function buildLoginPath(redirectTo: string): string {
  const safe = sanitizeRedirectPath(redirectTo)
  if (!safe) return '/login'
  return `/login?redirect=${encodeURIComponent(safe)}`
}

export function authPathWithRedirect(
  basePath: '/login' | '/register',
  redirectParam: string | null | undefined,
): string {
  const safe = sanitizeRedirectPath(redirectParam)
  if (!safe) return basePath
  return `${basePath}?redirect=${encodeURIComponent(safe)}`
}

export function resolvePostAuthPath(
  role: UserRole,
  redirectParam: string | null | undefined,
): string {
  return sanitizeRedirectPath(redirectParam) ?? `/${role}`
}

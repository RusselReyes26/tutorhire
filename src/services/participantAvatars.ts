import { getStudentProfile } from '@/services/students'
import { getTutorProfile } from '@/services/tutors'
import { getUserProfile } from '@/services/users'

const cache = new Map<string, string | null>()

export async function fetchParticipantAvatarUrl(
  uid: string,
  role: string,
): Promise<string | null> {
  const cacheKey = `${role}:${uid}`
  if (cache.has(cacheKey)) return cache.get(cacheKey) ?? null

  let url: string | null = null

  if (role === 'tutor') {
    url = (await getTutorProfile(uid))?.profilePhotoUrl ?? null
  } else if (role === 'student') {
    url = (await getStudentProfile(uid))?.avatarUrl ?? null
  } else if (role === 'parent') {
    url = (await getUserProfile(uid))?.photoURL ?? null
  }

  cache.set(cacheKey, url)
  return url
}

export function clearParticipantAvatarCache(uid?: string): void {
  if (!uid) {
    cache.clear()
    return
  }
  for (const key of cache.keys()) {
    if (key.endsWith(`:${uid}`)) cache.delete(key)
  }
}

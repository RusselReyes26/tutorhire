/** In-app profile / workspace deep links shared across roles. */

import type { UserRole } from '@/types'

export function tutorPublicProfilePath(tutorId: string): string {
  return `/tutors/${encodeURIComponent(tutorId)}`
}

export function tutorStudentWorkspacePath(studentId: string): string {
  return `/tutor/students?student=${encodeURIComponent(studentId)}`
}

export function parentChildWorkspacePath(studentId: string): string {
  return `/parent/children?student=${encodeURIComponent(studentId)}`
}

/** Best profile/workspace URL for a peer, or null if none applies. */
export function workplacePeerProfilePath(
  viewerRole: UserRole | string,
  peerRole: string,
  peerId: string,
): string | null {
  if (!peerId) return null
  if (peerRole === 'tutor') return tutorPublicProfilePath(peerId)
  if (peerRole === 'student' && viewerRole === 'tutor') return tutorStudentWorkspacePath(peerId)
  if (peerRole === 'student' && viewerRole === 'parent') return parentChildWorkspacePath(peerId)
  return null
}

import { getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { DEMO_ANNOUNCEMENT_ID, DEMO_LIVE_APPOINTMENT_ID } from './demoDefenseConstants'

/**
 * Keeps the defense video session looking like it is happening now.
 * Join still works without this (demoJoinAnytime), but dates stay current.
 */
export async function refreshDemoDefenseData(): Promise<{
  liveSession: boolean
  announcement: boolean
}> {
  const db = getFirestore()
  const now = new Date()
  const scheduledAt = new Date(now.getTime() - 8 * 60 * 1000).toISOString()
  const updatedAt = now.toISOString()

  const liveRef = db.doc(`appointments/${DEMO_LIVE_APPOINTMENT_ID}`)
  const liveSnap = await liveRef.get()
  let liveSession = false
  if (liveSnap.exists) {
    await liveRef.update({
      scheduledAt,
      status: 'confirmed',
      paymentStatus: 'paid',
      demoJoinAnytime: true,
      videoSessionClosedAt: null,
      videoSessionClosedBy: null,
      updatedAt,
    })
    liveSession = true
  }

  const announcementRef = db.doc(`platformAnnouncements/${DEMO_ANNOUNCEMENT_ID}`)
  const announcementSnap = await announcementRef.get()
  let announcement = false
  if (announcementSnap.exists) {
    await announcementRef.update({ createdAt: updatedAt })
    announcement = true
  }

  if (liveSession || announcement) {
    logger.info('Refreshed TutorHire defense demo data', { liveSession, announcement })
  }

  return { liveSession, announcement }
}

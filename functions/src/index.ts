import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { logger } from 'firebase-functions'
import { deleteUserFirestoreData } from './deleteUserData'
import { resetPlatformData } from './resetPlatformData'
import {
  runExpireUnpaidAppointments,
  runPaymentReminders,
  runSessionReminders,
} from './appointmentAutomation'
import { resendApiKey } from './email'

initializeApp()

/**
 * Scheduled automation (payment expiry, reminders, session alerts) runs via
 * GitHub Actions — see .github/workflows/appointment-automation.yml
 * Blaze / Cloud Scheduler is not required.
 */

/** Manual trigger for admins / debugging (requires signed-in admin). */
export const runAppointmentAutomationNow = onCall(
  { region: 'asia-southeast1', secrets: [resendApiKey] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'You must be signed in.')
    }

    const callerSnap = await getFirestore().doc(`users/${request.auth.uid}`).get()
    if (!callerSnap.exists || callerSnap.data()?.role !== 'admin') {
      throw new HttpsError('permission-denied', 'Admin access required.')
    }

    const [expired, paymentReminders, sessionReminders] = await Promise.all([
      runExpireUnpaidAppointments(),
      runPaymentReminders(),
      runSessionReminders(),
    ])

    logger.info('Manual appointment automation run', {
      expired,
      paymentReminders,
      sessionReminders,
    })

    return { expired, paymentReminders, sessionReminders }
  },
)

export const adminDeleteUser = onCall({ region: 'asia-southeast1' }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in.')
  }

  const callerUid = request.auth.uid
  const targetUid = request.data?.targetUid

  if (typeof targetUid !== 'string' || !targetUid.trim()) {
    throw new HttpsError('invalid-argument', 'A valid targetUid is required.')
  }

  const db = getFirestore()
  const callerSnap = await db.doc(`users/${callerUid}`).get()
  if (!callerSnap.exists || callerSnap.data()?.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Admin access required.')
  }

  const targetSnap = await db.doc(`users/${targetUid}`).get()
  if (!targetSnap.exists) {
    throw new HttpsError('not-found', 'User not found.')
  }

  const targetRole = targetSnap.data()?.role
  if (targetRole === 'admin') {
    throw new HttpsError('permission-denied', 'Admin accounts cannot be deleted.')
  }

  if (targetRole !== 'student' && targetRole !== 'parent' && targetRole !== 'tutor') {
    throw new HttpsError('failed-precondition', 'This account cannot be deleted.')
  }

  await deleteUserFirestoreData(targetUid, targetRole)

  try {
    await getAuth().deleteUser(targetUid)
  } catch (err: unknown) {
    const code = (err as { code?: string }).code
    if (code !== 'auth/user-not-found') {
      throw new HttpsError('internal', 'Account data was removed but sign-in could not be deleted.')
    }
  }

  return { success: true }
})

export const adminResetPlatformData = onCall({ region: 'asia-southeast1' }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in.')
  }

  const confirm = request.data?.confirm === true
  if (!confirm) {
    throw new HttpsError('invalid-argument', 'Pass { confirm: true } to run a full platform reset.')
  }

  const db = getFirestore()
  const callerSnap = await db.doc(`users/${request.auth.uid}`).get()
  if (!callerSnap.exists || callerSnap.data()?.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Admin access required.')
  }

  const wipeCloudinary = request.data?.wipeCloudinary !== false

  logger.warn('Admin platform reset started', { adminUid: request.auth.uid, wipeCloudinary })

  const result = await resetPlatformData({
    wipeCloudinary,
    cloudinaryPrefix: 'tutorhire/',
    wipeFirebaseStorage: true,
  })

  logger.warn('Admin platform reset completed', result)

  return result
})

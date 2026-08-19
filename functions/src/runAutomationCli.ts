/**
 * Run appointment automation from CI (GitHub Actions) or locally.
 * Does not require Blaze — no Cloud Scheduler needed.
 *
 * Env: FIREBASE_SERVICE_ACCOUNT_JSON — full service account JSON string
 */
import { cert, initializeApp } from 'firebase-admin/app'
import {
  runExpireUnpaidAppointments,
  runPaymentReminders,
  runSessionReminders,
} from './appointmentAutomation'
import { refreshDemoDefenseData } from './refreshDemoDefense'

function initFirebaseAdmin(): void {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()
  if (!raw) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is required.')
  }

  const serviceAccount = JSON.parse(raw) as {
    project_id: string
    client_email: string
    private_key: string
  }

  initializeApp({
    credential: cert({
      projectId: serviceAccount.project_id,
      clientEmail: serviceAccount.client_email,
      privateKey: serviceAccount.private_key,
    }),
    projectId: serviceAccount.project_id,
  })
}

async function main(): Promise<void> {
  initFirebaseAdmin()

  const [expired, paymentReminders, sessionReminders, demo] = await Promise.all([
    runExpireUnpaidAppointments(),
    runPaymentReminders(),
    runSessionReminders(),
    refreshDemoDefenseData(),
  ])

  console.log(
    JSON.stringify({
      ok: true,
      expired,
      paymentReminders,
      sessionReminders,
      demo,
      at: new Date().toISOString(),
    }),
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from '@/services/firebase'
import type { OnlineStatus } from '@/utils/onlineStatus'

const PRESENCE_COLLECTION = 'presence'
const HEARTBEAT_MS = 45_000
const STALE_MS = 90_000

interface PresenceRecord {
  state: OnlineStatus
  lastSeen: string
}

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapPresence(data: Record<string, unknown> | undefined): PresenceRecord | null {
  if (!data) return null
  const state = data.state
  if (state !== 'online' && state !== 'away' && state !== 'offline') return null
  return {
    state,
    lastSeen: toIsoString(data.lastSeen),
  }
}

export function resolvePresenceStatus(record: PresenceRecord | null): OnlineStatus {
  if (!record) return 'offline'
  const age = Date.now() - new Date(record.lastSeen).getTime()
  if (age > STALE_MS) return 'offline'
  if (record.state === 'online') return 'online'
  if (record.state === 'away') return 'away'
  return 'offline'
}

export async function writePresence(uid: string, state: OnlineStatus): Promise<void> {
  if (!isFirebaseConfigured) return
  await setDoc(
    doc(db, PRESENCE_COLLECTION, uid),
    {
      state,
      lastSeen: serverTimestamp(),
    },
    { merge: true },
  )
}

export function subscribeToUserPresence(
  uid: string,
  onChange: (status: OnlineStatus) => void,
): () => void {
  if (!isFirebaseConfigured) {
    onChange('offline')
    return () => {}
  }

  return onSnapshot(
    doc(db, PRESENCE_COLLECTION, uid),
    (snapshot) => {
      const record = snapshot.exists() ? mapPresence(snapshot.data()) : null
      onChange(resolvePresenceStatus(record))
    },
    () => onChange('offline'),
  )
}

/** Maintains this user's presence while the app is open. */
export function startPresenceSession(uid: string): () => void {
  if (!isFirebaseConfigured) return () => {}

  let disposed = false
  let heartbeatId: number | undefined

  async function pulse(state: OnlineStatus) {
    if (disposed) return
    try {
      await writePresence(uid, state)
    } catch {
      /* network blips — next heartbeat retries */
    }
  }

  function handleVisibility() {
    void pulse(document.hidden ? 'away' : 'online')
  }

  void pulse('online')
  heartbeatId = window.setInterval(() => {
    if (!document.hidden) void pulse('online')
  }, HEARTBEAT_MS)

  document.addEventListener('visibilitychange', handleVisibility)

  return () => {
    disposed = true
    if (heartbeatId !== undefined) window.clearInterval(heartbeatId)
    document.removeEventListener('visibilitychange', handleVisibility)
    void pulse('offline')
  }
}

export async function clearPresence(uid: string): Promise<void> {
  await writePresence(uid, 'offline')
}

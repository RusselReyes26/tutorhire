import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import type { AdminAuditEvent, CreateAdminAuditEventInput } from '@/types/adminAuditEvent'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapAdminAuditEvent(id: string, data: Record<string, unknown>): AdminAuditEvent {
  return {
    id,
    action: (data.action as string) ?? '',
    actionLabel: (data.actionLabel as string) ?? '',
    actionCategory: (data.actionCategory as AdminAuditEvent['actionCategory']) ?? 'content',
    severity: (data.severity as AdminAuditEvent['severity']) ?? 'medium',
    target: (data.target as string) ?? '',
    detail: (data.detail as string) ?? '',
    referenceId: (data.referenceId as string) ?? '',
    adminId: (data.adminId as string) ?? '',
    occurredAt: toIsoString(data.occurredAt),
  }
}

/** Durable admin actions that cannot be reconstructed after the source doc is gone (e.g. deletes). */
export async function recordAdminAuditEvent(input: CreateAdminAuditEventInput): Promise<string> {
  const ref = await addDoc(collection(db, 'adminAuditEvents'), {
    action: input.action,
    actionLabel: input.actionLabel,
    actionCategory: input.actionCategory,
    severity: input.severity,
    target: input.target.slice(0, 200),
    detail: input.detail.slice(0, 1000),
    referenceId: input.referenceId.slice(0, 120),
    adminId: input.adminId,
    occurredAt: input.occurredAt ? new Date(input.occurredAt) : serverTimestamp(),
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function listAdminAuditEvents(max = 300): Promise<AdminAuditEvent[]> {
  const snapshot = await getDocs(
    query(collection(db, 'adminAuditEvents'), orderBy('occurredAt', 'desc'), limit(max)),
  )
  return snapshot.docs.map((docSnap) => mapAdminAuditEvent(docSnap.id, docSnap.data()))
}

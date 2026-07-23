export type AdminAuditEventCategory = 'tutor' | 'parent' | 'content' | 'payment' | 'account'
export type AdminAuditEventSeverity = 'high' | 'medium' | 'low'

export interface AdminAuditEvent {
  id: string
  action: string
  actionLabel: string
  actionCategory: AdminAuditEventCategory
  severity: AdminAuditEventSeverity
  target: string
  detail: string
  referenceId: string
  adminId: string
  occurredAt: string
}

export type CreateAdminAuditEventInput = Omit<AdminAuditEvent, 'id' | 'occurredAt'> & {
  occurredAt?: string
}

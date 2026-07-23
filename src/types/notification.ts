export type NotificationType =
  | 'session_reminder'
  | 'payment_reminder'
  | 'booking_cancelled'
  | 'booking_confirmed'
  | 'booking_pending'
  | 'booking_declined'
  | 'assignment_due'
  | 'assignment_submitted'
  | 'assignment_graded'
  | 'message_received'
  | 'session_request'
  | 'report_resolved'
  | 'system'

export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  body: string
  read: boolean
  createdAt: string
  link?: string
}

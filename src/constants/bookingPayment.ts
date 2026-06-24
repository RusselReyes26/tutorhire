export const BOOKING_DEPOSIT_AMOUNT = 200
export const BOOKING_PAYMENT_DUE_HOURS = 24

export const BOOKING_PAYMENT_METHODS = ['GCash', 'Maya'] as const

export const BOOKING_PAYMENT_TERMS_SUMMARY = [
  'Online sessions require full payment via GCash or Maya before the tutor can confirm.',
  'Home-based sessions require a ₱200 deposit within 24 hours; the remaining balance is paid in person when the tutor arrives.',
  'If payment is not submitted within 24 hours of the booking request, the appointment is automatically cancelled.',
  'If the tutor does not show up, the deposit may be refunded by a TutorHire administrator.',
  'If the student does not show up, the deposit is kept by the tutor.',
  'For home sessions, the student address is only shared with the tutor after deposit payment or booking confirmation.',
] as const

export const BOOKING_CANCELLATION_POLICY = {
  paymentTimeoutHours: BOOKING_PAYMENT_DUE_HOURS,
  paymentTimeoutLabel: 'No payment within 24 hours → booking auto-cancelled',
  tutorNoShow: 'Tutor no-show → deposit refunded (admin marks refund)',
  studentNoShow: 'Student no-show → deposit kept by tutor',
  homeAddress:
    'Home address is shown only after deposit payment is submitted or the booking is confirmed',
} as const

export const VERIFICATION_FEE = 399

export const VERIFICATION_PAYMENT_INSTRUCTIONS = {
  methods: ['GCash', 'Maya', 'Bank transfer'],
  accountName: 'TutorHire',
  gcashNumber: import.meta.env.VITE_VERIFICATION_GCASH_NUMBER ?? '09XX XXX XXXX',
  note: 'Use your registered name as the payment reference when possible.',
}

export const RESUBMIT_WINDOW_DAYS = 30

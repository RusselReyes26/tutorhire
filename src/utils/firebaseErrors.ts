import { FirebaseError } from 'firebase/app'

export const BOOKING_PERMISSION_DENIED_MESSAGE =
  "We couldn't complete your booking. Hard-refresh the page (Ctrl+Shift+R), confirm your date of birth is saved in Settings, then try again. Parent linking is only required if you are 14 or under."

export function getFirebaseErrorMessage(
  error: unknown,
  options?: { context?: 'booking' },
): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/email-already-in-use':
        return 'This email is already registered. Try logging in instead.'
      case 'auth/invalid-email':
        return 'Please enter a valid email address.'
      case 'auth/weak-password':
        return 'Password must be at least 6 characters.'
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password.'
      case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
      case 'auth/api-key-not-valid':
        return 'Invalid Firebase API key. Copy a fresh key from Firebase → Project settings → Your apps → Config, update .env, then restart npm run dev.'
      case 'auth/too-many-requests':
        return 'Too many attempts. Wait a moment and try again.'
      case 'auth/operation-not-allowed':
        return 'Password reset is not enabled for this project. Enable Email/Password in Firebase Authentication.'
      case 'auth/requires-recent-login':
        return 'For security, sign out, sign in again, then retry account deletion.'
      case 'permission-denied':
        if (options?.context === 'booking') return BOOKING_PERMISSION_DENIED_MESSAGE
        return "You don't have permission to complete this action."
      case 'unavailable':
        return 'Firebase is temporarily unavailable. Try again in a moment.'
      default:
        return error.message || 'Something went wrong. Please try again.'
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Something went wrong. Please try again.'
}

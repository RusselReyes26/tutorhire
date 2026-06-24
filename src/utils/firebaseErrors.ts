import { FirebaseError } from 'firebase/app'

export function getFirebaseErrorMessage(error: unknown): string {
  if (!(error instanceof FirebaseError)) {
    return 'Something went wrong. Please try again.'
  }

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
      return 'Firestore blocked the request. Check your database security rules.'
    case 'unavailable':
      return 'Firebase is temporarily unavailable. Try again in a moment.'
    default:
      return error.message || 'Something went wrong. Please try again.'
  }
}

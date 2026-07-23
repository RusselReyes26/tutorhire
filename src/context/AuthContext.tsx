import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { auth, isFirebaseConfigured } from '@/services/firebase'
import { clearPresence } from '@/services/presence'
import { ensureStudentProfile } from '@/services/students'
import { ensureTutorProfileRecord } from '@/services/tutors'
import { PLATFORM_LEGAL_VERSION } from '@/constants/platformLegal'
import { createUserProfile, getUserProfile, touchLastLogin } from '@/services/users'
import type { AppUser, UserRole } from '@/types'
import { validateTutorBirthdateForRegistration } from '@/utils/studentSafety'

export interface StudentSignUpDetails {
  birthdate: string
  parentConsentAccepted: boolean
  firstName: string
  middleName: string
  lastName: string
}

export interface TutorSignUpDetails {
  birthdate: string
}

export interface SignUpOptions {
  studentDetails?: StudentSignUpDetails
  tutorDetails?: TutorSignUpDetails
  platformTermsAccepted?: boolean
}

interface AuthContextValue {
  user: User | null
  profile: AppUser | null
  loading: boolean
  firebaseReady: boolean
  signUp: (
    email: string,
    password: string,
    displayName: string,
    role: UserRole,
    options?: SignUpOptions,
  ) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  logOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<AppUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser)

      if (firebaseUser) {
        const userProfile = await getUserProfile(firebaseUser.uid)
        setProfile(userProfile)
        void touchLastLogin(firebaseUser.uid).catch(() => {
          /* best-effort — stale lastLoginAt does not block sign-in */
        })
      } else {
        setProfile(null)
      }

      setLoading(false)
    })

    return unsubscribe
  }, [])

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      displayName: string,
      role: UserRole,
      options?: SignUpOptions,
    ) => {
      if (!options?.platformTermsAccepted) {
        throw new Error('You must accept the Terms of Service and Privacy Policy to register.')
      }

      if (role === 'tutor') {
        const tutorBirthdateError = validateTutorBirthdateForRegistration(
          options.tutorDetails?.birthdate ?? '',
        )
        if (tutorBirthdateError) {
          throw new Error(tutorBirthdateError)
        }
      }

      const credential = await createUserWithEmailAndPassword(auth, email, password)

      try {
        await updateProfile(credential.user, { displayName })
        const acceptedAt = new Date().toISOString()
        const userProfile = await createUserProfile(credential.user.uid, email, displayName, role, {
          platformTermsVersion: PLATFORM_LEGAL_VERSION,
          platformTermsAcceptedAt: acceptedAt,
        })
        if (role === 'student') {
          const studentDetails = options.studentDetails
          const parentConsentAcceptedAt =
            studentDetails?.parentConsentAccepted && studentDetails.birthdate
              ? acceptedAt
              : null
          await ensureStudentProfile(credential.user.uid, email, displayName, {
            birthdate: studentDetails?.birthdate ?? '',
            parentConsentAcceptedAt,
            firstName: studentDetails?.firstName,
            middleName: studentDetails?.middleName,
            lastName: studentDetails?.lastName,
          })
        }
        if (role === 'tutor') {
          await ensureTutorProfileRecord(credential.user.uid, displayName, email, {
            birthdate: options.tutorDetails?.birthdate?.trim() ?? '',
          })
        }
        setProfile(userProfile)
      } catch (error) {
        await deleteUser(credential.user)
        throw error
      }
    },
    [],
  )

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }, [])

  const logOut = useCallback(async () => {
    const uid = auth.currentUser?.uid
    if (uid) {
      try {
        await clearPresence(uid)
      } catch {
        /* presence cleanup is best-effort */
      }
    }
    await signOut(auth)
    setProfile(null)
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email)
  }, [])

  const refreshProfile = useCallback(async () => {
    const firebaseUser = auth.currentUser
    if (!firebaseUser) {
      setProfile(null)
      return
    }
    const userProfile = await getUserProfile(firebaseUser.uid)
    setProfile(userProfile)
  }, [])

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      firebaseReady: isFirebaseConfigured,
      signUp,
      signIn,
      logOut,
      resetPassword,
      refreshProfile,
    }),
    [user, profile, loading, signUp, signIn, logOut, resetPassword, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

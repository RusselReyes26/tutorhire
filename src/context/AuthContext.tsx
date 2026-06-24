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
import { createUserProfile, getUserProfile } from '@/services/users'
import type { AppUser, UserRole } from '@/types'

interface AuthContextValue {
  user: User | null
  profile: AppUser | null
  loading: boolean
  firebaseReady: boolean
  signUp: (email: string, password: string, displayName: string, role: UserRole) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  logOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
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
      } else {
        setProfile(null)
      }

      setLoading(false)
    })

    return unsubscribe
  }, [])

  const signUp = useCallback(
    async (email: string, password: string, displayName: string, role: UserRole) => {
      const credential = await createUserWithEmailAndPassword(auth, email, password)

      try {
        await updateProfile(credential.user, { displayName })
        const userProfile = await createUserProfile(credential.user.uid, email, displayName, role)
        if (role === 'student') {
          await ensureStudentProfile(credential.user.uid, email, displayName)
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
    }),
    [user, profile, loading, signUp, signIn, logOut, resetPassword],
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

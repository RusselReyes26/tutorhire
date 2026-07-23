import { collection, doc, getDocs, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { mapAppointment } from './appointments'
import { listTutors, mapTutorProfile } from './tutors'
import { mapUserProfile } from './users'
import { countPendingParentVerifications } from './parentVerification'
import { getAllApplications } from './verification'
import type { AppUser } from '@/types'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'

export interface AdminStats {
  totalUsers: number
  students: number
  parents: number
  tutors: number
  verifiedTutors: number
  pendingVerifications: number
  totalVerificationRevenue: number
  approvedVerificationCount: number
  totalRatings: number
  averagePlatformRating: number
}

export async function listAllUsers(): Promise<AppUser[]> {
  const snapshot = await getDocs(collection(db, 'users'))
  return snapshot.docs
    .map((docSnap) => mapUserProfile(docSnap.id, docSnap.data()))
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}

export async function setTutorVerified(tutorId: string, verified: boolean): Promise<void> {
  await updateDoc(doc(db, 'tutors', tutorId), {
    verified,
    verificationStatus: verified ? 'approved' : 'not_started',
    updatedAt: serverTimestamp(),
  })
}

export async function getAdminStats(): Promise<AdminStats> {
  const [usersSnapshot, tutors, applications, pendingParents] = await Promise.all([
    getDocs(collection(db, 'users')),
    listTutors(),
    getAllApplications(),
    countPendingParentVerifications(),
  ])

  const users = usersSnapshot.docs.map((docSnap) => docSnap.data() as AppUser)

  const approvedPayments = applications.filter((app) => app.status === 'approved')
  const ratedTutors = tutors.filter((t) => t.ratingCount > 0)
  const totalRatings = ratedTutors.reduce((sum, t) => sum + t.ratingCount, 0)
  const averagePlatformRating =
    totalRatings > 0
      ? ratedTutors.reduce((sum, t) => sum + t.averageRating * t.ratingCount, 0) / totalRatings
      : 0
  const pendingTutors = applications.filter((a) => a.status === 'pending_review').length

  return {
    totalUsers: users.length,
    students: users.filter((u) => u.role === 'student').length,
    parents: users.filter((u) => u.role === 'parent').length,
    tutors: users.filter((u) => u.role === 'tutor').length,
    verifiedTutors: tutors.filter((t) => t.verified).length,
    pendingVerifications: pendingTutors + pendingParents,
    totalVerificationRevenue: approvedPayments.reduce((sum, app) => sum + app.paymentAmount, 0),
    approvedVerificationCount: approvedPayments.length,
    totalRatings,
    averagePlatformRating: Math.round(averagePlatformRating * 10) / 10,
  }
}

export async function listAllTutorsForAdmin(): Promise<TutorProfile[]> {
  const snapshot = await getDocs(collection(db, 'tutors'))
  return snapshot.docs
    .map((docSnap) => mapTutorProfile(docSnap.data(), docSnap.id))
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}

export async function listAllAppointmentsForAdmin(): Promise<Appointment[]> {
  const snapshot = await getDocs(collection(db, 'appointments'))
  return snapshot.docs
    .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
}

export { getPendingApplications, getAllApplications, approveVerificationApplication, rejectVerificationApplication, previewNextCredentialId } from './verification'

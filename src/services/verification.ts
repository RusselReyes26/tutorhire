import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore'
import { VERIFICATION_FEE } from '@/constants/verification'
import { db } from './firebase'
import type {
  SubmitVerificationInput,
  VerificationApplication,
} from '@/types/verification'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapApplication(id: string, data: Record<string, unknown>): VerificationApplication {
  const documents = (data.documents as Record<string, unknown>) ?? {}
  return {
    id,
    tutorId: (data.tutorId as string) ?? '',
    tutorName: (data.tutorName as string) ?? '',
    email: (data.email as string) ?? '',
    legalName: (data.legalName as string) ?? '',
    phone: (data.phone as string) ?? '',
    address: (data.address as string) ?? '',
    education: (data.education as string) ?? '',
    experienceYears: (data.experienceYears as number) ?? 0,
    teachingStatement: (data.teachingStatement as string) ?? '',
    idType: (data.idType as string) ?? '',
    documents: {
      idFrontUrl: (documents.idFrontUrl as string) ?? '',
      idBackUrl: (documents.idBackUrl as string) ?? '',
      diplomaUrl: (documents.diplomaUrl as string) ?? '',
      certificateUrls: (documents.certificateUrls as string[]) ?? [],
      resumeUrl: (documents.resumeUrl as string | null) ?? null,
    },
    paymentScreenshotUrl: (data.paymentScreenshotUrl as string) ?? '',
    paymentAmount: (data.paymentAmount as number) ?? VERIFICATION_FEE,
    termsAcceptedAt: toIsoString(data.termsAcceptedAt),
    status: (data.status as VerificationApplication['status']) ?? 'pending_review',
    rejectionReason: (data.rejectionReason as string | null) ?? null,
    reviewedBy: (data.reviewedBy as string | null) ?? null,
    submittedAt: toIsoString(data.submittedAt),
    reviewedAt: data.reviewedAt ? toIsoString(data.reviewedAt) : null,
    credentialId: (data.credentialId as string | null) ?? null,
  }
}

async function generateCredentialId(): Promise<string> {
  const snapshot = await getDocs(
    query(collection(db, 'verificationApplications'), where('status', '==', 'approved')),
  )
  let maxSeq = 0
  for (const docSnap of snapshot.docs) {
    const existing = docSnap.data().credentialId as string | undefined
    if (existing?.startsWith('TH-VER-')) {
      const n = parseInt(existing.slice('TH-VER-'.length), 10)
      if (!Number.isNaN(n)) maxSeq = Math.max(maxSeq, n)
    }
  }
  return `TH-VER-${String(maxSeq + 1).padStart(4, '0')}`
}

/** Next credential ID that would be assigned on approval (for admin preview). */
export async function previewNextCredentialId(): Promise<string> {
  return generateCredentialId()
}

export async function getLatestApplication(
  tutorId: string,
): Promise<VerificationApplication | null> {
  const snapshot = await getDocs(
    query(collection(db, 'verificationApplications'), where('tutorId', '==', tutorId)),
  )
  if (snapshot.empty) return null

  const applications = snapshot.docs.map((docSnap) =>
    mapApplication(docSnap.id, docSnap.data()),
  )
  applications.sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
  )
  return applications[0] ?? null
}

export async function submitVerificationApplication(
  input: SubmitVerificationInput,
): Promise<string> {
  const applicationRef = doc(collection(db, 'verificationApplications'))
  const batch = writeBatch(db)

  batch.set(applicationRef, {
    ...input,
    paymentAmount: VERIFICATION_FEE,
    status: 'pending_review',
    rejectionReason: null,
    reviewedBy: null,
    reviewedAt: null,
    submittedAt: serverTimestamp(),
  })

  batch.update(doc(db, 'tutors', input.tutorId), {
    verificationStatus: 'pending_review',
    verified: false,
    updatedAt: serverTimestamp(),
  })

  await batch.commit()
  return applicationRef.id
}

export async function getPendingApplications(): Promise<VerificationApplication[]> {
  const snapshot = await getDocs(
    query(
      collection(db, 'verificationApplications'),
      where('status', '==', 'pending_review'),
      orderBy('submittedAt', 'asc'),
    ),
  )
  return snapshot.docs.map((docSnap) => mapApplication(docSnap.id, docSnap.data()))
}

export async function getAllApplications(): Promise<VerificationApplication[]> {
  try {
    const snapshot = await getDocs(
      query(collection(db, 'verificationApplications'), orderBy('submittedAt', 'desc')),
    )
    return snapshot.docs.map((docSnap) => mapApplication(docSnap.id, docSnap.data()))
  } catch {
    const snapshot = await getDocs(collection(db, 'verificationApplications'))
    const applications = snapshot.docs.map((docSnap) => mapApplication(docSnap.id, docSnap.data()))
    applications.sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    )
    return applications
  }
}

export async function approveVerificationApplication(
  applicationId: string,
  tutorId: string,
  adminId: string,
): Promise<void> {
  const credentialId = await generateCredentialId()
  await updateDoc(doc(db, 'verificationApplications', applicationId), {
    status: 'approved',
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
    credentialId,
  })

  await updateDoc(doc(db, 'tutors', tutorId), {
    verified: true,
    verificationStatus: 'approved',
    updatedAt: serverTimestamp(),
  })
}

export async function rejectVerificationApplication(
  applicationId: string,
  tutorId: string,
  adminId: string,
  reason: string,
): Promise<void> {
  await updateDoc(doc(db, 'verificationApplications', applicationId), {
    status: 'rejected',
    rejectionReason: reason.trim(),
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
  })

  await updateDoc(doc(db, 'tutors', tutorId), {
    verified: false,
    verificationStatus: 'rejected',
    updatedAt: serverTimestamp(),
  })
}

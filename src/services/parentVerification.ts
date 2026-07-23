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
import { db } from './firebase'
import type {
  ParentVerificationApplication,
  SubmitParentVerificationInput,
} from '@/types/parentVerification'

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString()
  }
  return new Date().toISOString()
}

function mapApplication(id: string, data: Record<string, unknown>): ParentVerificationApplication {
  const documents = (data.documents as Record<string, unknown>) ?? {}
  return {
    id,
    parentId: (data.parentId as string) ?? '',
    parentName: (data.parentName as string) ?? '',
    email: (data.email as string) ?? '',
    legalName: (data.legalName as string) ?? '',
    phone: (data.phone as string) ?? '',
    address: (data.address as string) ?? '',
    idType: (data.idType as string) ?? '',
    documents: {
      idFrontUrl: (documents.idFrontUrl as string) ?? '',
      idBackUrl: (documents.idBackUrl as string) ?? '',
    },
    status: (data.status as ParentVerificationApplication['status']) ?? 'pending_review',
    rejectionReason: (data.rejectionReason as string | null) ?? null,
    reviewedBy: (data.reviewedBy as string | null) ?? null,
    submittedAt: toIsoString(data.submittedAt),
    reviewedAt: data.reviewedAt ? toIsoString(data.reviewedAt) : null,
  }
}

export async function getLatestParentVerificationApplication(
  parentId: string,
): Promise<ParentVerificationApplication | null> {
  const snapshot = await getDocs(
    query(collection(db, 'parentVerificationApplications'), where('parentId', '==', parentId)),
  )
  if (snapshot.empty) return null

  const applications = snapshot.docs.map((docSnap) => mapApplication(docSnap.id, docSnap.data()))
  applications.sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
  )
  return applications[0] ?? null
}

export async function submitParentVerificationApplication(
  input: SubmitParentVerificationInput,
): Promise<string> {
  const applicationRef = doc(collection(db, 'parentVerificationApplications'))
  const batch = writeBatch(db)

  batch.set(applicationRef, {
    ...input,
    status: 'pending_review',
    rejectionReason: null,
    reviewedBy: null,
    reviewedAt: null,
    submittedAt: serverTimestamp(),
  })

  batch.update(doc(db, 'users', input.parentId), {
    parentVerificationStatus: 'pending_review',
    updatedAt: serverTimestamp(),
  })

  await batch.commit()
  return applicationRef.id
}

export async function getAllParentVerificationApplications(): Promise<ParentVerificationApplication[]> {
  try {
    const snapshot = await getDocs(
      query(collection(db, 'parentVerificationApplications'), orderBy('submittedAt', 'desc')),
    )
    return snapshot.docs.map((docSnap) => mapApplication(docSnap.id, docSnap.data()))
  } catch {
    const snapshot = await getDocs(collection(db, 'parentVerificationApplications'))
    const applications = snapshot.docs.map((docSnap) => mapApplication(docSnap.id, docSnap.data()))
    applications.sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    )
    return applications
  }
}

export async function countPendingParentVerifications(): Promise<number> {
  try {
    const snapshot = await getDocs(
      query(
        collection(db, 'parentVerificationApplications'),
        where('status', '==', 'pending_review'),
      ),
    )
    return snapshot.size
  } catch {
    const applications = await getAllParentVerificationApplications()
    return applications.filter((app) => app.status === 'pending_review').length
  }
}

export async function approveParentVerificationApplication(
  applicationId: string,
  parentId: string,
  adminId: string,
): Promise<void> {
  await updateDoc(doc(db, 'parentVerificationApplications', applicationId), {
    status: 'approved',
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
  })

  await updateDoc(doc(db, 'users', parentId), {
    parentVerificationStatus: 'approved',
    updatedAt: serverTimestamp(),
  })
}

export async function rejectParentVerificationApplication(
  applicationId: string,
  parentId: string,
  adminId: string,
  reason: string,
): Promise<void> {
  await updateDoc(doc(db, 'parentVerificationApplications', applicationId), {
    status: 'rejected',
    rejectionReason: reason.trim(),
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
  })

  await updateDoc(doc(db, 'users', parentId), {
    parentVerificationStatus: 'rejected',
    updatedAt: serverTimestamp(),
  })
}

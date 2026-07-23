import { doc, getDocs, collection, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { getTutorProfile, mapTutorProfile, ensureTutorProfileRecord } from './tutors'
import { uploadTutorProfilePhoto, isUploadConfigured } from './storage'
import type { PendingProfilePhotoReview, TutorProfilePhotoSubmission } from '@/types/tutorProfilePhoto'
import type { TutorGender } from '@/types/tutor'

export interface SubmitTutorProfilePhotoOptions {
  gender?: TutorGender
  displayName?: string
  email?: string
}

async function persistProfilePhotoFields(
  tutorId: string,
  fields: {
    profilePhotoUrl?: string | null
    profilePhotoPending?: TutorProfilePhotoSubmission | null
  },
): Promise<void> {
  await updateDoc(doc(db, 'tutors', tutorId), {
    ...fields,
    updatedAt: serverTimestamp(),
  })
}

export async function submitTutorProfilePhotoForReview(
  tutorId: string,
  file: File,
  options: SubmitTutorProfilePhotoOptions = {},
): Promise<TutorProfilePhotoSubmission> {
  let tutor =
    options.displayName && options.email
      ? await ensureTutorProfileRecord(tutorId, options.displayName, options.email, {
          gender: options.gender,
        })
      : await getTutorProfile(tutorId)

  if (!tutor) {
    throw new Error('Save your tutor profile before uploading a photo.')
  }

  const gender = options.gender ?? tutor.gender
  if (!gender) {
    throw new Error('Select your gender before uploading a photo.')
  }

  if (gender !== tutor.gender) {
    await updateDoc(doc(db, 'tutors', tutorId), {
      gender,
      updatedAt: serverTimestamp(),
    })
    tutor = { ...tutor, gender }
  }

  if (tutor.profilePhotoPending?.status === 'pending') {
    throw new Error('Your photo is already waiting for admin review.')
  }
  if (!isUploadConfigured) {
    throw new Error('File upload is not configured. Add Cloudinary keys to your .env file.')
  }

  const uploaded = await uploadTutorProfilePhoto(tutorId, file)
  const submission: TutorProfilePhotoSubmission = {
    fileUrl: uploaded.url,
    fileName: uploaded.fileName,
    mimeType: uploaded.mimeType,
    status: 'pending',
    rejectionReason: null,
    submittedAt: new Date().toISOString(),
    reviewedAt: null,
    reviewedBy: null,
  }

  await persistProfilePhotoFields(tutorId, { profilePhotoPending: submission })
  return submission
}

export async function approveTutorProfilePhoto(tutorId: string, _adminUid: string): Promise<void> {
  const tutor = await getTutorProfile(tutorId)
  if (!tutor) throw new Error('Tutor not found.')
  if (!tutor.profilePhotoPending || tutor.profilePhotoPending.status !== 'pending') {
    throw new Error('No pending profile photo to approve.')
  }

  await persistProfilePhotoFields(tutorId, {
    profilePhotoUrl: tutor.profilePhotoPending.fileUrl,
    profilePhotoPending: null,
  })
}

export async function rejectTutorProfilePhoto(
  tutorId: string,
  adminUid: string,
  reason: string,
): Promise<void> {
  const trimmed = reason.trim()
  if (!trimmed) throw new Error('A rejection reason is required.')

  const tutor = await getTutorProfile(tutorId)
  if (!tutor) throw new Error('Tutor not found.')
  if (!tutor.profilePhotoPending || tutor.profilePhotoPending.status !== 'pending') {
    throw new Error('No pending profile photo to reject.')
  }

  await persistProfilePhotoFields(tutorId, {
    profilePhotoPending: {
      ...tutor.profilePhotoPending,
      status: 'rejected',
      rejectionReason: trimmed,
      reviewedAt: new Date().toISOString(),
      reviewedBy: adminUid,
    },
  })
}

export async function listPendingProfilePhotoReviews(): Promise<PendingProfilePhotoReview[]> {
  const snapshot = await getDocs(collection(db, 'tutors'))
  const pending: PendingProfilePhotoReview[] = []

  for (const docSnap of snapshot.docs) {
    const tutor = mapTutorProfile(docSnap.data(), docSnap.id)
    if (tutor.profilePhotoPending?.status === 'pending') {
      pending.push({
        ...tutor.profilePhotoPending,
        tutorId: tutor.uid,
        tutorName: tutor.displayName,
        tutorEmail: tutor.email,
        gender: tutor.gender,
        currentApprovedPhotoUrl: tutor.profilePhotoUrl,
      })
    }
  }

  return pending.sort(
    (a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime(),
  )
}

export async function countPendingProfilePhotos(): Promise<number> {
  const items = await listPendingProfilePhotoReviews()
  return items.length
}

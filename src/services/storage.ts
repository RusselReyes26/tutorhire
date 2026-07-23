const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB

const ALLOWED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'text/plain',
]

const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? ''
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? ''

export const isUploadConfigured =
  cloudName.length > 0 &&
  uploadPreset.length > 0 &&
  !cloudName.startsWith('your_')

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png'])

function inferFileMimeType(file: File): string {
  if (file.type) return file.type
  const ext = file.name.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg'
    case 'png':
      return 'image/png'
    case 'pdf':
      return 'application/pdf'
    default:
      return ''
  }
}

export function validateAssignmentFile(file: File): string | null {
  const mimeType = inferFileMimeType(file)
  if (file.size > MAX_FILE_SIZE) return 'File must be 10 MB or smaller.'
  if (!ALLOWED_TYPES.includes(mimeType)) {
    return 'Allowed types: PDF, Word, JPG, PNG, or TXT.'
  }
  return null
}

function cloudinaryUploadEndpoint(mimeType: string): string {
  const resourceType = IMAGE_TYPES.has(mimeType) ? 'image' : 'raw'
  return `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`
}

export function getCredentialFileViewUrl(
  url: string,
  mimeType: string,
  fileName?: string | null,
): string {
  if (!url.includes('res.cloudinary.com')) return url

  let clean = url.split('?')[0]
  clean = clean.replace(/\/upload\/fl_attachment:[^/]+\//, '/upload/')

  const isPdf =
    mimeType === 'application/pdf' ||
    fileName?.toLowerCase().endsWith('.pdf') ||
    clean.includes('/raw/upload/')

  if (isPdf && !clean.toLowerCase().endsWith('.pdf')) {
    clean = `${clean}.pdf`
  }

  return clean
}

export function getSubmissionDownloadUrl(
  url: string,
  fileName?: string | null,
  mimeType?: string | null,
): string {
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url
  }

  if (
    mimeType === 'application/pdf' ||
    fileName?.toLowerCase().endsWith('.pdf') ||
    url.includes('/raw/upload/')
  ) {
    return getCredentialFileViewUrl(url, mimeType ?? 'application/pdf', fileName)
  }

  const downloadName = fileName ?? url.split('/').pop()?.split('?')[0] ?? 'download'
  const flag = `fl_attachment:${encodeURIComponent(downloadName)}`

  if (url.includes('/image/upload/') && !url.includes('fl_attachment')) {
    return url.replace('/image/upload/', `/image/upload/${flag}/`)
  }

  return url.split('?')[0]
}

export async function uploadSubmissionFile(
  _assignmentId: string,
  _studentId: string,
  file: File,
): Promise<{ url: string; fileName: string }> {
  const error = validateAssignmentFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, 'tutorhire/submissions')
}

export async function uploadAssignmentMaterialFile(
  file: File,
): Promise<{ url: string; fileName: string }> {
  const error = validateAssignmentFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, 'tutorhire/assignment-materials')
}

const CREDENTIAL_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png'])
const PROFILE_PHOTO_TYPES = new Set(['image/jpeg', 'image/png'])

export function validateCredentialFile(file: File): string | null {
  const mimeType = inferFileMimeType(file)
  if (file.size > MAX_FILE_SIZE) return 'File must be 10 MB or smaller.'
  if (!CREDENTIAL_TYPES.has(mimeType)) return 'Allowed types: PDF, JPG, or PNG.'
  return null
}

export function validateProfilePhotoFile(file: File): string | null {
  const mimeType = inferFileMimeType(file)
  if (file.size > MAX_FILE_SIZE) return 'Photo must be 10 MB or smaller.'
  if (!PROFILE_PHOTO_TYPES.has(mimeType)) return 'Allowed types: JPG or PNG.'
  return null
}

async function uploadToCloudinary(
  file: File,
  folder: string,
): Promise<{ url: string; fileName: string; mimeType: string }> {
  if (!isUploadConfigured) {
    throw new Error('File upload is not configured. Add Cloudinary keys to your .env file.')
  }

  const mimeType = inferFileMimeType(file)
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', uploadPreset)
  formData.append('folder', folder)

  const response = await fetch(cloudinaryUploadEndpoint(mimeType), {
    method: 'POST',
    body: formData,
  })

  const data = (await response.json()) as {
    secure_url?: string
    error?: { message?: string }
  }

  if (!response.ok || !data.secure_url) {
    throw new Error(data.error?.message ?? 'Upload failed. Try again.')
  }

  return { url: data.secure_url, fileName: file.name, mimeType }
}

export async function uploadStudentProfilePhoto(
  studentId: string,
  file: File,
): Promise<{ url: string; fileName: string; mimeType: string }> {
  const error = validateProfilePhotoFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, `tutorhire/student-profiles/${studentId}`)
}

export async function uploadTutorProfilePhoto(
  tutorId: string,
  file: File,
): Promise<{ url: string; fileName: string; mimeType: string }> {
  const error = validateProfilePhotoFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, `tutorhire/profiles/${tutorId}`)
}

export async function uploadParentProfilePhoto(
  parentId: string,
  file: File,
): Promise<{ url: string; fileName: string; mimeType: string }> {
  const error = validateProfilePhotoFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, `tutorhire/parent-profiles/${parentId}`)
}

export async function uploadTutorCredentialFile(
  tutorId: string,
  file: File,
): Promise<{ url: string; fileName: string; mimeType: string }> {
  const error = validateCredentialFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, `tutorhire/credentials/${tutorId}`)
}

export async function uploadVerificationFile(
  tutorId: string,
  file: File,
): Promise<{ url: string; fileName: string }> {
  const error = validateAssignmentFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, `tutorhire/verification/${tutorId}`)
}

export async function uploadParentVerificationFile(
  parentId: string,
  file: File,
): Promise<{ url: string; fileName: string }> {
  const error = validateAssignmentFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, `tutorhire/parent-verification/${parentId}`)
}

export async function uploadAppointmentPaymentProof(
  appointmentId: string,
  file: File,
): Promise<{ url: string; fileName: string }> {
  const error = validateAssignmentFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, `tutorhire/appointment-payments/${appointmentId}`)
}

export async function uploadAppointmentRefundProof(
  appointmentId: string,
  file: File,
): Promise<{ url: string; fileName: string }> {
  const error = validateAssignmentFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, `tutorhire/appointment-refunds/${appointmentId}`)
}

export async function uploadReportAttachment(
  reporterId: string,
  file: File,
): Promise<{ url: string; fileName: string; mimeType: string }> {
  const error = validateAssignmentFile(file)
  if (error) throw new Error(error)
  return uploadToCloudinary(file, `tutorhire/reports/${reporterId}`)
}

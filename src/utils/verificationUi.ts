import type { TutorProfile } from '@/types/tutor'
import type { VerificationApplication } from '@/types/verification'

export interface VerificationDocumentItem {
  key: string
  title: string
  subtitle: string
  uploadedAt: string
  url: string
  icon: string
  iconColor: string
  iconBg: string
  verified: boolean
}

export function formatCredentialId(application: VerificationApplication | null): string {
  if (application?.credentialId) return application.credentialId
  if (application?.id) {
    const digits = application.id.replace(/\D/g, '').slice(-4)
    const n = parseInt(digits || '0', 10) % 10000
    return `TH-VER-${String(n).padStart(4, '0')}`
  }
  return 'TH-VER-0000'
}

export function formatVerificationDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatVerificationDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function tutorEducationLine(tutor: TutorProfile): string {
  const parts = [tutor.degreeProgram, tutor.school].filter(Boolean)
  return parts.length > 0 ? parts.join(' — ') : tutor.professionalTitle || 'Tutor'
}

export function tutorSubjectsLine(tutor: TutorProfile): string {
  return tutor.subjects.length > 0 ? tutor.subjects.join(' · ') : 'No subjects listed'
}

export function buildVerificationDocuments(
  application: VerificationApplication | null,
  allVerified: boolean,
): VerificationDocumentItem[] {
  if (!application) return []

  const submittedAt = application.submittedAt
  const docs = application.documents

  const items: VerificationDocumentItem[] = [
    docItem('diploma', "Diploma / transcript", application.education || 'Uploaded credential', submittedAt, docs.diplomaUrl, 'ph:file-text', '#06b6d4', 'rgba(6,182,212,0.1)', allVerified),
    docItem('id-front', `Government ID (${application.idType})`, 'Front — obscured on public view', submittedAt, docs.idFrontUrl, 'ph:identification-card', '#f59e0b', 'rgba(245,158,11,0.1)', allVerified),
    docItem('id-back', `Government ID (${application.idType})`, 'Back — obscured on public view', submittedAt, docs.idBackUrl, 'ph:identification-card', '#f59e0b', 'rgba(245,158,11,0.1)', allVerified),
  ]

  docs.certificateUrls.forEach((url, index) => {
    items.push(
      docItem(
        `cert-${index}`,
        `Certificate ${index + 1}`,
        'Supporting credential',
        submittedAt,
        url,
        'ph:file-text',
        '#8b5cf6',
        'rgba(139,92,246,0.1)',
        allVerified,
      ),
    )
  })

  if (docs.resumeUrl) {
    items.push(
      docItem('resume', 'Resume / CV', 'Professional background', submittedAt, docs.resumeUrl, 'ph:file-text', '#f43f5e', 'rgba(244,63,94,0.1)', allVerified),
    )
  }

  items.push(
    docItem(
      'payment',
      'Payment confirmation',
      `Verification fee — ₱${application.paymentAmount}`,
      submittedAt,
      application.paymentScreenshotUrl,
      'ph:receipt',
      '#10b981',
      'rgba(16,185,129,0.1)',
      allVerified,
    ),
  )

  return items.filter((item) => item.url)
}

function docItem(
  key: string,
  title: string,
  subtitle: string,
  uploadedAt: string,
  url: string,
  icon: string,
  iconColor: string,
  iconBg: string,
  verified: boolean,
): VerificationDocumentItem {
  return { key, title, subtitle, uploadedAt, url, icon, iconColor, iconBg, verified }
}

export function publicTutorProfileUrl(uid: string): string {
  if (typeof window === 'undefined') return `/tutors/${uid}`
  return `${window.location.origin}/tutors/${uid}`
}

export async function copyPublicProfileUrl(uid: string): Promise<void> {
  await navigator.clipboard.writeText(publicTutorProfileUrl(uid))
}

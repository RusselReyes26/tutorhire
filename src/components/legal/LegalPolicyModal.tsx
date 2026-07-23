import { Icon } from '@iconify/react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { LegalDocumentIntro, LegalDocumentSection } from '@/components/legal/LegalDocumentParts'
import {
  BOOKING_CANCELLATION_POLICY,
  BOOKING_HOME_DEPOSIT_PERCENT,
  BOOKING_PAYMENT_DUE_HOURS,
  BOOKING_PAYMENT_TERMS_SUMMARY,
} from '@/constants/bookingPayment'
import {
  PRIVACY_POLICY_INTRO,
  PRIVACY_POLICY_SECTIONS,
} from '@/constants/privacyPolicy'
import {
  PRIVACY_POLICY_TITLE,
  TERMS_OF_SERVICE_TITLE,
} from '@/constants/platformLegal'
import { BOOKING_PAYMENT_TERMS_TITLE } from '@/constants/platformPolicies'
import {
  SESSION_SAFETY_POLICY_INTRO,
  SESSION_SAFETY_POLICY_SECTIONS,
  SESSION_SAFETY_POLICY_TITLE,
} from '@/constants/sessionSafetyPolicy'
import {
  STUDENT_ELIGIBILITY_POLICY_INTRO,
  STUDENT_ELIGIBILITY_POLICY_TITLE,
  STUDENT_ELIGIBILITY_SECTIONS,
} from '@/constants/studentEligibilityPolicy'
import {
  PARENT_VERIFICATION_TERMS_INTRO,
  PARENT_VERIFICATION_TERMS_SECTIONS,
  PARENT_VERIFICATION_TERMS_TITLE,
} from '@/constants/parentVerificationTerms'
import {
  TUTOR_VERIFICATION_TERMS_INTRO,
  TUTOR_VERIFICATION_TERMS_SECTIONS,
  TUTOR_VERIFICATION_TERMS_TITLE,
} from '@/constants/tutorVerificationTerms'
import {
  STUDENT_NO_SHOW_POLICY_PARAGRAPHS,
  STUDENT_NO_SHOW_POLICY_TITLE,
} from '@/constants/studentNoShowPolicy'
import {
  SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS,
  SUSPENSION_BAN_REFUND_EFFECT_TITLE,
} from '@/constants/suspensionRefundObligations'
import {
  TERMS_OF_SERVICE_INTRO,
  TERMS_OF_SERVICE_SECTIONS,
} from '@/constants/termsOfService'
import {
  TUTOR_REFUND_POLICY_PARAGRAPHS,
  TUTOR_REFUND_POLICY_TITLE,
} from '@/constants/tutorRefundPolicy'
import '@/styles/legal-policy-modal.css'
import '@/styles/legal-document.css'

export type LegalPolicyModalKind =
  | 'terms'
  | 'privacy'
  | 'tutor-refund'
  | 'booking-payment'
  | 'student-no-show'
  | 'session-safety'
  | 'suspension-ban-refund'
  | 'student-eligibility'
  | 'parent-verification'
  | 'tutor-verification'

interface LegalPolicyModalProps {
  kind: LegalPolicyModalKind | null
  onClose: () => void
}

const POLICY_CONFIG = {
  terms: {
    title: TERMS_OF_SERVICE_TITLE,
    subtitle: 'The master agreement for students, parents, tutors, and everyone using TutorHire in Rosario, Batangas.',
    intro: TERMS_OF_SERVICE_INTRO,
    sections: TERMS_OF_SERVICE_SECTIONS,
  },
  privacy: {
    title: PRIVACY_POLICY_TITLE,
    subtitle: 'How TutorHire collects, uses, stores, and protects personal information across the platform.',
    intro: PRIVACY_POLICY_INTRO,
    sections: PRIVACY_POLICY_SECTIONS,
  },
  'tutor-refund': {
    title: TUTOR_REFUND_POLICY_TITLE,
    subtitle:
      'Refund obligations when you cancel, are absent, or otherwise fail to deliver an agreed tutoring session.',
    paragraphs: TUTOR_REFUND_POLICY_PARAGRAPHS,
  },
  'booking-payment': {
    title: BOOKING_PAYMENT_TERMS_TITLE,
    subtitle:
      'Payment rules, deposits, cancellations, and home-session address policy when booking tutors on TutorHire.',
    sections: [
      {
        title: 'Payment rules',
        paragraphs: [...BOOKING_PAYMENT_TERMS_SUMMARY],
      },
      {
        title: 'Amounts',
        paragraphs: [
          'Online sessions: 100% of the session fee must be paid via GCash or Maya before the tutor can confirm.',
          `Home-based sessions only: a ${BOOKING_HOME_DEPOSIT_PERCENT}% deposit of the session fee (hourly rate × duration) is required within ${BOOKING_PAYMENT_DUE_HOURS} hours. The remaining balance is paid in person when the tutor arrives.`,
          'Payments are sent directly to the tutor\'s GCash or Maya number shown at booking time. TutorHire does not hold session funds. Refunds use the deposit or advance amount paid for that booking.',
        ],
      },
      {
        title: 'Cancellation & trust',
        paragraphs: [
          BOOKING_CANCELLATION_POLICY.paymentTimeoutLabel,
          BOOKING_CANCELLATION_POLICY.tutorNoShow,
          BOOKING_CANCELLATION_POLICY.studentNoShow,
          BOOKING_CANCELLATION_POLICY.studentCancellationNotice,
          BOOKING_CANCELLATION_POLICY.homeAddress,
        ],
      },
    ],
  },
  'student-no-show': {
    title: STUDENT_NO_SHOW_POLICY_TITLE,
    subtitle:
      'What counts as a no-show, deposit retention, cancellation notice, and repeated absence consequences.',
    paragraphs: STUDENT_NO_SHOW_POLICY_PARAGRAPHS,
  },
  'session-safety': {
    title: SESSION_SAFETY_POLICY_TITLE,
    subtitle:
      'Safety expectations for home visits, online video sessions, and in-app messaging on TutorHire.',
    intro: SESSION_SAFETY_POLICY_INTRO,
    sections: SESSION_SAFETY_POLICY_SECTIONS,
  },
  'suspension-ban-refund': {
    title: SUSPENSION_BAN_REFUND_EFFECT_TITLE,
    subtitle:
      'How suspension or a permanent ban interacts with deposits, refunds, and other session payment obligations.',
    paragraphs: SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS,
  },
  'student-eligibility': {
    title: STUDENT_ELIGIBILITY_POLICY_TITLE,
    subtitle: 'Age requirements for students aged 6–14, 15–17, and 18+, and parent linking rules.',
    intro: STUDENT_ELIGIBILITY_POLICY_INTRO,
    sections: STUDENT_ELIGIBILITY_SECTIONS,
  },
  'parent-verification': {
    title: PARENT_VERIFICATION_TERMS_TITLE,
    subtitle: 'ID verification requirements and obligations for verified parents on TutorHire.',
    intro: PARENT_VERIFICATION_TERMS_INTRO,
    sections: PARENT_VERIFICATION_TERMS_SECTIONS,
  },
  'tutor-verification': {
    title: TUTOR_VERIFICATION_TERMS_TITLE,
    subtitle: 'Eligibility, fee, document authenticity, and obligations for tutor verification on TutorHire.',
    intro: TUTOR_VERIFICATION_TERMS_INTRO,
    sections: TUTOR_VERIFICATION_TERMS_SECTIONS,
  },
} as const

export function LegalPolicyModal({ kind, onClose }: LegalPolicyModalProps) {
  const open = kind !== null
  const config = kind ? POLICY_CONFIG[kind] : null

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open || !config) return null

  return createPortal(
    <div className="legal-policy-modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="legal-policy-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-policy-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="legal-policy-modal__header">
          <div>
            <h2 id="legal-policy-modal-title" className="legal-policy-modal__title">
              {config.title}
            </h2>
            <p className="legal-policy-modal__subtitle">{config.subtitle}</p>
          </div>
          <button
            type="button"
            className="legal-policy-modal__close"
            onClick={onClose}
            aria-label="Close"
          >
            <Icon icon="ph:x" width={20} />
          </button>
        </div>

        <div className="legal-policy-modal__body">
          {'paragraphs' in config ? (
            <LegalDocumentIntro paragraphs={config.paragraphs} />
          ) : (
            <>
              {'intro' in config && config.intro ? (
                <LegalDocumentIntro paragraphs={config.intro} />
              ) : null}
              {'sections' in config &&
                config.sections.map((section) => (
                  <LegalDocumentSection
                    key={section.title}
                    title={section.title}
                    paragraphs={section.paragraphs}
                  />
                ))}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

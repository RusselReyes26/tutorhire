import { Link } from 'react-router-dom'
import { LegalDocumentIntro, LegalDocumentSection } from '@/components/legal/LegalDocumentParts'
import {
  TUTOR_VERIFICATION_TERMS_INTRO,
  TUTOR_VERIFICATION_TERMS_SECTIONS,
  TUTOR_VERIFICATION_TERMS_TITLE,
} from '@/constants/tutorVerificationTerms'
import '@/styles/legal-document.css'

export function TutorVerificationTermsPage() {
  return (
    <>
      <Link to="/tutor/verification" className="text-sm text-brand-600 hover:underline">
        ← Back to verification
      </Link>

      <article className="legal-document mt-6 max-w-none rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-900">{TUTOR_VERIFICATION_TERMS_TITLE}</h2>
        <p className="mt-4 text-sm text-slate-600">Last updated: June 2026</p>

        <div className="mt-6 space-y-4 text-sm text-slate-700">
          <LegalDocumentIntro paragraphs={TUTOR_VERIFICATION_TERMS_INTRO} />
          {TUTOR_VERIFICATION_TERMS_SECTIONS.map((section) => (
            <LegalDocumentSection
              key={section.title}
              title={section.title}
              paragraphs={section.paragraphs}
            />
          ))}
          <p>
            See also the{' '}
            <Link to="/booking-payment-terms#tutor-refund-policy" className="text-brand-600 hover:underline">
              full refund policy
            </Link>{' '}
            on the Booking Payment Terms page.
          </p>
        </div>
      </article>
    </>
  )
}

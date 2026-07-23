import { Link } from 'react-router-dom'
import { LegalDocumentLayout } from '@/components/legal/LegalDocumentLayout'
import { LegalDocumentIntro, LegalDocumentSection } from '@/components/legal/LegalDocumentParts'
import {
  ABOUT_INTRO,
  ABOUT_PLATFORM_FEATURES,
  ABOUT_PROJECT_NOTE,
  ABOUT_TEAM,
  ABOUT_TITLE,
  ABOUT_WHAT_IT_IS,
  ABOUT_WHO_IT_IS_FOR,
} from '@/constants/about'
import { PLATFORM_SUPPORT_EMAIL } from '@/constants/platform'
import { PRIVACY_POLICY_PATH, TERMS_OF_SERVICE_PATH } from '@/constants/platformLegal'
import { BOOKING_PAYMENT_TERMS_PATH } from '@/constants/platformPolicies'

export function AboutPage() {
  return (
    <LegalDocumentLayout
      variant="article"
      title={ABOUT_TITLE}
      subtitle="What TutorHire is, who it is for, and the team behind the platform."
      eyebrow="About TutorHire"
      eyebrowIcon="ph:info"
      meta="Rosario, Batangas · BSIT Capstone Project · 2026"
      relatedLinks={[
        { label: 'Home', to: '/' },
        { label: 'Create an account', to: '/register' },
        { label: 'Terms of Service', to: TERMS_OF_SERVICE_PATH },
        { label: 'Privacy Policy', to: PRIVACY_POLICY_PATH },
        { label: 'Booking & payment terms', to: BOOKING_PAYMENT_TERMS_PATH },
      ]}
    >
      <LegalDocumentIntro paragraphs={ABOUT_INTRO} />

      <LegalDocumentSection title="What TutorHire is" paragraphs={ABOUT_WHAT_IT_IS} />

      <LegalDocumentSection title="Who it is for">
        <ul className="legal-doc__list">
          {ABOUT_WHO_IT_IS_FOR.map((item) => (
            <li key={item.title}>
              <strong>{item.title}.</strong> {item.body}
            </li>
          ))}
        </ul>
      </LegalDocumentSection>

      <LegalDocumentSection title="What you can do on the platform">
        <ul className="legal-doc__list">
          {ABOUT_PLATFORM_FEATURES.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </LegalDocumentSection>

      <LegalDocumentSection title="Who built TutorHire" paragraphs={[ABOUT_PROJECT_NOTE]}>
        <ul className="legal-doc__list">
          {ABOUT_TEAM.map((member) => (
            <li key={member.name}>
              <strong>{member.name}</strong> — {member.role}
            </li>
          ))}
        </ul>
      </LegalDocumentSection>

      <LegalDocumentSection title="Contact">
        <p>
          Questions or support:{' '}
          <a href={`mailto:${PLATFORM_SUPPORT_EMAIL}`} className="legal-doc__inline-link">
            {PLATFORM_SUPPORT_EMAIL}
          </a>
        </p>
        <p>
          Prefer the in-app flow? After you sign in, open Help and submit a support ticket, or start from{' '}
          <Link to="/register" className="legal-doc__inline-link">
            Create an account
          </Link>
          .
        </p>
      </LegalDocumentSection>
    </LegalDocumentLayout>
  )
}

import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'
import { BOOKING_PAYMENT_TERMS_PATH } from '@/constants/platformPolicies'
import {
  REVIEWS_RATINGS_POLICY_INTRO,
  REVIEWS_RATINGS_POLICY_SECTIONS,
  REVIEWS_RATINGS_POLICY_TITLE,
} from '@/constants/reviewsRatingsPolicy'
import { LegalDocumentLayout } from '@/components/legal/LegalDocumentLayout'
import { LegalDocumentIntro, LegalDocumentSection } from '@/components/legal/LegalDocumentParts'

export function ReviewsRatingsPolicyPage() {
  return (
    <LegalDocumentLayout
      title={REVIEWS_RATINGS_POLICY_TITLE}
      subtitle="Who may rate tutors, honest feedback rules, and how review disputes are handled."
      relatedLinks={[
        { label: 'Booking & payment terms', to: BOOKING_PAYMENT_TERMS_PATH },
        { label: 'Account suspension policy', to: ACCOUNT_SUSPENSION_POLICY_PATH },
      ]}
    >
      <LegalDocumentIntro paragraphs={REVIEWS_RATINGS_POLICY_INTRO} />
      {REVIEWS_RATINGS_POLICY_SECTIONS.map((section) => (
        <LegalDocumentSection key={section.title} title={section.title} paragraphs={section.paragraphs} />
      ))}
    </LegalDocumentLayout>
  )
}

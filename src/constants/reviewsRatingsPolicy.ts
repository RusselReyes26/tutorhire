export const REVIEWS_RATINGS_POLICY_PATH = '/reviews-ratings-policy'

export const REVIEWS_RATINGS_POLICY_TITLE = 'Reviews & Ratings Policy'

export const REVIEWS_RATINGS_POLICY_INTRO = [
  'TutorHire allows students and parents to rate tutors after completed sessions. Ratings help families choose tutors and help tutors build reputation. This policy explains who may review, what is allowed, and how TutorHire handles reviews.',
  'By submitting a rating, you agree to this policy together with our Terms of Service and Account Suspension Policy.',
] as const

export const REVIEWS_RATINGS_POLICY_SECTIONS = [
  {
    title: '1. Who can leave a review',
    paragraphs: [
      'Students and parents who participated in a completed tutoring appointment may submit one rating per appointment.',
      'You may not rate a tutor for a session you did not attend or that was cancelled before it took place. Safety, refund, and no-show disputes are handled separately through Report and refund flows.',
      'Tutors may not rate students through the public tutor rating system.',
    ],
  },
  {
    title: '2. What to include',
    paragraphs: [
      'Reviews should be honest, relevant, and based on your actual experience with that session (teaching quality, punctuality, communication, professionalism).',
      'You may not include hate speech, harassment, or personal attacks unrelated to the tutoring experience; private information such as home address, phone number, or financial details; false statements you know to be untrue; or content that violates law or TutorHire’s Session Safety & Conduct Policy.',
    ],
  },
  {
    title: '3. Prohibited review conduct',
    paragraphs: [
      'The following may result in removal of a review and account restrictions:',
      '• Fake reviews (reviewing without a real session, or coordinating fake positive or negative reviews)',
      '• Retaliatory reviews intended to punish someone for a dispute rather than describe the session',
      '• Paid or incentivized reviews not disclosed to TutorHire',
      '• Duplicate or manipulated ratings intended to skew a tutor’s average',
    ],
  },
  {
    title: '4. TutorHire’s role',
    paragraphs: [
      'Ratings and comments reflect user opinions, not guarantees by TutorHire.',
      'TutorHire may remove, hide, or decline to display reviews that violate this policy, appear fraudulent, or are tied to unresolved safety investigations.',
      'TutorHire does not generally edit review text; we may remove entire reviews that violate rules.',
      'Average ratings may affect tutor visibility in search results at TutorHire’s discretion.',
    ],
  },
  {
    title: '5. Disputes about reviews',
    paragraphs: [
      'If you believe a review is false, retaliatory, or violates this policy, submit a Support ticket from Help with the appointment reference and explanation. TutorHire will review in good faith but does not guarantee removal.',
      'Rating disputes are separate from refund disputes and user reports (harassment, fraud, no-show), which should use the Report and refund flows described in Help and the Booking Payment Terms.',
    ],
  },
  {
    title: '6. No guarantee of outcomes',
    paragraphs: [
      'Submitting a negative review does not automatically trigger refunds, suspensions, or removal of a tutor. Those outcomes follow the Booking Payment Terms, Account Suspension Policy, and administrator review.',
    ],
  },
] as const

export const REVIEWS_RATINGS_POLICY_SUMMARY = [
  'One honest review per completed session by student or parent.',
  'No fake, retaliatory, or incentivized reviews.',
  'TutorHire may remove policy-violating reviews.',
  'Reviews are opinions, not platform guarantees.',
  'Disputes: Support ticket; safety and refund issues use Report or refund flows.',
] as const

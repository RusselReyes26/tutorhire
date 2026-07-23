import { Link } from 'react-router-dom'
import { ABOUT_PATH, ABOUT_TITLE } from '@/constants/about'
import {
  PRIVACY_POLICY_PATH,
  PRIVACY_POLICY_TITLE,
  TERMS_OF_SERVICE_PATH,
  TERMS_OF_SERVICE_TITLE,
} from '@/constants/platformLegal'
import {
  BOOKING_PAYMENT_TERMS_PATH,
  BOOKING_PAYMENT_TERMS_TITLE,
} from '@/constants/platformPolicies'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import { STUDENT_ELIGIBILITY_POLICY_TITLE } from '@/constants/studentEligibilityPolicy'

export function AuthPolicyLinks() {
  return (
    <nav className="auth-policy-links" aria-label="Legal policies">
      <Link to={ABOUT_PATH} className="auth-policy-links__item">
        {ABOUT_TITLE}
      </Link>
      <span className="auth-policy-links__sep" aria-hidden>
        ·
      </span>
      <Link to={TERMS_OF_SERVICE_PATH} className="auth-policy-links__item">
        {TERMS_OF_SERVICE_TITLE}
      </Link>
      <span className="auth-policy-links__sep" aria-hidden>
        ·
      </span>
      <Link to={PRIVACY_POLICY_PATH} className="auth-policy-links__item">
        {PRIVACY_POLICY_TITLE}
      </Link>
      <span className="auth-policy-links__sep" aria-hidden>
        ·
      </span>
      <Link to={STUDENT_ELIGIBILITY_PATH} className="auth-policy-links__item">
        {STUDENT_ELIGIBILITY_POLICY_TITLE}
      </Link>
      <span className="auth-policy-links__sep" aria-hidden>
        ·
      </span>
      <Link to={BOOKING_PAYMENT_TERMS_PATH} className="auth-policy-links__item">
        {BOOKING_PAYMENT_TERMS_TITLE}
      </Link>
    </nav>
  )
}

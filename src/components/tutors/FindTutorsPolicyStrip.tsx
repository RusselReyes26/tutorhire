import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { PLATFORM_LEGAL_POLICY_LINKS, BOOKING_PAYMENT_TERMS_PATH } from '@/constants/platformPolicies'
import { SESSION_SAFETY_POLICY_PATH } from '@/constants/sessionSafetyPolicy'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import {
  SUSPENSION_BAN_REFUND_EFFECT_ANCHOR,
  SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
} from '@/constants/suspensionRefundObligations'
import {
  PRIVACY_POLICY_PATH,
  TERMS_OF_SERVICE_PATH,
} from '@/constants/platformLegal'

interface FindTutorsPolicyStripProps {
  variant?: 'elevated' | 'default'
}

export function FindTutorsPolicyStrip({ variant = 'default' }: FindTutorsPolicyStripProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const elevated = variant === 'elevated'
  const highlightLinks = PLATFORM_LEGAL_POLICY_LINKS.filter((link) =>
    [
      TERMS_OF_SERVICE_PATH,
      PRIVACY_POLICY_PATH,
      STUDENT_ELIGIBILITY_PATH,
      BOOKING_PAYMENT_TERMS_PATH,
      SESSION_SAFETY_POLICY_PATH,
    ].includes(link.to),
  )

  return (
    <aside
      className={`find-tutors-policy-strip${elevated ? ' find-tutors-policy-strip--elevated' : ''}${open ? ' is-open' : ''}`}
      aria-label="Booking and eligibility policies"
    >
      <button
        type="button"
        className="find-tutors-policy-strip__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="find-tutors-policy-strip__icon" aria-hidden>
          <Icon icon="ph:info" width={18} />
        </span>
        <span className="find-tutors-policy-strip__title">Before you book</span>
        <Icon
          icon={open ? 'ph:caret-up' : 'ph:caret-down'}
          width={16}
          className="find-tutors-policy-strip__caret"
          aria-hidden
        />
      </button>

      {open ? (
        <div id={panelId} className="find-tutors-policy-strip__panel">
          <p className="find-tutors-policy-strip__desc">
            Tutoring agreements are between you and the tutor. Review age requirements, payment deadlines,
            cancellation notice, and no-show rules before requesting a session. {SUSPENSION_BAN_REFUND_EFFECT_SUMMARY}{' '}
            <Link to={SUSPENSION_BAN_REFUND_EFFECT_ANCHOR} className="find-tutors-policy-strip__link">
              Suspension &amp; refund clause
            </Link>
          </p>
          <nav className="find-tutors-policy-strip__links" aria-label="Related policies">
            {highlightLinks.map((link) => (
              <Link key={link.to} to={link.to} className="find-tutors-policy-strip__link">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </aside>
  )
}

import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import {
  PRIVACY_POLICY_PATH,
  PRIVACY_POLICY_TITLE,
  TERMS_OF_SERVICE_PATH,
  TERMS_OF_SERVICE_TITLE,
} from '@/constants/platformLegal'
import { ACCOUNT_SUSPENSION_POLICY_PATH } from '@/constants/accountSuspensionPolicy'
import { PARENT_VERIFICATION_TERMS_PATH } from '@/constants/parentVerificationTerms'
import { REVIEWS_RATINGS_POLICY_PATH } from '@/constants/reviewsRatingsPolicy'
import { SESSION_SAFETY_POLICY_PATH } from '@/constants/sessionSafetyPolicy'
import { STUDENT_ELIGIBILITY_PATH } from '@/constants/studentEligibility'
import {
  BOOKING_PAYMENT_TERMS_PATH,
  STUDENT_NO_SHOW_POLICY_PATH,
  TUTOR_REFUND_POLICY_PATH,
} from '@/constants/platformPolicies'
import { SuspensionBanRefundEffectNote } from '@/components/legal/SuspensionBanRefundEffectNote'

type HelpResourceVariant = 'student' | 'parent' | 'tutor'

interface HelpPolicyResourcesProps {
  variant: HelpResourceVariant
  linkClassName: string
}

const ROLE_LINKS: Record<
  HelpResourceVariant,
  { label: string; to: string; icon: string; color: string }[]
> = {
  student: [
    { label: 'Appointments', to: '/student/appointments', icon: 'ph:calendar-dots', color: '#06b6d4' },
    { label: 'Assignments', to: '/student/assignments', icon: 'ph:notebook', color: '#f43f5e' },
    { label: 'My Reports (Settings)', to: '/student/settings', icon: 'ph:shield-warning', color: '#059669' },
  ],
  parent: [
    { label: 'My Children', to: '/parent/children', icon: 'ph:users-three', color: '#8b5cf6' },
    { label: 'Parent verification', to: '/parent/verification', icon: 'ph:identification-badge', color: '#a855f7' },
    { label: 'Appointments', to: '/parent/appointments', icon: 'ph:calendar-dots', color: '#06b6d4' },
    { label: 'Assignments', to: '/parent/assignments', icon: 'ph:notebook', color: '#f43f5e' },
    { label: 'My Reports (Settings)', to: '/parent/settings', icon: 'ph:shield-warning', color: '#059669' },
  ],
  tutor: [
    { label: 'Session History', to: '/tutor/sessions', icon: 'ph:video-camera', color: '#06b6d4' },
    { label: 'Verification Terms', to: '/tutor/verification/terms', icon: 'ph:legal', color: '#f59e0b' },
    { label: 'My Reports (Settings)', to: '/tutor/settings', icon: 'ph:shield-warning', color: '#059669' },
  ],
}

const POLICY_RESOURCES = [
  {
    label: TERMS_OF_SERVICE_TITLE,
    to: TERMS_OF_SERVICE_PATH,
    icon: 'ph:file-text',
    color: '#334155',
  },
  {
    label: PRIVACY_POLICY_TITLE,
    to: PRIVACY_POLICY_PATH,
    icon: 'ph:shield-check',
    color: '#059669',
  },
  {
    label: 'Student eligibility & age',
    to: STUDENT_ELIGIBILITY_PATH,
    icon: 'ph:identification-card',
    color: '#06b6d4',
  },
  {
    label: 'Account suspension & ban',
    to: ACCOUNT_SUSPENSION_POLICY_PATH,
    icon: 'ph:prohibit',
    color: '#d97706',
  },
  {
    label: 'Session safety & conduct',
    to: SESSION_SAFETY_POLICY_PATH,
    icon: 'ph:shield-checkered',
    color: '#0d9488',
  },
  {
    label: 'Reviews & ratings',
    to: REVIEWS_RATINGS_POLICY_PATH,
    icon: 'ph:star',
    color: '#eab308',
  },
  {
    label: 'Booking & payment terms',
    to: BOOKING_PAYMENT_TERMS_PATH,
    icon: 'ph:receipt',
    color: '#f59e0b',
  },
  {
    label: 'Student no-show policy',
    to: STUDENT_NO_SHOW_POLICY_PATH,
    icon: 'ph:clock-countdown',
    color: '#8b5cf6',
  },
  {
    label: 'Tutor refund policy',
    to: TUTOR_REFUND_POLICY_PATH,
    icon: 'ph:arrow-counter-clockwise',
    color: '#f43f5e',
  },
  {
    label: 'Parent verification terms',
    to: PARENT_VERIFICATION_TERMS_PATH,
    icon: 'ph:identification-badge',
    color: '#a855f7',
  },
] as const

export function HelpPolicyResources({ variant, linkClassName }: HelpPolicyResourcesProps) {
  const roleLinks = ROLE_LINKS[variant]

  return (
    <div className="help-policy-resources">
      <div className="glass-card" style={{ padding: 22 }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Icon icon="ph:scales-fill" style={{ color: '#8b5cf6', fontSize: 16 }} />
          Policies & legal
        </div>
        <SuspensionBanRefundEffectNote variant="compact" className="help-policy-resources__note" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {POLICY_RESOURCES.map((item) => (
            <Link key={item.to} to={item.to} className={linkClassName}>
              <Icon icon={item.icon} style={{ fontSize: 16, color: item.color }} />
              <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>{item.label}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="glass-card" style={{ padding: 22 }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Icon icon="ph:book-open-text-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
          Your dashboard
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {roleLinks.map((item) => (
            <Link key={item.to} to={item.to} className={linkClassName}>
              <Icon icon={item.icon} style={{ fontSize: 16, color: item.color }} />
              <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>{item.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

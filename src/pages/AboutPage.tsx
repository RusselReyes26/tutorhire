import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { LegalDocumentLayout } from '@/components/legal/LegalDocumentLayout'
import { TutorHireRobot } from '@/components/tutorial/TutorHireRobot'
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
import '@/styles/about-page.css'

export function AboutPage() {
  return (
    <LegalDocumentLayout
      variant="article"
      title={ABOUT_TITLE}
      subtitle="What TutorHire is, who it is for, and the team behind the platform."
      eyebrow="About TutorHire"
      eyebrowIcon="ph:info"
      meta="Rosario, Batangas · 2026"
      heroAside={
        <div className="about-hero-mascot">
          <div className="about-hero-mascot-glow" aria-hidden />
          <TutorHireRobot className="tutorhire-robot--about" />
        </div>
      }
      relatedLinks={[
        { label: 'Home', to: '/' },
        { label: 'Create an account', to: '/register' },
        { label: 'Terms of Service', to: TERMS_OF_SERVICE_PATH },
        { label: 'Privacy Policy', to: PRIVACY_POLICY_PATH },
        { label: 'Booking & payment terms', to: BOOKING_PAYMENT_TERMS_PATH },
      ]}
    >
      <div className="about-page">
        <section className="about-lead glass-card">
          {ABOUT_INTRO.map((paragraph) => (
            <p key={paragraph.slice(0, 40)}>{paragraph}</p>
          ))}
        </section>

        <section className="about-block">
          <h2 className="about-block-title">What TutorHire is</h2>
          <div className="about-lead about-lead--soft glass-card">
            {ABOUT_WHAT_IT_IS.map((paragraph) => (
              <p key={paragraph.slice(0, 40)}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section className="about-block">
          <h2 className="about-block-title">Who it is for</h2>
          <div className="about-audience-grid">
            {ABOUT_WHO_IT_IS_FOR.map((item) => (
              <article key={item.title} className="about-audience-card glass-card">
                <span
                  className="about-audience-icon"
                  style={{ background: item.tint, color: item.color }}
                >
                  <Icon icon={item.icon} width={22} />
                </span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="about-block">
          <h2 className="about-block-title">What you can do</h2>
          <div className="about-feature-grid">
            {ABOUT_PLATFORM_FEATURES.map((item) => (
              <div key={item.label} className="about-feature-item glass-card">
                <span className="about-feature-icon">
                  <Icon icon={item.icon} width={18} />
                </span>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="about-block">
          <h2 className="about-block-title">Who built TutorHire</h2>
          <p className="about-team-note">{ABOUT_PROJECT_NOTE}</p>
          <div className="about-team-grid">
            {ABOUT_TEAM.map((member) => (
              <article key={member.name} className="about-team-card glass-card">
                <div className="about-team-avatar" aria-hidden>
                  {member.initials}
                </div>
                <div>
                  <div className="about-team-name">{member.name}</div>
                  <div className="about-team-role">{member.role}</div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="about-block about-contact glass-card">
          <h2 className="about-block-title">
            Contact
          </h2>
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
        </section>
      </div>
    </LegalDocumentLayout>
  )
}

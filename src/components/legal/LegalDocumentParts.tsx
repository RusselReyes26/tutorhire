import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface LegalDocumentIntroProps {
  paragraphs: readonly string[]
}

export function LegalDocumentIntro({ paragraphs }: LegalDocumentIntroProps) {
  return (
    <div className="legal-doc__intro">
      {paragraphs.map((paragraph) => (
        <p key={paragraph.slice(0, 48)}>{paragraph}</p>
      ))}
    </div>
  )
}

interface LegalDocumentSectionProps {
  id?: string
  title: string
  paragraphs?: readonly string[]
  children?: ReactNode
}

export function LegalDocumentSection({ id, title, paragraphs = [], children }: LegalDocumentSectionProps) {
  return (
    <section id={id} className="legal-doc__section">
      <h2 className="legal-doc__section-title">{title}</h2>
      {paragraphs.map((paragraph) => (
        <p key={paragraph.slice(0, 40)}>{paragraph}</p>
      ))}
      {children}
    </section>
  )
}

interface LegalDocumentListSectionProps {
  title: string
  items: readonly string[]
}

export function LegalDocumentListSection({ title, items }: LegalDocumentListSectionProps) {
  return (
    <section className="legal-doc__section">
      <h2 className="legal-doc__section-title">{title}</h2>
      <ul className="legal-doc__list">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  )
}

type CalloutVariant = 'default' | 'warning' | 'info' | 'violet' | 'rose'

interface LegalDocumentCalloutProps {
  title: string
  variant?: CalloutVariant
  paragraphs?: readonly string[]
  items?: readonly string[]
  children?: ReactNode
  id?: string
}

export function LegalDocumentCallout({
  title,
  variant = 'default',
  paragraphs = [],
  items = [],
  children,
  id,
}: LegalDocumentCalloutProps) {
  return (
    <section
      id={id}
      className={`legal-doc__callout legal-doc__callout--${variant}${id ? ' scroll-mt-24' : ''}`}
    >
      <h2 className="legal-doc__callout-title">{title}</h2>
      {paragraphs.map((paragraph) => (
        <p key={paragraph.slice(0, 40)}>{paragraph}</p>
      ))}
      {items.length > 0 && (
        <ul className="legal-doc__list">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {children}
    </section>
  )
}

interface LegalInlineLinkProps {
  to: string
  children: ReactNode
}

export function LegalInlineLink({ to, children }: LegalInlineLinkProps) {
  return (
    <Link to={to} className="legal-doc__inline-link">
      {children}
    </Link>
  )
}

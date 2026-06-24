import { Icon } from '@iconify/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  PARENT_HELP_CATEGORIES,
  PARENT_HELP_FAQS,
  PARENT_HELP_POPULAR_SEARCHES,
  type ParentHelpFaq,
} from '@/data/parentHelpContent'
import { HelpSupportTicketSection } from '@/components/help/HelpSupportTicketSection'
import type { SupportTicketCategory } from '@/constants/supportTickets'
import '@/styles/parent-help.css'

function faqMatchesSearch(faq: ParentHelpFaq, query: string): boolean {
  if (!query) return true
  const haystack = `${faq.question} ${faq.searchTerms} ${faq.category}`.toLowerCase()
  return haystack.includes(query)
}

function FaqBadge({ badge }: { badge: ParentHelpFaq['badge'] }) {
  if (!badge) return null
  const label = badge === 'popular' ? 'Popular' : badge === 'new' ? 'New' : 'Urgent'
  return <span className={`parent-help-faq-tag ${badge}`}>{label}</span>
}

const POPULAR_LABELS: Record<(typeof PARENT_HELP_POPULAR_SEARCHES)[number], string> = {
  'link child': 'Link Child',
  'book a tutor': 'Book a Tutor',
  'cancel booking': 'Cancel Booking',
  payment: 'Payment',
}

export function ParentHelpPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [openFaqId, setOpenFaqId] = useState<string | null>(null)
  const heroSearchRef = useRef<HTMLInputElement>(null)

  const search = searchParams.get('q') ?? ''
  const ticketParam = searchParams.get('ticket')
  const ticketCategory =
    ticketParam === 'account_deletion' ? ('account_deletion' as SupportTicketCategory) : undefined
  const [autoOpenTicket, setAutoOpenTicket] = useState(Boolean(ticketCategory))
  const normalizedSearch = search.trim().toLowerCase()

  const visibleFaqs = useMemo(
    () => PARENT_HELP_FAQS.filter((faq) => faqMatchesSearch(faq, normalizedSearch)),
    [normalizedSearch],
  )

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault()
        heroSearchRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  function clearTicketParam() {
    if (ticketParam) {
      const next = new URLSearchParams(searchParams)
      next.delete('ticket')
      setSearchParams(next, { replace: true })
    }
    setAutoOpenTicket(false)
  }

  function setSearch(term: string) {
    setSearchParams(term ? { q: term } : {}, { replace: true })
    setOpenFaqId(null)
  }

  function toggleFaq(id: string) {
    setOpenFaqId((current) => (current === id ? null : id))
  }

  return (
    <div className="parent-help-page">
      <div className="parent-help-breadcrumb">
        <span style={{ color: 'var(--text-faint)' }}>Account</span>
        <Icon icon="ph:caret-right" style={{ color: 'var(--text-ghost)', fontSize: 10 }} />
        <span className="parent-help-breadcrumb-active">Help Center</span>
      </div>

      <div className="parent-help-hero">
        <div className="parent-help-hero-inner">
          <Icon icon="ph:lifebuoy-fill" style={{ fontSize: 40, color: '#06b6d4', display: 'block', margin: '0 auto 12px' }} />
          <h1 style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.03em', color: 'var(--text-primary)', lineHeight: 1.2, marginBottom: 8 }}>
            How can we help you?
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-faint)', marginBottom: 24, maxWidth: 480, marginLeft: 'auto', marginRight: 'auto' }}>
            Search our knowledge base or browse categories below
          </p>
          <div className="parent-help-search-wrap">
            <Icon icon="ph:magnifying-glass" className="parent-help-search-icon" />
            <input
              ref={heroSearchRef}
              type="search"
              placeholder="Search for answers... e.g. 'link child' or 'payment'"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search help articles"
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: 'var(--text-ghost)' }}>Popular:</span>
            {PARENT_HELP_POPULAR_SEARCHES.map((term) => (
              <button key={term} type="button" className="btn-ghost" style={{ fontSize: 10, padding: '4px 10px' }} onClick={() => setSearch(term)}>
                {POPULAR_LABELS[term]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <HelpSupportTicketSection
        variant="banner"
        initialCategory={ticketCategory}
        autoOpen={autoOpenTicket}
        onAutoOpenHandled={clearTicketParam}
      />

      <div className="help-page-body">
        <div className="help-page-main">
      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon icon="ph:squares-four" style={{ color: '#06b6d4', fontSize: 16 }} />
          Browse by Category
        </h2>
        <div className="parent-help-cat-grid">
          {PARENT_HELP_CATEGORIES.map((category) => (
            <button key={category.id} type="button" className="parent-help-cat" onClick={() => setSearch(category.searchTerms.split(' ')[0] ?? category.id)}>
              <div className="parent-help-cat-icon" style={{ background: category.iconBg }}>
                <Icon icon={category.icon} style={{ color: category.iconColor, fontSize: 20 }} />
              </div>
              <div>
                <div className="parent-help-cat-title">{category.title}</div>
                <div className="parent-help-cat-desc">{category.description}</div>
              </div>
              <span className="parent-help-cat-count">{category.articleCount} articles</span>
            </button>
          ))}
        </div>
      </section>

        <section>
          <h2 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon icon="ph:question-fill" style={{ color: '#f59e0b', fontSize: 16 }} />
            Frequently Asked Questions
          </h2>

          {visibleFaqs.length > 0 ? (
            <div className="parent-help-faq-grid">
              {visibleFaqs.map((faq) => {
                const open = openFaqId === faq.id
                return (
                  <div key={faq.id} className={`parent-help-faq-item${open ? ' open' : ''}`}>
                    <button type="button" className="parent-help-faq-q" onClick={() => toggleFaq(faq.id)} aria-expanded={open}>
                      <div className="parent-help-faq-q-icon">
                        <Icon icon="ph:plus" style={{ transition: 'transform 0.3s', transform: open ? 'rotate(45deg)' : undefined }} />
                      </div>
                      <span className="parent-help-faq-q-text">
                        {faq.question}
                        <FaqBadge badge={faq.badge} />
                      </span>
                    </button>
                    <div className={`parent-help-faq-a${open ? ' open' : ''}`}>
                      {faq.answerParagraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                      {faq.links && faq.links.length > 0 && (
                        <p>
                          {faq.links.map((link, index) => (
                            <span key={link.to}>
                              {index > 0 && ' · '}
                              <Link to={link.to}>{link.label}</Link>
                            </span>
                          ))}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <Icon icon="ph:magnifying-glass" style={{ fontSize: 36, color: 'var(--text-ghost)', display: 'block', margin: '0 auto 10px' }} />
              <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 4 }}>No matching articles found</div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>Try different keywords or browse categories above</div>
            </div>
          )}
        </section>
        </div>

        <aside className="help-page-sidebar">
          <div className="glass-card" style={{ padding: 22 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon icon="ph:rocket-launch-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
              Parent Quick Start
            </div>
            <div>
              <div className="parent-help-guide-step">
                <div className="parent-help-guide-num" style={{ background: 'rgba(6,182,212,0.1)', color: '#06b6d4' }}>1</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>Create your parent account at tutorhire.ph/register</div>
              </div>
              <div className="parent-help-guide-connector" />
              <div className="parent-help-guide-step">
                <div className="parent-help-guide-num" style={{ background: 'rgba(139,92,246,0.1)', color: '#8b5cf6' }}>2</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>Link your child on My Children using their student email</div>
              </div>
              <div className="parent-help-guide-connector" />
              <div className="parent-help-guide-step">
                <div className="parent-help-guide-num" style={{ background: 'rgba(16,185,129,0.1)', color: 'var(--success-text, #059669)' }}>3</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>Find a tutor and book a session for your child</div>
              </div>
              <div className="parent-help-guide-connector" />
              <div className="parent-help-guide-step">
                <div className="parent-help-guide-num" style={{ background: 'rgba(245,158,11,0.1)', color: '#d97706' }}>4</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>Submit GCash/Maya payment on Appointments</div>
              </div>
              <div className="parent-help-guide-connector" />
              <div className="parent-help-guide-step">
                <div className="parent-help-guide-num" style={{ background: 'rgba(6,182,212,0.1)', color: '#06b6d4' }}>5</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>Monitor appointments and assignments from your dashboard</div>
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: 22 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon icon="ph:book-open-text-fill" style={{ color: '#8b5cf6', fontSize: 16 }} />
              Resources
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Link to="/booking-payment-terms" className="parent-help-resource-link">
                <Icon icon="ph:receipt" style={{ fontSize: 16, color: '#f59e0b' }} />
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>Payment & Cancellation Terms</span>
              </Link>
              <Link to="/parent/children" className="parent-help-resource-link">
                <Icon icon="ph:users-three" style={{ fontSize: 16, color: '#8b5cf6' }} />
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>My Children</span>
              </Link>
              <Link to="/parent/appointments" className="parent-help-resource-link">
                <Icon icon="ph:calendar-dots" style={{ fontSize: 16, color: '#06b6d4' }} />
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>Appointments</span>
              </Link>
              <Link to="/parent/assignments" className="parent-help-resource-link">
                <Icon icon="ph:notebook" style={{ fontSize: 16, color: '#f43f5e' }} />
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>Assignments</span>
              </Link>
              <Link to="/parent/settings" className="parent-help-resource-link">
                <Icon icon="ph:shield-warning" style={{ fontSize: 16, color: 'var(--success-text, #059669)' }} />
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>My Reports (Settings)</span>
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

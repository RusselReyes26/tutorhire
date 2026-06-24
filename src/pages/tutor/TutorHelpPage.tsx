import { Icon } from '@iconify/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  TUTOR_HELP_CATEGORIES,
  TUTOR_HELP_FAQS,
  TUTOR_HELP_POPULAR_SEARCHES,
  type TutorHelpFaq,
} from '@/data/tutorHelpContent'
import { VERIFICATION_FEE } from '@/constants/verification'
import { HelpSupportTicketSection } from '@/components/help/HelpSupportTicketSection'
import type { SupportTicketCategory } from '@/constants/supportTickets'
import { useTutorShell } from '@/context/TutorShellContext'
import '@/styles/tutor-help.css'

function faqMatchesSearch(faq: TutorHelpFaq, query: string): boolean {
  if (!query) return true
  const haystack = `${faq.question} ${faq.searchTerms} ${faq.category}`.toLowerCase()
  return haystack.includes(query)
}

function FaqBadge({ badge }: { badge: TutorHelpFaq['badge'] }) {
  if (!badge) return null
  const label = badge === 'popular' ? 'Popular' : badge === 'new' ? 'New' : 'Sensitive'
  return <span className={`tutor-help-faq-tag ${badge}`}>{label}</span>
}

export function TutorHelpPage() {
  const { showToast } = useTutorShell()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [openFaqId, setOpenFaqId] = useState<string | null>(null)
  const heroSearchRef = useRef<HTMLInputElement>(null)

  const ticketParam = searchParams.get('ticket')
  const ticketCategory =
    ticketParam === 'account_deletion' ? ('account_deletion' as SupportTicketCategory) : undefined
  const [autoOpenTicket, setAutoOpenTicket] = useState(Boolean(ticketCategory))

  const normalizedSearch = search.trim().toLowerCase()

  const visibleFaqs = useMemo(
    () => TUTOR_HELP_FAQS.filter((faq) => faqMatchesSearch(faq, normalizedSearch)),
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

  function toggleFaq(id: string) {
    setOpenFaqId((current) => (current === id ? null : id))
  }

  function setSearchTerm(term: string) {
    setSearch(term)
    setOpenFaqId(null)
  }

  return (
    <div className="tutor-help-page">
      <div className="tutor-help-breadcrumb">
        <Link to="/tutor">Dashboard</Link>
        <Icon icon="ph:caret-right" style={{ color: 'var(--text-ghost)', fontSize: 10 }} />
        <span className="tutor-help-breadcrumb-active">Help Center</span>
      </div>

      <div className="tutor-help-hero">
        <div className="tutor-help-hero-inner">
          <Icon icon="ph:lifebuoy-fill" style={{ fontSize: 40, color: '#06b6d4', display: 'block', margin: '0 auto 12px' }} />
          <h1 style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.03em', color: 'var(--text-primary)', lineHeight: 1.2, marginBottom: 8 }}>
            How can we help you?
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-faint)', marginBottom: 24, maxWidth: 480, marginLeft: 'auto', marginRight: 'auto' }}>
            Search our knowledge base or browse categories below
          </p>
          <div className="tutor-help-search-wrap">
            <Icon icon="ph:magnifying-glass" className="tutor-help-search-icon" />
            <input
              ref={heroSearchRef}
              type="search"
              placeholder="Search for answers... e.g. 'how to verify' or 'cancel session'"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search help articles"
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, color: 'var(--text-ghost)' }}>Popular:</span>
            {TUTOR_HELP_POPULAR_SEARCHES.map((term) => (
              <button key={term} type="button" className="btn-ghost" style={{ fontSize: 10, padding: '4px 10px' }} onClick={() => setSearchTerm(term)}>
                {term === 'verify' ? 'Verification' : term === 'withdraw' ? 'Withdrawal' : term === 'pricing' ? 'Pricing' : 'Cancel Session'}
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
        <div className="tutor-help-cat-grid">
          {TUTOR_HELP_CATEGORIES.map((category) => (
            <button key={category.id} type="button" className="tutor-help-cat" onClick={() => setSearchTerm(category.searchTerms.split(' ')[0] ?? category.id)}>
              <div className="tutor-help-cat-icon" style={{ background: category.iconBg }}>
                <Icon icon={category.icon} style={{ color: category.iconColor, fontSize: 20 }} />
              </div>
              <div>
                <div className="tutor-help-cat-title">{category.title}</div>
                <div className="tutor-help-cat-desc">{category.description}</div>
              </div>
              <span className="tutor-help-cat-count">{category.articleCount} articles</span>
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
            <div className="tutor-help-faq-grid">
              {visibleFaqs.map((faq) => {
                const open = openFaqId === faq.id
                return (
                  <div key={faq.id} className={`tutor-help-faq-item${open ? ' open' : ''}`}>
                    <button type="button" className="tutor-help-faq-q" onClick={() => toggleFaq(faq.id)} aria-expanded={open}>
                      <div className="tutor-help-faq-q-icon">
                        <Icon icon="ph:plus" style={{ transition: 'transform 0.3s', transform: open ? 'rotate(45deg)' : undefined }} />
                      </div>
                      <span className="tutor-help-faq-q-text">
                        {faq.question}
                        <FaqBadge badge={faq.badge} />
                      </span>
                    </button>
                    <div className={`tutor-help-faq-a${open ? ' open' : ''}`}>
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
              Quick Start Guide
            </div>
            <div>
              <div className="tutor-help-guide-step">
                <div className="tutor-help-guide-num" style={{ background: 'rgba(6,182,212,0.1)', color: '#06b6d4' }}>1</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>Complete your tutor profile with subjects, rate, and bio</div>
              </div>
              <div className="tutor-help-guide-connector" />
              <div className="tutor-help-guide-step">
                <div className="tutor-help-guide-num" style={{ background: 'rgba(16,185,129,0.1)', color: 'var(--verified-text, #059669)' }}>2</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>Submit verification documents and pay the ₱{VERIFICATION_FEE} fee</div>
              </div>
              <div className="tutor-help-guide-connector" />
              <div className="tutor-help-guide-step">
                <div className="tutor-help-guide-num" style={{ background: 'rgba(139,92,246,0.1)', color: '#8b5cf6' }}>3</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>Set availability and session mode on your profile</div>
              </div>
              <div className="tutor-help-guide-connector" />
              <div className="tutor-help-guide-step">
                <div className="tutor-help-guide-num" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>4</div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>Start receiving bookings and teaching sessions</div>
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: 22 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon icon="ph:activity-fill" style={{ color: 'var(--verified-text, #059669)', fontSize: 16 }} />
              Platform Status
            </div>
            {['Platform', 'Video Calls', 'Payments', 'Messaging'].map((label, index, items) => (
              <div
                key={label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 0',
                  borderBottom: index < items.length - 1 ? '1px solid var(--border-subtle)' : undefined,
                }}
              >
                <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {index === 0 && <span className="tutor-help-status-dot" />}
                  {label}
                </span>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--verified-text, #059669)' }}>Operational</span>
              </div>
            ))}
            <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 8, background: 'var(--bg-hover)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon icon="ph:info" style={{ color: 'var(--info-text, #06b6d4)', fontSize: 13, flexShrink: 0 }} />
              <span style={{ fontSize: 10, color: 'var(--info-text, #06b6d4)', lineHeight: 1.5 }}>No incidents in the last 30 days.</span>
            </div>
          </div>

          <div className="glass-card" style={{ padding: 22 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon icon="ph:book-open-text-fill" style={{ color: '#8b5cf6', fontSize: 16 }} />
              Resources
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button type="button" className="tutor-help-resource-link" onClick={() => showToast('Tutor guidelines PDF — coming soon', 'ph:file-pdf')}>
                <Icon icon="ph:file-pdf" style={{ fontSize: 16, color: '#f43f5e' }} />
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>Tutor Guidelines PDF</span>
              </button>
              <Link to="/tutor/sessions" className="tutor-help-resource-link">
                <Icon icon="ph:video-camera" style={{ fontSize: 16, color: '#06b6d4' }} />
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>Session History</span>
              </Link>
              <button type="button" className="tutor-help-resource-link" onClick={() => showToast('Safety guidelines — coming soon', 'ph:shield-check')}>
                <Icon icon="ph:shield-check" style={{ fontSize: 16, color: 'var(--verified-text, #059669)' }} />
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>Safety & Community Guidelines</span>
              </button>
              <Link to="/tutor/verification/terms" className="tutor-help-resource-link">
                <Icon icon="ph:legal" style={{ fontSize: 16, color: '#f59e0b' }} />
                <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500 }}>Verification Terms</span>
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

import { Icon } from '@iconify/react'
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ParentStudentCard,
  type ParentStudentCardData,
} from '@/components/parent/ParentStudentCard'
import { ParentChildAddressForm } from '@/components/parent/ParentChildAddressForm'
import { ParentRelationshipBadge } from '@/components/parent/ParentRelationshipBadge'
import {
  UnlinkStudentModal,
  type UnlinkStudentTarget,
} from '@/components/parent/UnlinkStudentModal'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import { useParentShell } from '@/context/ParentShellContext'
import { listRatingsByRater } from '@/services/ratings'
import {
  getLinkedStudents,
  getPendingLinksForParent,
  linkStudentByEmail,
  unlinkStudent,
  type LinkedStudent,
} from '@/services/parents'
import type { ParentStudentLink } from '@/types/parentStudentLink'
import { getStudentProfile } from '@/services/students'
import type { Appointment } from '@/types/appointment'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { buildStudentProgress } from '@/utils/progressData'
import { getParentChildTheme } from '@/utils/parentChildTheme'
import { getInitials } from '@/utils/studentUi'
import { LegalPolicyModal } from '@/components/legal/LegalPolicyModal'
import { PARENT_LINK_RESPONSIBILITY_LABEL } from '@/constants/platformLegal'
import {
  getParentStudentRelationshipOption,
  PARENT_STUDENT_RELATIONSHIP_OPTIONS,
  type ParentStudentRelationship,
} from '@/constants/parentStudentRelationship'
import { isParentVerified } from '@/utils/parentVerification'
import '@/styles/parent-children.css'

function filterByStudent<T extends { studentId: string }>(items: T[], studentId: string): T[] {
  return items.filter((item) => item.studentId === studentId)
}

function tutorsForStudent(appointments: Appointment[], studentId: string): string[] {
  return [
    ...new Set(
      appointments
        .filter(
          (a) =>
            a.studentId === studentId &&
            (a.status === 'completed' || a.status === 'confirmed' || a.status === 'pending'),
        )
        .map((a) => a.tutorName)
        .filter(Boolean),
    ),
  ].slice(0, 6)
}

function matchesSearch(
  card: ParentStudentCardData,
  query: string,
): boolean {
  const haystack = `${card.displayName} ${card.email} ${card.gradeLabel} ${card.school}`.toLowerCase()
  return haystack.includes(query)
}

export function ManageChildrenPage() {
  const { profile } = useAuth()
  const { appointments, assignments, showToast } = useParentShell()
  const [searchParams, setSearchParams] = useSearchParams()
  const searchQuery = (searchParams.get('q') ?? '').trim().toLowerCase()
  const focusStudentId = searchParams.get('student')

  const [students, setStudents] = useState<LinkedStudent[]>([])
  const [pendingLinks, setPendingLinks] = useState<ParentStudentLink[]>([])
  const [profiles, setProfiles] = useState<Record<string, { grade: string; school: string }>>({})
  const [ratingsByUid, setRatingsByUid] = useState<Record<string, number[]>>({})
  const [email, setEmail] = useState('')
  const [birthdate, setBirthdate] = useState('')
  const [relationship, setRelationship] = useState<ParentStudentRelationship | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [linkError, setLinkError] = useState('')
  const [shakeInput, setShakeInput] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [unlinkTarget, setUnlinkTarget] = useState<UnlinkStudentTarget | null>(null)
  const [unlinking, setUnlinking] = useState(false)
  const [linkResponsibilityAccepted, setLinkResponsibilityAccepted] = useState(false)
  const [eligibilityPolicyOpen, setEligibilityPolicyOpen] = useState(false)

  const loadStudents = useCallback(async () => {
    if (!profile) return
    setLoading(true)
    try {
      const [linked, pending] = await Promise.all([
        getLinkedStudents(profile.uid),
        getPendingLinksForParent(profile.uid),
      ])
      setStudents(linked)
      setPendingLinks(pending)
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning-circle-fill')
    } finally {
      setLoading(false)
    }
  }, [profile, showToast])

  useEffect(() => {
    loadStudents()
  }, [loadStudents])

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (students.length === 0) {
      setProfiles({})
      setRatingsByUid({})
      return
    }

    let cancelled = false

    async function loadMeta() {
      const profileEntries = await Promise.all(
        students.map(async (student) => {
          const studentProfile = await getStudentProfile(student.uid).catch(() => null)
          return [
            student.uid,
            { grade: studentProfile?.grade ?? '', school: studentProfile?.school ?? '' },
          ] as const
        }),
      )
      const ratingEntries = await Promise.all(
        students.map(async (student) => {
          const ratings = await listRatingsByRater(student.uid).catch(() => [])
          return [student.uid, ratings.map((r) => r.rating)] as const
        }),
      )
      if (!cancelled) {
        setProfiles(Object.fromEntries(profileEntries))
        setRatingsByUid(Object.fromEntries(ratingEntries))
      }
    }

    loadMeta()
    return () => {
      cancelled = true
    }
  }, [students])

  const cards = useMemo((): ParentStudentCardData[] => {
    return students.map((student) => {
      const { color, colorAlt } = getParentChildTheme(student.displayName)
      const childAppts = filterByStudent(appointments, student.uid)
      const childAssigns = filterByStudent(assignments, student.uid)
      const progress = buildStudentProgress(
        childAppts,
        childAssigns,
        ratingsByUid[student.uid] ?? [],
      )
      const profile = profiles[student.uid]

      return {
        uid: student.uid,
        displayName: student.displayName,
        email: student.email,
        relationship: student.relationship,
        gradeLabel: profile?.grade ?? '',
        school: profile?.school ?? '',
        initials: getInitials(student.displayName),
        color,
        colorAlt,
        assignmentCompletionPct: progress.assignmentCompletionPct,
        sessionActivityPct: progress.sessionActivityPct,
        hasAssignments: progress.hasAssignments,
        sessions: progress.sessionsCompleted,
        totalHrs: progress.totalHrs,
        avgGrade: progress.avgGrade,
        streak: progress.dayStreak,
        subjects: progress.subjects.map((s) => s.name),
        tutors: tutorsForStudent(appointments, student.uid),
      }
    })
  }, [students, appointments, assignments, profiles, ratingsByUid])

  const filteredCards = useMemo(() => {
    if (!searchQuery) return cards
    return cards.filter((card) => matchesSearch(card, searchQuery))
  }, [cards, searchQuery])

  useEffect(() => {
    if (!focusStudentId || loading) return
    const el = document.getElementById(`parent-child-${focusStudentId}`)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [focusStudentId, loading, filteredCards])

  const summary = useMemo(() => {
    const grades = cards.map((c) => c.avgGrade).filter((g): g is number => g !== null)
    return {
      linked: cards.length,
      totalSessions: cards.reduce((sum, c) => sum + c.sessions, 0),
      avgGrade: grades.length
        ? Math.round(grades.reduce((a, b) => a + b, 0) / grades.length)
        : null,
      bestStreak: cards.reduce((max, c) => Math.max(max, c.streak), 0),
    }
  }, [cards])

  function showLinkError(message: string) {
    setLinkError(message)
    setShakeInput(true)
    window.setTimeout(() => setShakeInput(false), 400)
  }

  async function handleLink(event: FormEvent) {
    event.preventDefault()
    if (!profile) return

    if (!isParentVerified(profile)) {
      const status = profile.parentVerificationStatus ?? 'not_started'
      if (status === 'pending_review') {
        showLinkError(
          'Your parent ID verification is under review. You can link a child once approved.',
        )
      } else if (status === 'rejected') {
        showLinkError(
          'Your parent verification was declined. Resubmit from Parent Verification before linking.',
        )
      } else {
        showLinkError('Complete parent ID verification before linking a student account.')
      }
      return
    }

    const trimmed = email.trim()
    setLinkError('')

    if (!relationship) {
      showLinkError('Select your relationship to this student first.')
      return
    }

    if (!trimmed) {
      showLinkError('Please enter an email address.')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(trimmed)) {
      showLinkError('Please enter a valid email address.')
      return
    }

    if (students.some((s) => s.email.toLowerCase() === trimmed.toLowerCase())) {
      showLinkError('This student is already linked to your account.')
      return
    }

    if (pendingLinks.some((link) => link.studentEmail.toLowerCase() === trimmed.toLowerCase())) {
      showLinkError('A link request is already pending for this student.')
      return
    }

    if (!birthdate.trim()) {
      showLinkError("Enter the student's birthdate as shown on their profile.")
      return
    }

    if (!linkResponsibilityAccepted) {
      showLinkError('Please accept parent responsibility for the linked student.')
      return
    }

    setSubmitting(true)
    try {
      const link = await linkStudentByEmail(profile.uid, trimmed, birthdate.trim(), relationship)
      setPendingLinks((current) =>
        [...current, link].sort((a, b) => a.studentDisplayName.localeCompare(b.studentDisplayName)),
      )
      setEmail('')
      setBirthdate('')
      setRelationship(null)
      setLinkResponsibilityAccepted(false)
      showToast(
        `Link request sent to ${link.studentDisplayName}. They must confirm in Settings.`,
        'ph:paper-plane-tilt',
      )
    } catch (err) {
      showLinkError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  function openUnlinkModal(card: ParentStudentCardData) {
    setUnlinkTarget({
      uid: card.uid,
      displayName: card.displayName,
      email: card.email,
      gradeLabel: card.gradeLabel,
      initials: card.initials,
      color: card.color,
      colorAlt: card.colorAlt,
    })
  }

  async function confirmUnlink() {
    if (!profile || !unlinkTarget) return
    setUnlinking(true)
    try {
      await unlinkStudent(profile.uid, unlinkTarget.uid)
      setStudents((current) => current.filter((s) => s.uid !== unlinkTarget.uid))
      showToast(`${unlinkTarget.displayName} has been unlinked`, 'ph:link-break')
      setUnlinkTarget(null)
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : getFirebaseErrorMessage(err),
        'ph:warning-circle-fill',
      )
    } finally {
      setUnlinking(false)
    }
  }

  function clearSearch() {
    setSearchParams({}, { replace: true })
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading children..." size="sm" variant="parent" />
      </div>
    )
  }

  return (
    <>
      <div className="parent-children-header">
        <div className="parent-children-breadcrumb">
          <Link to="/parent" className="parent-children-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" style={{ color: 'var(--text-ghost)', fontSize: 10 }} />
          <span className="parent-children-breadcrumb-active">My Children</span>
        </div>
        <h1 className="parent-children-title">My Children</h1>
        <p className="parent-children-subtitle">
          Link student accounts to book sessions and monitor their progress
        </p>
      </div>

      {cards.length > 0 && (
        <div className="parent-children-stats">
          {[
            {
              value: summary.linked,
              label: 'Linked Students',
              icon: 'ph:users-three-fill',
              color: '#06b6d4',
              bg: 'rgba(6,182,212,.1)',
            },
            {
              value: summary.totalSessions,
              label: 'Total Sessions',
              icon: 'ph:video-camera-fill',
              color: '#8b5cf6',
              bg: 'rgba(139,92,246,.1)',
            },
            {
              value: summary.avgGrade !== null ? `${summary.avgGrade}%` : '—',
              label: 'Avg. Grade',
              icon: 'ph:trophy-fill',
              color: '#10b981',
              bg: 'rgba(16,185,129,.1)',
            },
            {
              value: `${summary.bestStreak}d`,
              label: 'Best Streak',
              icon: 'ph:fire-fill',
              color: '#f59e0b',
              bg: 'rgba(245,158,11,.1)',
            },
          ].map((stat) => (
            <div key={stat.label} className="glass-card parent-children-stat-card">
              <div className="parent-children-stat-icon" style={{ background: stat.bg }}>
                <Icon icon={stat.icon} style={{ color: stat.color, fontSize: 20 }} />
              </div>
              <div>
                <div className="parent-children-stat-value">{stat.value}</div>
                <div className="parent-children-stat-label">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="glass-card parent-children-link-card">
        <div className="parent-children-link-head">
          <div className="parent-children-link-icon">
            <Icon icon="ph:link-simple" style={{ color: '#06b6d4', fontSize: 18 }} />
          </div>
          <div>
            <div className="parent-children-link-title">Link a Student</div>
            <div className="parent-children-link-desc">
              {profile && isParentVerified(profile)
                ? 'Choose your relationship first, then enter their email and birthdate. They confirm in Settings.'
                : 'Complete parent ID verification before you can send a link request.'}
            </div>
          </div>
        </div>

        {profile && !isParentVerified(profile) ? (
          <div className="parent-children-verify-gate">
            <div className="parent-children-verify-gate-copy">
              <Icon icon="ph:shield-warning" width={18} style={{ color: '#f59e0b', flexShrink: 0 }} />
              <span>
                {(profile.parentVerificationStatus ?? 'not_started') === 'pending_review'
                  ? 'Your verification is under review. Linking unlocks after approval.'
                  : (profile.parentVerificationStatus ?? 'not_started') === 'rejected'
                    ? 'Your verification was declined. Resubmit to unlock linking.'
                    : 'Verified parents only can link student accounts for safety.'}
              </span>
            </div>
            <Link to="/parent/verification" className="btn-primary" style={{ height: 44 }}>
              <Icon icon="ph:identification-card" width={14} />
              {(profile.parentVerificationStatus ?? 'not_started') === 'pending_review'
                ? 'View verification status'
                : (profile.parentVerificationStatus ?? 'not_started') === 'rejected'
                  ? 'Resubmit verification'
                  : 'Go to Parent Verification'}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleLink} className="parent-children-link-form">
            <div className="parent-children-rel-step">
              <div className="parent-children-rel-step-label">
                <span className="parent-children-rel-step-num">1</span>
                How are you related to this student?
              </div>
              <div className="parent-children-rel-grid" role="radiogroup" aria-label="Relationship">
                {PARENT_STUDENT_RELATIONSHIP_OPTIONS.map((option) => {
                  const selected = relationship === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`parent-children-rel-option${selected ? ' is-selected' : ''}`}
                      style={
                        selected
                          ? {
                              borderColor: option.color,
                              background: option.tint,
                              boxShadow: `0 0 0 3px ${option.tint}`,
                            }
                          : undefined
                      }
                      onClick={() => {
                        setRelationship(option.id)
                        if (linkError) setLinkError('')
                      }}
                    >
                      <span
                        className="parent-children-rel-option-icon"
                        style={{ background: option.tint, color: option.color }}
                      >
                        <Icon icon={option.icon} width={16} />
                      </span>
                      <span className="parent-children-rel-option-label">{option.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div
              className={`parent-children-details-step${relationship ? ' is-open' : ''}`}
              style={
                relationship
                  ? {
                      borderColor: `${getParentStudentRelationshipOption(relationship).color}33`,
                      background: getParentStudentRelationshipOption(relationship).tint,
                    }
                  : undefined
              }
            >
              <div className="parent-children-rel-step-label">
                <span className="parent-children-rel-step-num">2</span>
                {relationship
                  ? `Student details · linking as ${getParentStudentRelationshipOption(relationship).label}`
                  : 'Student details'}
              </div>

              {!relationship ? (
                <p className="parent-children-details-hint">
                  Select a relationship above to unlock email and birthdate.
                </p>
              ) : (
                <>
                  <div className="parent-children-link-row" style={{ flexWrap: 'wrap' }}>
                    <div
                      className={`parent-children-link-input${linkError ? ' error' : ''}${shakeInput ? ' parent-children-shake' : ''}`}
                      style={{ flex: '1 1 220px' }}
                    >
                      <Icon icon="ph:envelope-simple" style={{ color: 'var(--text-faint)', fontSize: 16 }} />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          if (linkError) setLinkError('')
                        }}
                        placeholder="student@email.com"
                        autoComplete="off"
                      />
                    </div>
                    <div
                      className={`parent-children-link-input${linkError ? ' error' : ''}`}
                      style={{ flex: '0 1 160px' }}
                    >
                      <Icon icon="ph:cake" style={{ color: 'var(--text-faint)', fontSize: 16 }} />
                      <input
                        type="date"
                        value={birthdate}
                        onChange={(e) => {
                          setBirthdate(e.target.value)
                          if (linkError) setLinkError('')
                        }}
                        aria-label="Student birthdate"
                      />
                    </div>
                  </div>

                  <label className="parent-children-link-ack">
                    <input
                      type="checkbox"
                      checked={linkResponsibilityAccepted}
                      onChange={(e) => {
                        setLinkResponsibilityAccepted(e.target.checked)
                        if (linkError) setLinkError('')
                      }}
                    />
                    <span>
                      {PARENT_LINK_RESPONSIBILITY_LABEL}{' '}
                      <button
                        type="button"
                        className="parent-link"
                        style={{
                          fontWeight: 600,
                          textDecoration: 'underline',
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          font: 'inherit',
                        }}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setEligibilityPolicyOpen(true)
                        }}
                      >
                        Student eligibility policy
                      </button>
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary parent-children-link-submit"
                    style={{ height: 44 }}
                  >
                    <Icon
                      icon={submitting ? 'ph:spinner' : 'ph:paper-plane-tilt'}
                      width={14}
                      className={submitting ? 'spin' : ''}
                    />
                    {submitting ? 'Sending...' : 'Send link request'}
                  </button>
                </>
              )}
            </div>
          </form>
        )}
        {linkError && (
          <div className="parent-children-link-error">
            <Icon icon="ph:warning-circle-fill" width={15} />
            <span>{linkError}</span>
          </div>
        )}
      </div>

      {pendingLinks.length > 0 && (
        <div className="glass-card parent-children-pending-card">
          <div className="parent-children-pending-title">Pending link requests</div>
          {pendingLinks.map((link) => {
            const rel = getParentStudentRelationshipOption(link.relationship)
            return (
              <div key={link.id} className="parent-children-pending-row">
                <div
                  className="parent-children-pending-avatar"
                  style={{ background: `linear-gradient(135deg, ${rel.color}, ${rel.color}99)` }}
                >
                  <Icon icon={rel.icon} width={16} />
                </div>
                <div className="parent-children-pending-body">
                  <div className="parent-children-pending-name-row">
                    <span className="parent-children-pending-name">{link.studentDisplayName}</span>
                    <ParentRelationshipBadge relationship={link.relationship} />
                  </div>
                  <div className="parent-children-pending-meta">{link.studentEmail}</div>
                  {link.createdAt ? (
                    <div className="parent-children-pending-sent">
                      Sent{' '}
                      {new Date(link.createdAt).toLocaleString('en-PH', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </div>
                  ) : null}
                </div>
                <span className="parent-children-pending-status">Awaiting confirmation</span>
              </div>
            )
          })}
        </div>
      )}

      <div className="parent-children-list-head">
        <div className="parent-children-list-title">
          Linked Students
          <span className="parent-children-count-badge">
            {filteredCards.length}
            {searchQuery ? ' found' : ''}
          </span>
        </div>
      </div>

      {filteredCards.length === 0 ? (
        <div className="glass-card parent-children-empty">
          <div className="parent-children-empty-icon">
            <Icon
              icon={searchQuery ? 'ph:magnifying-glass' : 'ph:users-three'}
              style={{ fontSize: 28, color: 'var(--text-ghost)' }}
            />
          </div>
          <div className="parent-children-empty-title">
            {searchQuery ? 'No students found' : 'No linked students yet'}
          </div>
          <div className="parent-children-empty-desc">
            {searchQuery
              ? 'Try adjusting your search query to find the student you\'re looking for.'
              : 'Link your child\'s student account using their email address above to start monitoring their learning progress.'}
          </div>
          {searchQuery ? (
            <button type="button" className="btn-ghost" onClick={clearSearch} style={{ fontSize: 12 }}>
              <Icon icon="ph:x" width={13} />
              Clear Search
            </button>
          ) : (
            <div className="parent-children-tip">
              <Icon icon="ph:lightbulb-filament" style={{ color: '#f59e0b', fontSize: 16 }} />
              Your child needs a TutorHire student account first. Ask them to sign up, then link using
              their email.
            </div>
          )}
        </div>
      ) : (
        filteredCards.map((card) => (
          <div
            key={card.uid}
            id={`parent-child-${card.uid}`}
            className={`parent-children-card-stack${
              focusStudentId === card.uid ? ' is-focused' : ''
            }`}
          >
            <ParentStudentCard
              student={card}
              animate={mounted}
              onUnlink={() => openUnlinkModal(card)}
            />
            <ParentChildAddressForm studentId={card.uid} studentName={card.displayName} />
          </div>
        ))
      )}

      <UnlinkStudentModal
        student={unlinkTarget}
        open={unlinkTarget !== null}
        submitting={unlinking}
        onClose={() => {
          if (!unlinking) setUnlinkTarget(null)
        }}
        onConfirm={confirmUnlink}
      />
      <LegalPolicyModal
        kind={eligibilityPolicyOpen ? 'student-eligibility' : null}
        onClose={() => setEligibilityPolicyOpen(false)}
      />
    </>
  )
}

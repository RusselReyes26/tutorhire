import { Icon } from '@iconify/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AdminImageLightbox } from '@/components/admin/AdminImageLightbox'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAdminShell } from '@/context/AdminShellContext'
import { useAuth } from '@/context/AuthContext'
import {
  approveParentVerificationApplication,
  getAllParentVerificationApplications,
  rejectParentVerificationApplication,
} from '@/services/parentVerification'
import type { ParentVerificationApplication } from '@/types/parentVerification'
import { tutorAvatarStyle } from '@/utils/adminUi'
import {
  RESUBMIT_WINDOW_DAYS,
  buildParentVerificationDocEntries,
  canOpenInLightbox,
  formatApplicationShortId,
  formatVerificationSubmittedAt,
  getApplicationQueueStatusClass,
  getApplicationQueueStatusLabel,
  isViewableImageUrl,
  type VerificationQueueFilter,
} from '@/utils/adminVerificationDisplay'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/admin-verification.css'

type DetailTab = 'profile' | 'documents'

const QUEUE_FILTERS: { id: VerificationQueueFilter; label: string }[] = [
  { id: 'pending_review', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' },
]

function filterParentApps(
  applications: ParentVerificationApplication[],
  filter: VerificationQueueFilter,
): ParentVerificationApplication[] {
  if (filter === 'all') return applications
  return applications.filter((app) => app.status === filter)
}

function sortParentApps(applications: ParentVerificationApplication[]): ParentVerificationApplication[] {
  return [...applications].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
  )
}

function findNextPendingParent(
  applications: ParentVerificationApplication[],
  afterId?: string,
): ParentVerificationApplication | null {
  const pending = applications
    .filter((app) => app.status === 'pending_review' && app.id !== afterId)
    .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime())
  return pending[0] ?? null
}

function parentAvatar(app: Pick<ParentVerificationApplication, 'parentName' | 'parentId'>) {
  return tutorAvatarStyle({ displayName: app.parentName, uid: app.parentId })
}

export function AdminParentVerificationView({ embedded = false }: { embedded?: boolean }) {
  const { profile } = useAuth()
  const { showToast, refresh: refreshAdminStats } = useAdminShell()
  const [applications, setApplications] = useState<ParentVerificationApplication[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<VerificationQueueFilter>('pending_review')
  const [focusedIndex, setFocusedIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')
  const [approveTarget, setApproveTarget] = useState<ParentVerificationApplication | null>(null)
  const [declineTarget, setDeclineTarget] = useState<ParentVerificationApplication | null>(null)
  const [declineReason, setDeclineReason] = useState('')
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const selected = applications.find((app) => app.id === selectedId) ?? null

  const filteredApps = useMemo(
    () => sortParentApps(filterParentApps(applications, statusFilter)),
    [applications, statusFilter],
  )

  const pendingApps = useMemo(
    () =>
      statusFilter === 'pending_review' || statusFilter === 'all'
        ? sortParentApps(filteredApps.filter((app) => app.status === 'pending_review'))
        : [],
    [filteredApps, statusFilter],
  )

  const historyApps = useMemo(() => {
    if (statusFilter === 'pending_review') return []
    if (statusFilter === 'all') {
      return sortParentApps(filteredApps.filter((app) => app.status !== 'pending_review'))
    }
    return filteredApps
  }, [filteredApps, statusFilter])

  const listItems = useMemo(() => [...pendingApps, ...historyApps], [pendingApps, historyApps])

  const load = useCallback(async (): Promise<ParentVerificationApplication[]> => {
    setLoading(true)
    setError('')
    try {
      const apps = await getAllParentVerificationApplications()
      setApplications(apps)
      return apps
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
      return []
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    setFocusedIndex((current) => (listItems.length === 0 ? 0 : Math.min(current, listItems.length - 1)))
  }, [listItems])

  useEffect(() => {
    if (selectedId) return
    const row = listRef.current?.querySelector<HTMLElement>(`[data-verif-index="${focusedIndex}"]`)
    row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focusedIndex, selectedId, listItems])

  useEffect(() => {
    if (selectedId && !approveTarget && !declineTarget) {
      function onKeyDown(event: KeyboardEvent) {
        if (event.key === 'Escape') setSelectedId(null)
      }
      document.addEventListener('keydown', onKeyDown)
      return () => document.removeEventListener('keydown', onKeyDown)
    }

    if (approveTarget || declineTarget || listItems.length === 0) return

    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') return

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setFocusedIndex((current) => Math.min(current + 1, listItems.length - 1))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setFocusedIndex((current) => Math.max(current - 1, 0))
      } else if (event.key === 'Enter') {
        const app = listItems[focusedIndex]
        if (app) {
          event.preventDefault()
          setSelectedId(app.id)
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [selectedId, approveTarget, declineTarget, listItems, focusedIndex])

  function closeDetailModal() {
    setSelectedId(null)
  }

  function openApplication(appId: string, index?: number) {
    setSelectedId(appId)
    if (index !== undefined) setFocusedIndex(index)
  }

  function changeStatusFilter(filter: VerificationQueueFilter) {
    setStatusFilter(filter)
    setFocusedIndex(0)
  }

  async function openNextPending(afterId: string, apps: ParentVerificationApplication[]) {
    const next = findNextPendingParent(apps, afterId)
    if (next) {
      setStatusFilter('pending_review')
      setSelectedId(next.id)
      const index = sortParentApps(filterParentApps(apps, 'pending_review')).findIndex(
        (app) => app.id === next.id,
      )
      if (index >= 0) setFocusedIndex(index)
      showToast('Opened next pending application.', 'ph:arrow-right')
    } else {
      closeDetailModal()
    }
  }

  function openLightbox(src: string, alt: string) {
    if (!canOpenInLightbox(src)) {
      window.open(src, '_blank', 'noopener,noreferrer')
      return
    }
    setLightbox({ src, alt })
  }

  async function confirmApprove() {
    if (!profile || !approveTarget) return
    const processedId = approveTarget.id
    setActing(true)
    setError('')
    try {
      await approveParentVerificationApplication(processedId, approveTarget.parentId, profile.uid)
      showToast(`${approveTarget.parentName} is now a verified parent.`)
      setApproveTarget(null)
      const apps = await load()
      refreshAdminStats()
      await openNextPending(processedId, apps)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  async function confirmDecline() {
    if (!profile || !declineTarget || !declineReason.trim()) return
    const processedId = declineTarget.id
    setActing(true)
    setError('')
    try {
      await rejectParentVerificationApplication(
        processedId,
        declineTarget.parentId,
        profile.uid,
        declineReason,
      )
      showToast(`Application from ${declineTarget.parentName} was declined.`, 'ph:info')
      setDeclineTarget(null)
      setDeclineReason('')
      const apps = await load()
      refreshAdminStats()
      await openNextPending(processedId, apps)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  const declineAvatar = declineTarget ? parentAvatar(declineTarget) : null
  const showPendingCards = pendingApps.length > 0
  const showHistoryTable = historyApps.length > 0

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <LoadingSpinner label="Loading parent verification…" size="sm" variant="admin" />
      </div>
    )
  }

  return (
    <>
      {!embedded && (
        <AdminPageHeader
          badge="Admin Control Panel"
          title="Parent verification"
          subtitle="Review parent ID submissions."
        />
      )}

      {error && (
        <p className="admin-fade-in" style={{ fontSize: 13, color: 'var(--danger-text)', marginBottom: 16 }}>
          {error}
        </p>
      )}

      {applications.length === 0 ? (
        <div className="glass-card admin-verif-empty admin-fade-in admin-fd3">
          No parent verification applications yet.
        </div>
      ) : (
        <div className="admin-verif-queue-panel admin-fade-in admin-fd3">
          <div className="admin-verif-bar">
            <select
              className="admin-verif-select"
              aria-label="Filter applications"
              value={statusFilter}
              onChange={(event) => changeStatusFilter(event.target.value as VerificationQueueFilter)}
            >
              {QUEUE_FILTERS.map((filter) => (
                <option key={filter.id} value={filter.id}>
                  {filter.label}
                </option>
              ))}
            </select>
            <span className="admin-verif-bar-meta">{listItems.length} applications</span>
          </div>

          {listItems.length === 0 ? (
            <div className="admin-verif-empty">No applications in this view.</div>
          ) : (
            <div ref={listRef} className="admin-verif-list">
              {showPendingCards && (
                <div className="admin-verif-pending-section">
                  <div className="admin-verif-queue-grid">
                    {pendingApps.map((app, index) => (
                      <ParentApplicationCard
                        key={app.id}
                        app={app}
                        focused={focusedIndex === index}
                        dataIndex={index}
                        onOpen={() => openApplication(app.id, index)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {showHistoryTable && (
                <div className="admin-verif-history-section">
                  <div className="admin-verif-table-wrap">
                    <table className="admin-verif-table">
                      <thead>
                        <tr>
                          <th>Parent</th>
                          <th>ID type</th>
                          <th>Status</th>
                          <th>Submitted</th>
                          <th>Reference</th>
                          <th aria-hidden />
                        </tr>
                      </thead>
                      <tbody>
                        {historyApps.map((app, historyIndex) => {
                          const index = pendingApps.length + historyIndex
                          return (
                            <ParentApplicationTableRow
                              key={app.id}
                              app={app}
                              focused={focusedIndex === index}
                              dataIndex={index}
                              onOpen={() => openApplication(app.id, index)}
                            />
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {selected && (
        <div
          className="admin-verif-modal-overlay active"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDetailModal()
          }}
        >
          <div
            className="admin-verif-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="parent-verif-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <ParentVerificationDetailPanel
              app={selected}
              acting={acting}
              onClose={closeDetailModal}
              onApprove={() => setApproveTarget(selected)}
              onDecline={() => {
                setDeclineTarget(selected)
                setDeclineReason('')
              }}
              onOpenLightbox={openLightbox}
            />
          </div>
        </div>
      )}

      <AdminImageLightbox
        src={lightbox?.src ?? null}
        alt={lightbox?.alt}
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
      />

      {approveTarget && (
        <div
          className="admin-verif-modal-overlay active"
          onClick={(event) => {
            if (event.target === event.currentTarget) setApproveTarget(null)
          }}
        >
          <div className="admin-verif-modal" role="dialog" aria-labelledby="parent-approve-modal-title">
            <div className="admin-verif-modal-header">
              <h3 id="parent-approve-modal-title">Approve Application</h3>
              <button
                type="button"
                className="admin-verif-modal-close"
                onClick={() => setApproveTarget(null)}
                aria-label="Close"
              >
                <Icon icon="ph:x" style={{ fontSize: 16 }} />
              </button>
            </div>
            <div className="admin-verif-modal-body">
              <ParentApproveModalBody app={approveTarget} />
            </div>
            <div className="admin-verif-modal-footer">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setApproveTarget(null)}
                disabled={acting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-verif-btn-approve"
                onClick={() => void confirmApprove()}
                disabled={acting}
              >
                <Icon icon="ph:check-circle-fill" style={{ fontSize: 14 }} />
                {acting ? 'Approving…' : 'Confirm Approval'}
              </button>
            </div>
          </div>
        </div>
      )}

      {declineTarget && declineAvatar && (
        <div
          className="admin-verif-modal-overlay active"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setDeclineTarget(null)
              setDeclineReason('')
            }
          }}
        >
          <div className="admin-verif-modal" role="dialog" aria-labelledby="parent-decline-modal-title">
            <div className="admin-verif-modal-header">
              <h3 id="parent-decline-modal-title">Decline Application</h3>
              <button
                type="button"
                className="admin-verif-modal-close"
                onClick={() => {
                  setDeclineTarget(null)
                  setDeclineReason('')
                }}
                aria-label="Close"
              >
                <Icon icon="ph:x" style={{ fontSize: 16 }} />
              </button>
            </div>
            <div className="admin-verif-modal-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 11,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                    fontWeight: 700,
                    flexShrink: 0,
                    ...declineAvatar.style,
                  }}
                >
                  {declineAvatar.initials}
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                    {declineTarget.parentName}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>
                    {declineTarget.idType} · {formatApplicationShortId(declineTarget.id)}
                  </div>
                </div>
              </div>
              <div className="admin-verif-alert-danger" style={{ marginBottom: 16 }}>
                <Icon
                  icon="ph:warning-circle-fill"
                  style={{ color: 'var(--danger-text)', fontSize: 18, flexShrink: 0, marginTop: 1 }}
                />
                <div>
                  The parent will be notified and can resubmit within{' '}
                  <strong style={{ color: 'var(--text-secondary)' }}>{RESUBMIT_WINDOW_DAYS} days</strong>.
                </div>
              </div>
              <label className="admin-verif-detail-label" htmlFor="parent-decline-reason">
                Rejection reason <span style={{ color: 'var(--danger-text)' }}>*</span>
              </label>
              <textarea
                id="parent-decline-reason"
                className="admin-verif-form-textarea"
                rows={4}
                value={declineReason}
                onChange={(event) => setDeclineReason(event.target.value)}
                placeholder="Explain why this application is being declined…"
              />
            </div>
            <div className="admin-verif-modal-footer">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setDeclineTarget(null)
                  setDeclineReason('')
                }}
                disabled={acting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-verif-btn-decline"
                onClick={() => void confirmDecline()}
                disabled={acting || !declineReason.trim()}
              >
                <Icon icon="ph:x-circle" style={{ fontSize: 14 }} />
                {acting ? 'Declining…' : 'Decline Application'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function ParentApplicationCard({
  app,
  focused,
  dataIndex,
  onOpen,
}: {
  app: ParentVerificationApplication
  focused: boolean
  dataIndex: number
  onOpen: () => void
}) {
  const avatar = parentAvatar(app)

  return (
    <button
      type="button"
      data-verif-index={dataIndex}
      className={`admin-verif-app-card${focused ? ' focused' : ''}`}
      onClick={onOpen}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 9,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            fontWeight: 700,
            flexShrink: 0,
            ...avatar.style,
          }}
        >
          {avatar.initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {app.parentName}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
            {app.idType} · {app.email}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span className="font-mono" style={{ fontSize: 10, color: 'var(--text-ghost)' }} title={app.id}>
          {formatApplicationShortId(app.id)}
        </span>
        <span className={getApplicationQueueStatusClass(app.status)}>
          {getApplicationQueueStatusLabel(app.status)}
        </span>
      </div>
    </button>
  )
}

function ParentApplicationTableRow({
  app,
  focused,
  dataIndex,
  onOpen,
}: {
  app: ParentVerificationApplication
  focused: boolean
  dataIndex: number
  onOpen: () => void
}) {
  const avatar = parentAvatar(app)

  return (
    <tr
      data-verif-index={dataIndex}
      className={`admin-verif-table-row${focused ? ' focused' : ''}`}
      tabIndex={-1}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onOpen()
      }}
      role="button"
    >
      <td>
        <div className="admin-verif-table-tutor">
          <div className="admin-verif-table-avatar" style={avatar.style}>
            {avatar.initials}
          </div>
          <div className="admin-verif-table-tutor-text">
            <span className="admin-verif-table-name">{app.parentName}</span>
            <span className="admin-verif-table-email">{app.email}</span>
          </div>
        </div>
      </td>
      <td>{app.idType}</td>
      <td>
        <span className={getApplicationQueueStatusClass(app.status)}>
          {getApplicationQueueStatusLabel(app.status)}
        </span>
      </td>
      <td className="admin-verif-table-date">{formatVerificationSubmittedAt(app.submittedAt)}</td>
      <td className="font-mono admin-verif-table-ref">{formatApplicationShortId(app.id)}</td>
      <td className="admin-verif-table-chevron" aria-hidden>
        <Icon icon="ph:caret-right" style={{ fontSize: 14 }} />
      </td>
    </tr>
  )
}

function ParentApproveModalBody({ app }: { app: ParentVerificationApplication }) {
  const avatar = parentAvatar(app)

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            fontWeight: 700,
            ...avatar.style,
          }}
        >
          {avatar.initials}
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{app.parentName}</div>
          <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>{app.email}</div>
        </div>
      </div>
      <div className="admin-verif-alert-success">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <Icon icon="ph:shield-check-fill" style={{ color: 'var(--success-text)', fontSize: 20, flexShrink: 0 }} />
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--success-text)' }}>
            Parent account will be verified
          </div>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
          Upon approval, <strong style={{ color: 'var(--text-secondary)' }}>{app.parentName}</strong> can
          link children and book tutors for eligible students once those links are confirmed.
        </div>
      </div>
    </>
  )
}

function ParentVerificationDetailPanel({
  app,
  acting,
  onClose,
  onApprove,
  onDecline,
  onOpenLightbox,
}: {
  app: ParentVerificationApplication
  acting: boolean
  onClose: () => void
  onApprove: () => void
  onDecline: () => void
  onOpenLightbox: (src: string, alt: string) => void
}) {
  const [detailTab, setDetailTab] = useState<DetailTab>('profile')
  const avatar = parentAvatar(app)
  const docEntries = buildParentVerificationDocEntries(app)
  const isPending = app.status === 'pending_review'

  useEffect(() => {
    setDetailTab('profile')
  }, [app.id])

  return (
    <>
      <div className="admin-verif-detail-modal-header">
        <div className="admin-verif-detail-modal-identity">
          <div className="admin-verif-detail-modal-avatar" style={avatar.style}>
            {avatar.initials}
          </div>
          <div className="admin-verif-detail-modal-title-block">
            <div className="admin-verif-detail-modal-title-row">
              <h2 id="parent-verif-detail-title">{app.legalName}</h2>
              <span className={getApplicationQueueStatusClass(app.status)}>
                {isPending ? 'Pending review' : getApplicationQueueStatusLabel(app.status)}
              </span>
            </div>
            <p className="admin-verif-detail-modal-meta">
              <span className="font-mono" title={app.id}>
                {formatApplicationShortId(app.id)}
              </span>
              <span aria-hidden>·</span>
              <span>{app.email}</span>
              <span aria-hidden>·</span>
              <span>Submitted {formatVerificationSubmittedAt(app.submittedAt)}</span>
            </p>
          </div>
        </div>
        <button type="button" className="admin-verif-modal-close" onClick={onClose} aria-label="Close">
          <Icon icon="ph:x" style={{ fontSize: 16 }} />
        </button>
      </div>

      <div className="admin-verif-detail-tabs" role="tablist" aria-label="Application sections">
        {(
          [
            { id: 'profile' as const, label: 'Profile', icon: 'ph:user-circle' },
            { id: 'documents' as const, label: 'Documents', icon: 'ph:folder-open' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={detailTab === tab.id}
            className={`admin-verif-detail-tab${detailTab === tab.id ? ' active' : ''}`}
            onClick={() => setDetailTab(tab.id)}
          >
            <Icon icon={tab.icon} style={{ fontSize: 15 }} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="admin-verif-detail-modal-body">
        {detailTab === 'profile' && (
          <>
            <dl className="admin-verif-detail-dl">
              <div>
                <dt>Legal Name</dt>
                <dd>{app.legalName}</dd>
              </div>
              <div>
                <dt>Display name</dt>
                <dd>{app.parentName}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd className="font-mono">{app.phone}</dd>
              </div>
              <div>
                <dt>ID Type</dt>
                <dd>{app.idType}</dd>
              </div>
              <div className="admin-verif-detail-dl--full">
                <dt>Address</dt>
                <dd>{app.address}</dd>
              </div>
            </dl>

            {app.status === 'rejected' && app.rejectionReason && (
              <section className="admin-verif-detail-section admin-verif-detail-section--danger">
                <h3 className="admin-verif-detail-section-title">
                  <Icon icon="ph:warning-circle" style={{ color: 'var(--danger-text)', fontSize: 16 }} />
                  Rejection reason
                </h3>
                <p className="admin-verif-detail-value">{app.rejectionReason}</p>
                {app.reviewedAt && (
                  <p className="admin-verif-detail-reviewed">
                    Reviewed {formatVerificationSubmittedAt(app.reviewedAt)}
                  </p>
                )}
              </section>
            )}

            {app.status === 'approved' && app.reviewedAt && (
              <section className="admin-verif-detail-section admin-verif-detail-section--success">
                <p className="admin-verif-detail-reviewed">
                  Approved {formatVerificationSubmittedAt(app.reviewedAt)}
                </p>
              </section>
            )}
          </>
        )}

        {detailTab === 'documents' && (
          <div className="admin-verif-doc-grid">
            {docEntries.map((doc) => (
              <ParentDocThumb
                key={`${doc.label}-${doc.url}`}
                label={doc.label}
                url={doc.url}
                onOpen={onOpenLightbox}
              />
            ))}
            {docEntries.length === 0 && (
              <p className="admin-verif-detail-reviewed">No documents uploaded.</p>
            )}
          </div>
        )}
      </div>

      <div className="admin-verif-detail-modal-footer">
        <button type="button" className="btn-ghost" onClick={onClose} disabled={acting}>
          Close
        </button>
        {isPending && (
          <div className="admin-verif-detail-modal-actions">
            <button type="button" className="admin-verif-btn-decline" onClick={onDecline} disabled={acting}>
              <Icon icon="ph:x-circle" style={{ fontSize: 15 }} />
              Decline
            </button>
            <button type="button" className="admin-verif-btn-approve" onClick={onApprove} disabled={acting}>
              <Icon icon="ph:check-circle-fill" style={{ fontSize: 15 }} />
              Approve
            </button>
          </div>
        )}
      </div>
    </>
  )
}

function ParentDocThumb({
  label,
  url,
  onOpen,
}: {
  label: string
  url: string
  onOpen: (src: string, alt: string) => void
}) {
  const [broken, setBroken] = useState(false)

  if (!url) return null

  return (
    <div>
      <div
        style={{
          fontSize: 10,
          fontWeight: 600,
          color: 'var(--text-faint)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          marginBottom: 6,
        }}
      >
        {label}
      </div>
      {broken || !isViewableImageUrl(url) ? (
        <button
          type="button"
          className="admin-verif-doc-placeholder"
          onClick={() => onOpen(url, label)}
          style={{ cursor: 'pointer', fontFamily: 'inherit' }}
        >
          {canOpenInLightbox(url) ? `View ${label}` : `Open ${label}`}
        </button>
      ) : (
        <img
          src={url}
          alt={label}
          className="admin-verif-doc-thumb"
          onClick={() => onOpen(url, label)}
          onError={() => setBroken(true)}
        />
      )}
    </div>
  )
}

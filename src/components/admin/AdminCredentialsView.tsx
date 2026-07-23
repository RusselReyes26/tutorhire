import { Icon } from '@iconify/react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AdminImageLightbox } from '@/components/admin/AdminImageLightbox'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAdminShell } from '@/context/AdminShellContext'
import { useAuth } from '@/context/AuthContext'
import { getCredentialFileViewUrl, getSubmissionDownloadUrl } from '@/services/storage'
import {
  approveTutorCredential,
  listPendingCredentialReviews,
  rejectTutorCredential,
} from '@/services/tutorCredentials'
import {
  approveTutorProfilePhoto,
  listPendingProfilePhotoReviews,
  rejectTutorProfilePhoto,
} from '@/services/tutorProfilePhotos'
import type { PendingCredentialReview } from '@/types/tutorCredential'
import type { PendingProfilePhotoReview } from '@/types/tutorProfilePhoto'
import {
  type CredentialQueueFilter,
  type CredentialQueueItem,
  buildCredentialQueue,
  countCredentialQueue,
  filterCredentialQueue,
  formatCredentialSubmittedAt,
  getQueueItemSubtitle,
  getQueueItemTitle,
  getQueueItemTypeClass,
  getQueueItemTypeLabel,
} from '@/utils/adminCredentialsDisplay'
import { canOpenInLightbox, isViewableImageUrl } from '@/utils/adminVerificationDisplay'
import { tutorAvatarStyle } from '@/utils/adminUi'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { getTutorAvatarUrl } from '@/utils/tutorProfilePhoto'
import { isCredentialImage, isCredentialPdf } from '@/utils/tutorCredentials'
import '@/styles/admin-verification.css'

const CRED_NOTICE_COLLAPSED_KEY = 'tutorhire-admin-cred-notice-collapsed'

type CredDetailTab = 'details' | 'document'

const QUEUE_FILTERS: { id: CredentialQueueFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'photo', label: 'Photos' },
  { id: 'credential', label: 'Certificates' },
]

export function AdminCredentialsView() {
  const { profile } = useAuth()
  const { showToast, refresh: refreshAdminStats } = useAdminShell()
  const [photos, setPhotos] = useState<PendingProfilePhotoReview[]>([])
  const [credentials, setCredentials] = useState<PendingCredentialReview[]>([])
  const [filter, setFilter] = useState<CredentialQueueFilter>('all')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [focusedIndex, setFocusedIndex] = useState(0)
  const [noticeCollapsed, setNoticeCollapsed] = useState(
    () => localStorage.getItem(CRED_NOTICE_COLLAPSED_KEY) === '1',
  )
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')

  const [approveTarget, setApproveTarget] = useState<CredentialQueueItem | null>(null)
  const [declineTarget, setDeclineTarget] = useState<CredentialQueueItem | null>(null)
  const [declineReason, setDeclineReason] = useState('')
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const allItems = useMemo(() => buildCredentialQueue(photos, credentials), [photos, credentials])
  const filteredItems = useMemo(() => filterCredentialQueue(allItems, filter), [allItems, filter])
  const counts = useMemo(() => countCredentialQueue(allItems), [allItems])
  const selected = filteredItems.find((entry) => entry.key === selectedKey) ?? null

  const load = useCallback(async (): Promise<CredentialQueueItem[]> => {
    setLoading(true)
    setError('')
    try {
      const [photoQueue, credentialQueue] = await Promise.all([
        listPendingProfilePhotoReviews(),
        listPendingCredentialReviews(),
      ])
      setPhotos(photoQueue)
      setCredentials(credentialQueue)
      return buildCredentialQueue(photoQueue, credentialQueue)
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
    setFocusedIndex((current) => (filteredItems.length === 0 ? 0 : Math.min(current, filteredItems.length - 1)))
  }, [filteredItems])

  useEffect(() => {
    if (selectedKey) return
    const row = listRef.current?.querySelector<HTMLElement>(`[data-cred-index="${focusedIndex}"]`)
    row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focusedIndex, selectedKey, filteredItems])

  useEffect(() => {
    if (selectedKey && !approveTarget && !declineTarget) {
      function onKeyDown(event: KeyboardEvent) {
        if (event.key === 'Escape') setSelectedKey(null)
      }
      document.addEventListener('keydown', onKeyDown)
      return () => document.removeEventListener('keydown', onKeyDown)
    }

    if (approveTarget || declineTarget || filteredItems.length === 0) return

    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') return

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setFocusedIndex((current) => Math.min(current + 1, filteredItems.length - 1))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setFocusedIndex((current) => Math.max(current - 1, 0))
      } else if (event.key === 'Enter') {
        const entry = filteredItems[focusedIndex]
        if (entry) {
          event.preventDefault()
          setSelectedKey(entry.key)
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [selectedKey, approveTarget, declineTarget, filteredItems, focusedIndex])

  function closeDetailModal() {
    setSelectedKey(null)
  }

  function openItem(key: string, index?: number) {
    setSelectedKey(key)
    if (index !== undefined) setFocusedIndex(index)
  }

  function changeFilter(next: CredentialQueueFilter) {
    setFilter(next)
    setFocusedIndex(0)
  }

  function toggleNotice() {
    setNoticeCollapsed((current) => {
      const next = !current
      localStorage.setItem(CRED_NOTICE_COLLAPSED_KEY, next ? '1' : '0')
      return next
    })
  }

  async function openNextPending(afterKey: string, items: CredentialQueueItem[]) {
    const visible = filterCredentialQueue(items, filter)
    const index = visible.findIndex((entry) => entry.key === afterKey)
    const next = visible[index + 1] ?? visible[index - 1]
    if (next) {
      setSelectedKey(next.key)
      const nextIndex = visible.findIndex((entry) => entry.key === next.key)
      if (nextIndex >= 0) setFocusedIndex(nextIndex)
      showToast('Opened next pending submission.', 'ph:arrow-right')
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

  function openCredentialLightbox(item: PendingCredentialReview) {
    const src = isCredentialPdf(item.mimeType, item.fileName)
      ? getCredentialFileViewUrl(item.fileUrl, item.mimeType, item.fileName)
      : item.fileUrl
    openLightbox(src, item.title)
  }

  async function confirmApprove() {
    if (!profile || !approveTarget) return
    const processedKey = approveTarget.key
    setActing(true)
    setError('')
    try {
      if (approveTarget.kind === 'photo') {
        await approveTutorProfilePhoto(approveTarget.item.tutorId, profile.uid)
        showToast(`Profile photo approved for ${approveTarget.item.tutorName}.`)
      } else {
        await approveTutorCredential(
          approveTarget.item.tutorId,
          approveTarget.item.id,
          profile.uid,
        )
        showToast(`Credential "${approveTarget.item.title}" approved for ${approveTarget.item.tutorName}.`)
      }
      setApproveTarget(null)
      const items = await load()
      refreshAdminStats()
      await openNextPending(processedKey, items)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  async function confirmDecline() {
    if (!profile || !declineTarget || !declineReason.trim()) return
    const processedKey = declineTarget.key
    setActing(true)
    setError('')
    try {
      if (declineTarget.kind === 'photo') {
        await rejectTutorProfilePhoto(declineTarget.item.tutorId, profile.uid, declineReason)
        showToast(`Profile photo from ${declineTarget.item.tutorName} was declined.`, 'ph:info')
      } else {
        await rejectTutorCredential(
          declineTarget.item.tutorId,
          declineTarget.item.id,
          profile.uid,
          declineReason,
        )
        showToast(`Credential "${declineTarget.item.title}" was declined.`, 'ph:info')
      }
      setDeclineTarget(null)
      setDeclineReason('')
      const items = await load()
      refreshAdminStats()
      await openNextPending(processedKey, items)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  const declineAvatar = declineTarget
    ? tutorAvatarStyle({
        displayName:
          declineTarget.kind === 'photo'
            ? declineTarget.item.tutorName
            : declineTarget.item.tutorName,
        uid: declineTarget.item.tutorId,
      })
    : null

  return (
    <>
      <AdminPageHeader
        badge="Admin Control Panel"
        title="Credentials"
        subtitle="Approve tutor profile photos and public certificates before they go live."
        actions={
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              background: 'var(--bg-input)',
              border: '1px solid var(--border-light)',
              borderRadius: 9,
              fontSize: 12,
              color: 'var(--text-faint)',
            }}
          >
            <Icon icon="ph:info" style={{ fontSize: 14 }} />
            {counts.photos} photos · {counts.credentials} certificates
          </div>
        }
      />

      <div className={`admin-verif-notice admin-fade-in admin-fd2${noticeCollapsed ? ' collapsed' : ''}`}>
        <Icon icon="ph:scroll-fill" style={{ color: 'var(--info-text)', fontSize: 20, flexShrink: 0 }} />
        {!noticeCollapsed && (
          <p className="admin-verif-notice-text">
            <strong>Public profile review</strong> — Profile photos replace the default avatar on Find Tutors and tutor
            profiles. Approved certificates appear in the tutor&apos;s public credentials section. Declined submissions
            stay on the tutor&apos;s account with your feedback so they can fix and resubmit.
          </p>
        )}
        <button
          type="button"
          className="admin-verif-notice-toggle"
          onClick={toggleNotice}
          aria-expanded={!noticeCollapsed}
        >
          <Icon icon={noticeCollapsed ? 'ph:info' : 'ph:caret-up'} style={{ fontSize: 14 }} />
          {noticeCollapsed ? 'About credentials' : 'Hide'}
        </button>
      </div>

      {error && (
        <p className="admin-fade-in" style={{ fontSize: 13, color: 'var(--danger-text)', marginBottom: 16 }}>
          {error}
        </p>
      )}

      {loading ? (
        <LoadingSpinner label="Loading credential queue…" size="sm" />
      ) : allItems.length === 0 ? (
        <div className="glass-card admin-verif-empty admin-fade-in admin-fd3">
          No pending profile photos or credentials.
        </div>
      ) : (
        <div className="admin-verif-queue-panel admin-fade-in admin-fd3">
          <div className="admin-verif-queue-toolbar">
            <div className="admin-verif-filter-tabs" role="tablist" aria-label="Filter submissions">
              {QUEUE_FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  className={`admin-verif-filter-tab${filter === tab.id ? ' active' : ''}`}
                  onClick={() => changeFilter(tab.id)}
                >
                  {tab.label}
                  <span className="admin-verif-filter-count">
                    {tab.id === 'all' ? counts.total : tab.id === 'photo' ? counts.photos : counts.credentials}
                  </span>
                </button>
              ))}
            </div>
            {filteredItems.length > 0 && !selectedKey && (
              <p className="admin-verif-kbd-hint">
                <Icon icon="ph:keyboard" style={{ fontSize: 13 }} />
                ↑↓ navigate · Enter open
              </p>
            )}
          </div>

          {filteredItems.length === 0 ? (
            <div className="admin-verif-empty">
              {filter === 'photo'
                ? 'No pending profile photos.'
                : filter === 'credential'
                  ? 'No pending certificates.'
                  : 'No pending profile photos or credentials.'}
            </div>
          ) : (
            <div ref={listRef} className="admin-verif-list">
              <div className="admin-verif-pending-section">
                <div className="admin-verif-queue-grid">
                  {filteredItems.map((entry, index) => (
                    <CredentialQueueCard
                      key={entry.key}
                      entry={entry}
                      focused={focusedIndex === index}
                      dataIndex={index}
                      onOpen={() => openItem(entry.key, index)}
                    />
                  ))}
                </div>
              </div>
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
            aria-labelledby="cred-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <CredentialDetailModalPanel
              entry={selected}
              acting={acting}
              onClose={closeDetailModal}
              onApprove={() => setApproveTarget(selected)}
              onDecline={() => {
                setDeclineTarget(selected)
                setDeclineReason('')
              }}
              onOpenLightbox={openLightbox}
              onOpenCredentialLightbox={openCredentialLightbox}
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
        <ModalOverlay onClose={() => setApproveTarget(null)}>
          <div className="admin-verif-modal" role="dialog" aria-labelledby="cred-approve-title">
            <div className="admin-verif-modal-header">
              <h3 id="cred-approve-title">
                Approve {approveTarget.kind === 'photo' ? 'Profile Photo' : 'Certificate'}
              </h3>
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
              <ApproveModalBody entry={approveTarget} />
            </div>
            <div className="admin-verif-modal-footer">
              <button type="button" className="btn-ghost" onClick={() => setApproveTarget(null)} disabled={acting}>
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
        </ModalOverlay>
      )}

      {declineTarget && declineAvatar && (
        <ModalOverlay
          onClose={() => {
            setDeclineTarget(null)
            setDeclineReason('')
          }}
        >
          <div className="admin-verif-modal" role="dialog" aria-labelledby="cred-decline-title">
            <div className="admin-verif-modal-header">
              <h3 id="cred-decline-title">
                Decline {declineTarget.kind === 'photo' ? 'Profile Photo' : 'Certificate'}
              </h3>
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
                    {getQueueItemTitle(declineTarget)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>{getQueueItemSubtitle(declineTarget)}</div>
                </div>
              </div>
              <div className="admin-verif-alert-danger" style={{ marginBottom: 16 }}>
                <Icon
                  icon="ph:warning-circle-fill"
                  style={{ color: 'var(--danger-text)', fontSize: 18, flexShrink: 0, marginTop: 1 }}
                />
                <div>
                  The tutor will see your reason and can submit a corrected{' '}
                  {declineTarget.kind === 'photo' ? 'photo' : 'credential'} from their profile.
                </div>
              </div>
              <label className="admin-verif-detail-label" htmlFor="cred-decline-reason">
                Rejection reason <span style={{ color: 'var(--danger-text)' }}>*</span>
              </label>
              <textarea
                id="cred-decline-reason"
                className="admin-verif-form-textarea"
                rows={4}
                value={declineReason}
                onChange={(event) => setDeclineReason(event.target.value)}
                placeholder="Explain what needs to be corrected…"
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
                {acting ? 'Declining…' : 'Decline Submission'}
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}
    </>
  )
}

function CredentialQueueCard({
  entry,
  focused,
  dataIndex,
  onOpen,
}: {
  entry: CredentialQueueItem
  focused: boolean
  dataIndex: number
  onOpen: () => void
}) {
  const avatar = tutorAvatarStyle({
    displayName: entry.item.tutorName,
    uid: entry.item.tutorId,
  })

  return (
    <button
      type="button"
      data-cred-index={dataIndex}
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
            {getQueueItemTitle(entry)}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{getQueueItemSubtitle(entry)}</div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span className={getQueueItemTypeClass(entry)}>{getQueueItemTypeLabel(entry)}</span>
        <span style={{ fontSize: 10, color: 'var(--text-ghost)' }}>
          {formatCredentialSubmittedAt(entry.item.submittedAt)}
        </span>
      </div>
    </button>
  )
}

function ModalOverlay({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div
      className="admin-verif-modal-overlay active"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      {children}
    </div>
  )
}

function ApproveModalBody({ entry }: { entry: CredentialQueueItem }) {
  const avatar = tutorAvatarStyle({
    displayName: entry.kind === 'photo' ? entry.item.tutorName : entry.item.tutorName,
    uid: entry.item.tutorId,
  })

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
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
            {getQueueItemTitle(entry)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>{getQueueItemSubtitle(entry)}</div>
        </div>
      </div>
      <div className="admin-verif-alert-success">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <Icon
            icon={entry.kind === 'photo' ? 'ph:user-circle-fill' : 'ph:certificate-fill'}
            style={{ color: 'var(--success-text)', fontSize: 20, flexShrink: 0 }}
          />
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--success-text)' }}>
            {entry.kind === 'photo' ? 'Photo will go live on the profile' : 'Certificate will appear publicly'}
          </div>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
          {entry.kind === 'photo' ? (
            <>
              Upon approval, <strong style={{ color: 'var(--text-secondary)' }}>{entry.item.tutorName}</strong>&apos;s
              submitted photo will replace their default avatar on Find Tutors and their public profile.
            </>
          ) : (
            <>
              Upon approval, <strong style={{ color: 'var(--text-secondary)' }}>{entry.item.title}</strong> will be
              visible on {entry.item.tutorName}&apos;s public tutor profile.
            </>
          )}
        </div>
      </div>
    </>
  )
}

function CredentialDetailModalPanel({
  entry,
  acting,
  onClose,
  onApprove,
  onDecline,
  onOpenLightbox,
  onOpenCredentialLightbox,
}: {
  entry: CredentialQueueItem
  acting: boolean
  onClose: () => void
  onApprove: () => void
  onDecline: () => void
  onOpenLightbox: (src: string, alt: string) => void
  onOpenCredentialLightbox: (item: PendingCredentialReview) => void
}) {
  const [detailTab, setDetailTab] = useState<CredDetailTab>('details')
  const avatar = tutorAvatarStyle({
    displayName: entry.item.tutorName,
    uid: entry.item.tutorId,
  })
  const title = getQueueItemTitle(entry)
  const documentTabLabel = entry.kind === 'photo' ? 'Comparison' : 'Document'
  const documentTabIcon = entry.kind === 'photo' ? 'ph:images' : 'ph:file-text'

  useEffect(() => {
    setDetailTab('details')
  }, [entry.key])

  return (
    <>
      <div className="admin-verif-detail-modal-header">
        <div className="admin-verif-detail-modal-identity">
          <div
            className="admin-verif-detail-modal-avatar"
            style={{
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
            <h2 id="cred-detail-title" className="admin-verif-detail-modal-title">
              {title}
            </h2>
            <div className="admin-verif-detail-modal-meta">
              <span className={getQueueItemTypeClass(entry)}>{getQueueItemTypeLabel(entry)}</span>
              <span>{getQueueItemSubtitle(entry)}</span>
              <span>{formatCredentialSubmittedAt(entry.item.submittedAt)}</span>
            </div>
          </div>
        </div>
        <button type="button" className="admin-verif-modal-close" onClick={onClose} aria-label="Close">
          <Icon icon="ph:x" style={{ fontSize: 16 }} />
        </button>
      </div>

      <div className="admin-verif-detail-tabs" role="tablist" aria-label="Submission sections">
        {(
          [
            { id: 'details' as const, label: 'Details', icon: 'ph:info' },
            { id: 'document' as const, label: documentTabLabel, icon: documentTabIcon },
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
        {detailTab === 'details' && entry.kind === 'photo' && (
          <dl className="admin-verif-detail-dl">
            <div>
              <dt>Tutor</dt>
              <dd>{entry.item.tutorName}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd className="font-mono">{entry.item.tutorEmail}</dd>
            </div>
            <div>
              <dt>File</dt>
              <dd>{entry.item.fileName}</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>Profile photo</dd>
            </div>
          </dl>
        )}

        {detailTab === 'details' && entry.kind === 'credential' && (
          <dl className="admin-verif-detail-dl">
            <div>
              <dt>Tutor</dt>
              <dd>{entry.item.tutorName}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd className="font-mono">{entry.item.tutorEmail}</dd>
            </div>
            <div>
              <dt>Issuing body</dt>
              <dd>{entry.item.issuingBody}</dd>
            </div>
            <div>
              <dt>Year issued</dt>
              <dd>{entry.item.yearIssued ? String(entry.item.yearIssued) : '—'}</dd>
            </div>
            <div className="admin-verif-detail-dl--full">
              <dt>File</dt>
              <dd>{entry.item.fileName}</dd>
            </div>
          </dl>
        )}

        {detailTab === 'document' && entry.kind === 'photo' && (
          <PhotoComparisonContent item={entry.item} onOpenLightbox={onOpenLightbox} />
        )}

        {detailTab === 'document' && entry.kind === 'credential' && (
          <CertificateDocumentContent
            item={entry.item}
            onOpenCredentialLightbox={onOpenCredentialLightbox}
          />
        )}
      </div>

      <div className="admin-verif-detail-modal-footer">
        <button type="button" className="btn-ghost" onClick={onClose} disabled={acting}>
          Close
        </button>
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
      </div>
    </>
  )
}

function PhotoComparisonContent({
  item,
  onOpenLightbox,
}: {
  item: PendingProfilePhotoReview
  onOpenLightbox: (src: string, alt: string) => void
}) {
  const currentAvatar = getTutorAvatarUrl({
    profilePhotoUrl: item.currentApprovedPhotoUrl,
    gender: item.gender,
  })

  return (
    <div className="admin-verif-doc-grid">
      <div>
        <div className="admin-verif-detail-label">Currently live</div>
        <img
          src={currentAvatar}
          alt="Current public avatar"
          className="admin-verif-doc-thumb"
          style={{ aspectRatio: '1', borderRadius: 12 }}
          onClick={() => onOpenLightbox(currentAvatar, 'Current public avatar')}
        />
      </div>
      <div>
        <div className="admin-verif-detail-label">Submitted photo</div>
        <img
          src={item.fileUrl}
          alt="Submitted profile photo"
          className="admin-verif-doc-thumb"
          style={{ aspectRatio: '1', borderRadius: 12 }}
          onClick={() => onOpenLightbox(item.fileUrl, 'Submitted profile photo')}
        />
      </div>
    </div>
  )
}

function CertificateDocumentContent({
  item,
  onOpenCredentialLightbox,
}: {
  item: PendingCredentialReview
  onOpenCredentialLightbox: (item: PendingCredentialReview) => void
}) {
  const previewUrl = isCredentialPdf(item.mimeType, item.fileName)
    ? getCredentialFileViewUrl(item.fileUrl, item.mimeType, item.fileName)
    : item.fileUrl

  return (
    <section className="admin-verif-detail-section">
      {isCredentialImage(item.mimeType) ? (
        <img
          src={item.fileUrl}
          alt={item.title}
          className="admin-verif-doc-thumb"
          style={{ maxWidth: 320 }}
          onClick={() => onOpenCredentialLightbox(item)}
        />
      ) : isCredentialPdf(item.mimeType, item.fileName) ? (
        <button
          type="button"
          className="admin-verif-doc-placeholder"
          style={{ maxWidth: 320, cursor: 'pointer', fontFamily: 'inherit' }}
          onClick={() => onOpenCredentialLightbox(item)}
        >
          View PDF — {item.fileName}
        </button>
      ) : (
        <a
          href={getSubmissionDownloadUrl(item.fileUrl, item.fileName, item.mimeType)}
          target="_blank"
          rel="noopener noreferrer"
          className="admin-link"
          style={{ fontSize: 13 }}
        >
          Open {item.fileName}
        </a>
      )}
      {isViewableImageUrl(previewUrl) || isCredentialPdf(item.mimeType, item.fileName) ? (
        <p className="admin-verif-detail-reviewed">Click to open in lightbox</p>
      ) : null}
    </section>
  )
}

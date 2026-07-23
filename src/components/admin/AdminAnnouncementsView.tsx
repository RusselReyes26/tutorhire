import { Icon } from '@iconify/react'
import { type FormEvent, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAdminShell } from '@/context/AdminShellContext'
import { useAuth } from '@/context/AuthContext'
import { ANNOUNCEMENTS_UPDATED_EVENT } from '@/hooks/usePlatformAnnouncements'
import {
  createPlatformAnnouncement,
  deletePlatformAnnouncement,
  listAllAnnouncements,
} from '@/services/platformAnnouncements'
import type { AnnouncementAudience, PlatformAnnouncement } from '@/types/platformAnnouncement'
import {
  ANNOUNCEMENT_BODY_MAX_LENGTH,
  ANNOUNCEMENT_TITLE_MAX_LENGTH,
  buildAnnouncementStats,
  formatAnnouncementPostedAt,
  getAnnouncementAudienceStyle,
  getCharCountClass,
} from '@/utils/adminAnnouncementsDisplay'
import { adminAvatarGradient } from '@/utils/adminUi'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { getInitials } from '@/utils/studentUi'
import '@/styles/admin-announcements.css'
import '@/styles/admin-verification.css'

const AUDIENCE_OPTIONS: AnnouncementAudience[] = ['all', 'student', 'tutor', 'parent']

export function AdminAnnouncementsView() {
  const { profile } = useAuth()
  const { showToast } = useAdminShell()
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>([])
  const [loading, setLoading] = useState(true)
  const [publishing, setPublishing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [audience, setAudience] = useState<AnnouncementAudience>('all')
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<PlatformAnnouncement | null>(null)

  const stats = useMemo(() => buildAnnouncementStats(announcements), [announcements])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setAnnouncements(await listAllAnnouncements())
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handlePublish(event: FormEvent) {
    event.preventDefault()
    if (!profile) return

    const trimmedTitle = title.trim()
    const trimmedBody = body.trim()

    if (!trimmedTitle) {
      showToast('Please enter a title.', 'ph:warning-circle-fill')
      return
    }
    if (!trimmedBody) {
      showToast('Please enter a message.', 'ph:warning-circle-fill')
      return
    }

    setPublishing(true)
    setError('')

    try {
      await createPlatformAnnouncement({
        title: trimmedTitle,
        body: trimmedBody,
        audience,
        createdBy: profile.uid,
        createdByName: profile.displayName,
      })
      setTitle('')
      setBody('')
      setAudience('all')
      const audienceLabel = getAnnouncementAudienceStyle(audience).label
      showToast(`Announcement published to ${audienceLabel}.`, 'ph:megaphone-simple-fill')
      window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_UPDATED_EVENT))
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setPublishing(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      await deletePlatformAnnouncement(deleteTarget.id)
      showToast('Announcement deleted.', 'ph:trash')
      setDeleteTarget(null)
      window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_UPDATED_EVENT))
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <AdminPageHeader
        badge="Admin Control Panel"
        title="Announcements"
        subtitle="Post and manage platform-wide announcements."
      />

      {error && (
        <p className="admin-fade-in" style={{ fontSize: 13, color: 'var(--danger-text)', marginBottom: 16 }}>
          {error}
        </p>
      )}

      <div className="admin-ann-stats admin-fade-in admin-fd2">
        <StatCard icon="ph:megaphone-simple-fill" color="#06b6d4" bg="rgba(6,182,212,.1)" value={stats.total} label="Total posts" />
        <StatCard icon="ph:calendar-check-fill" color="#10b981" bg="rgba(16,185,129,.1)" value={stats.today} label="Posted today" />
        <StatCard icon="ph:calendar-dots-fill" color="#8b5cf6" bg="rgba(139,92,246,.1)" value={stats.thisWeek} label="Posted this week" />
      </div>

      <div className="admin-ann-grid admin-fade-in admin-fd3">
        <form onSubmit={handlePublish} className="glass-card admin-ann-form-card">
          <div className="admin-ann-form-title">
            <Icon icon="ph:pencil-simple-line" style={{ color: '#06b6d4', fontSize: 18 }} />
            Post announcement
          </div>

          <div className="admin-ann-field">
            <label className="admin-ann-label" htmlFor="announcement-audience">
              Audience
            </label>
            <select
              id="announcement-audience"
              className="admin-ann-select"
              value={audience}
              onChange={(event) => setAudience(event.target.value as AnnouncementAudience)}
              disabled={publishing}
            >
              {AUDIENCE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {getAnnouncementAudienceStyle(option).label}
                </option>
              ))}
            </select>
            <p className="admin-ann-hint">Who will see this announcement</p>
          </div>

          <div className="admin-ann-field">
            <label className="admin-ann-label" htmlFor="announcement-title">
              Title
            </label>
            <input
              id="announcement-title"
              type="text"
              className="admin-ann-input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={ANNOUNCEMENT_TITLE_MAX_LENGTH}
              placeholder="Announcement title…"
              disabled={publishing}
            />
          </div>

          <div className="admin-ann-field">
            <label className="admin-ann-label" htmlFor="announcement-body">
              Message
            </label>
            <textarea
              id="announcement-body"
              className="admin-ann-textarea"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={ANNOUNCEMENT_BODY_MAX_LENGTH}
              placeholder="Write your announcement here…"
              disabled={publishing}
            />
            <div className={getCharCountClass(body.length, ANNOUNCEMENT_BODY_MAX_LENGTH)}>
              {body.length} / {ANNOUNCEMENT_BODY_MAX_LENGTH}
            </div>
          </div>

          <button type="submit" className="btn-primary admin-ann-publish-btn" disabled={publishing}>
            <Icon icon="ph:paper-plane-tilt" style={{ fontSize: 15 }} />
            {publishing ? 'Publishing…' : 'Publish announcement'}
          </button>
        </form>

        <div>
          <div className="admin-ann-recent-header">
            <div className="admin-ann-recent-title">
              <Icon icon="ph:clock-counter-clockwise" style={{ color: '#8b5cf6', fontSize: 18 }} />
              Recent posts
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>{announcements.length} total</span>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading announcements…" size="sm" />
          ) : announcements.length === 0 ? (
            <div className="glass-card admin-ann-empty">
              <Icon icon="ph:megaphone-simple" style={{ fontSize: 32, color: 'var(--text-ghost)' }} />
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 12 }}>No announcements yet</div>
              <div style={{ fontSize: 11, color: 'var(--text-ghost)', marginTop: 4 }}>
                Post your first announcement using the form
              </div>
            </div>
          ) : (
            announcements.map((item) => (
              <AnnouncementCard key={item.id} item={item} onDelete={() => setDeleteTarget(item)} />
            ))
          )}
        </div>
      </div>

      {deleteTarget && (
        <ModalOverlay onClose={() => !deleting && setDeleteTarget(null)}>
          <div className="admin-verif-modal" role="dialog" aria-labelledby="ann-delete-title">
            <div className="admin-verif-modal-header">
              <h3 id="ann-delete-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon icon="ph:warning-circle" style={{ color: 'var(--danger-text)', fontSize: 20 }} />
                Delete announcement
              </h3>
              <button
                type="button"
                className="admin-verif-modal-close"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                aria-label="Close"
              >
                <Icon icon="ph:x" style={{ fontSize: 16 }} />
              </button>
            </div>
            <div className="admin-verif-modal-body">
              <p style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.6 }}>
                Are you sure you want to delete <strong style={{ color: 'var(--text-secondary)' }}>{deleteTarget.title}</strong>?
                This cannot be undone. The post will be removed from admin history and will no longer appear in user feeds.
              </p>
            </div>
            <div className="admin-verif-modal-footer">
              <button type="button" className="btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ background: 'var(--danger-text)', color: '#fff' }}
                onClick={() => void confirmDelete()}
                disabled={deleting}
              >
                <Icon icon="ph:trash" style={{ fontSize: 14 }} />
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}
    </>
  )
}

function StatCard({
  icon,
  color,
  bg,
  value,
  label,
}: {
  icon: string
  color: string
  bg: string
  value: number
  label: string
}) {
  return (
    <div className="admin-ann-stat-card">
      <div className="admin-ann-stat-icon" style={{ background: bg }}>
        <Icon icon={icon} style={{ color, fontSize: 18 }} />
      </div>
      <div>
        <div className="font-mono admin-ann-stat-value">{value}</div>
        <div className="admin-ann-stat-label">{label}</div>
      </div>
    </div>
  )
}

function AnnouncementCard({
  item,
  onDelete,
}: {
  item: PlatformAnnouncement
  onDelete: () => void
}) {
  const audienceStyle = getAnnouncementAudienceStyle(item.audience)
  const initials = getInitials(item.createdByName || 'Admin')

  return (
    <article className="admin-ann-post-card">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: adminAvatarGradient(item.createdBy || item.createdByName),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 11,
              fontWeight: 600,
              color: '#fff',
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {item.createdByName || 'Admin'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 1 }}>
              {formatAnnouncementPostedAt(item.createdAt)}
            </div>
          </div>
        </div>
        <button type="button" className="admin-ann-delete-btn" onClick={onDelete} title="Delete">
          <Icon icon="ph:trash" style={{ fontSize: 14 }} />
        </button>
      </div>

      <div style={{ marginBottom: 10 }}>
        <span className={`admin-ann-audience-tag ${audienceStyle.className}`}>
          <Icon icon={audienceStyle.icon} style={{ fontSize: 11 }} />
          {audienceStyle.label}
        </span>
      </div>

      <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6, lineHeight: 1.4 }}>
        {item.title}
      </h3>
      <p style={{ fontSize: 13, color: 'var(--text-tertiary)', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{item.body}</p>
    </article>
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

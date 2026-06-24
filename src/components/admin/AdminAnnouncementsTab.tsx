import { Icon } from '@iconify/react'
import { type FormEvent, useEffect, useState } from 'react'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import {
  announcementAudienceLabel,
  createPlatformAnnouncement,
  listAllAnnouncements,
} from '@/services/platformAnnouncements'
import { ANNOUNCEMENTS_UPDATED_EVENT } from '@/hooks/usePlatformAnnouncements'
import type { AnnouncementAudience, PlatformAnnouncement } from '@/types/platformAnnouncement'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/settings.css'

const AUDIENCE_OPTIONS: AnnouncementAudience[] = ['all', 'student', 'tutor', 'parent']

export function AdminAnnouncementsTab() {
  const { profile } = useAuth()
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>([])
  const [loading, setLoading] = useState(true)
  const [publishing, setPublishing] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [audience, setAudience] = useState<AnnouncementAudience>('all')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    setLoading(true)
    try {
      setAnnouncements(await listAllAnnouncements())
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handlePublish(event: FormEvent) {
    event.preventDefault()
    if (!profile) return

    if (!title.trim() || !body.trim()) {
      setError('Title and message are required.')
      return
    }

    setPublishing(true)
    setError('')
    setMessage('')

    try {
      await createPlatformAnnouncement({
        title,
        body,
        audience,
        createdBy: profile.uid,
        createdByName: profile.displayName,
      })
      setTitle('')
      setBody('')
      setAudience('all')
      setMessage('Announcement published.')
      window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_UPDATED_EVENT))
      await load()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'minmax(280px, 1fr) minmax(320px, 1.2fr)' }}>
      <form
        onSubmit={handlePublish}
        className="glass-card"
        style={{ padding: 24, alignSelf: 'start' }}
      >
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>Post announcement</h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
          Published posts appear on the dashboard for the selected audience.
        </p>

        <label className="settings-field-label" htmlFor="announcement-audience">
          Audience
        </label>
        <select
          id="announcement-audience"
          className="settings-input"
          value={audience}
          onChange={(e) => setAudience(e.target.value as AnnouncementAudience)}
          disabled={publishing}
          style={{ marginBottom: 14 }}
        >
          {AUDIENCE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {announcementAudienceLabel(option)}
            </option>
          ))}
        </select>

        <label className="settings-field-label" htmlFor="announcement-title">
          Title
        </label>
        <input
          id="announcement-title"
          type="text"
          className="settings-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required
          disabled={publishing}
          style={{ marginBottom: 14 }}
        />

        <label className="settings-field-label" htmlFor="announcement-body">
          Message
        </label>
        <textarea
          id="announcement-body"
          className="settings-input"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={6}
          maxLength={2000}
          required
          disabled={publishing}
          style={{ marginBottom: 16, resize: 'vertical' }}
        />

        {error && (
          <p style={{ fontSize: 12, color: '#f43f5e', marginBottom: 12 }} role="alert">
            {error}
          </p>
        )}
        {message && (
          <p style={{ fontSize: 12, color: '#10b981', marginBottom: 12 }}>
            {message}
          </p>
        )}

        <button type="submit" className="btn-primary" disabled={publishing} style={{ width: '100%' }}>
          <Icon icon="ph:paper-plane-tilt-fill" width={14} />
          {publishing ? 'Publishing…' : 'Publish announcement'}
        </button>
      </form>

      <div className="glass-card" style={{ padding: 24 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Recent posts</h2>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
            <LoadingSpinner size="sm" />
          </div>
        ) : announcements.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No announcements published yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {announcements.map((item) => (
              <div
                key={item.id}
                style={{
                  padding: '14px 16px',
                  borderRadius: 12,
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{item.title}</span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: '#06b6d4',
                      background: 'rgba(6,182,212,0.1)',
                      padding: '2px 8px',
                      borderRadius: 6,
                    }}
                  >
                    {announcementAudienceLabel(item.audience)}
                  </span>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                  {item.body}
                </p>
                <p style={{ fontSize: 11, color: 'var(--text-ghost)', marginTop: 8 }}>
                  {new Date(item.createdAt).toLocaleString()} · {item.createdByName}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

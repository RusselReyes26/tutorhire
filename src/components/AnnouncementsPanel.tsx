import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { AnnouncementDetailModal } from '@/components/AnnouncementDetailModal'
import { useAuth } from '@/context/AuthContext'
import {
  usePlatformAnnouncements,
  type PlatformAnnouncementView,
} from '@/hooks/usePlatformAnnouncements'
import type { UserRole } from '@/types'
import { formatAnnouncementTimeAgo } from '@/utils/announcementTime'

interface AnnouncementsPanelProps {
  role: Exclude<UserRole, 'admin'>
}

export function AnnouncementsPanel({ role }: AnnouncementsPanelProps) {
  const { profile } = useAuth()
  const [selected, setSelected] = useState<PlatformAnnouncementView | null>(null)
  const [timeTick, setTimeTick] = useState(0)
  const { announcements, loading, markRead } = usePlatformAnnouncements(
    role,
    profile?.uid,
    5,
  )

  useEffect(() => {
    if (window.location.hash !== '#dashboard-announcements') return
    const el = document.getElementById('dashboard-announcements')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [announcements, loading])

  useEffect(() => {
    const interval = window.setInterval(() => setTimeTick((n) => n + 1), 30_000)
    return () => window.clearInterval(interval)
  }, [])

  async function handleModalClose() {
    if (selected && !selected.read) {
      await markRead(selected.id)
    }
    setSelected(null)
  }

  void timeTick

  return (
    <>
      <div className="glass-card" style={{ padding: 20 }} id="dashboard-announcements">
        <div className="section-header">
          <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon icon="ph:megaphone-simple-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
            Announcements
          </div>
        </div>

        {loading ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading announcements...</p>
        ) : announcements.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            No announcements in the last 24 hours. Check back later for updates from TutorHire.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {announcements.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                style={{
                  display: 'flex',
                  gap: 12,
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: '1px solid var(--border-subtle)',
                  background: item.read ? 'transparent' : 'var(--nav-active-bg)',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  color: 'inherit',
                  width: '100%',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: 'rgba(6,182,212,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon icon="ph:megaphone-simple-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: 'var(--text-primary)',
                      marginBottom: 2,
                    }}
                  >
                    {item.title}
                  </div>
                  <p
                    style={{
                      fontSize: 12,
                      color: 'var(--text-muted)',
                      lineHeight: 1.5,
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {item.body}
                  </p>
                  <span
                    style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 4, display: 'block' }}
                  >
                    {formatAnnouncementTimeAgo(item.createdAt)}
                    {item.createdByName ? ` · ${item.createdByName}` : ''}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <AnnouncementDetailModal
        announcement={selected}
        open={selected !== null}
        onClose={() => void handleModalClose()}
      />
    </>
  )
}

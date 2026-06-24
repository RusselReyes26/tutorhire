import { Icon } from '@iconify/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnnouncementDetailModal } from '@/components/AnnouncementDetailModal'
import type { PlatformAnnouncementView } from '@/hooks/usePlatformAnnouncements'
import {
  announcementAudienceLabel,
  listAllAnnouncements,
} from '@/services/platformAnnouncements'
import { ANNOUNCEMENTS_UPDATED_EVENT } from '@/hooks/usePlatformAnnouncements'
import { formatAnnouncementTimeAgo, isWithinAnnouncementWindow } from '@/utils/announcementTime'

interface AdminAnnouncementsTopbarButtonProps {
  className?: string
  panelClassName: string
}

export function AdminAnnouncementsTopbarButton({
  className,
  panelClassName,
}: AdminAnnouncementsTopbarButtonProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [announcements, setAnnouncements] = useState<PlatformAnnouncementView[]>([])
  const [selected, setSelected] = useState<PlatformAnnouncementView | null>(null)
  const [timeTick, setTimeTick] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const items = await listAllAnnouncements(20)
      setAnnouncements(
        items
          .filter((item) => isWithinAnnouncementWindow(item.createdAt))
          .slice(0, 10)
          .map((item) => ({ ...item, read: true })),
      )
    } catch {
      setAnnouncements([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    function onUpdate() {
      void refresh()
    }
    window.addEventListener(ANNOUNCEMENTS_UPDATED_EVENT, onUpdate)
    return () => window.removeEventListener(ANNOUNCEMENTS_UPDATED_EVENT, onUpdate)
  }, [refresh])

  useEffect(() => {
    if (!open) return
    const interval = window.setInterval(() => setTimeTick((n) => n + 1), 30_000)
    return () => window.clearInterval(interval)
  }, [open])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  void timeTick

  return (
    <>
      <div className="relative" ref={panelRef} style={{ position: 'relative' }}>
        <button
          type="button"
          className={className}
          onClick={() => setOpen((value) => !value)}
          aria-label="Announcements"
          title="Announcements"
          aria-expanded={open}
        >
          <Icon icon="ph:megaphone-simple" width={16} />
        </button>

        {open && (
          <div className={panelClassName}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderBottom: '1px solid var(--border-subtle)',
                gap: 8,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                Announcements
              </span>
              <Link
                to="/admin?tab=announcements"
                onClick={() => setOpen(false)}
                style={{
                  fontSize: 11,
                  color: '#8b5cf6',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Post new
              </Link>
            </div>

            <div style={{ maxHeight: 280, overflowY: 'auto' }}>
              {loading ? (
                <p
                  style={{
                    padding: '24px 16px',
                    textAlign: 'center',
                    fontSize: 12,
                    color: 'var(--text-muted)',
                  }}
                >
                  Loading...
                </p>
              ) : announcements.length === 0 ? (
                <p
                  style={{
                    padding: '24px 16px',
                    textAlign: 'center',
                    fontSize: 12,
                    color: 'var(--text-muted)',
                    lineHeight: 1.5,
                  }}
                >
                  No announcements in the last 24 hours.
                </p>
              ) : (
                announcements.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelected(item)
                      setOpen(false)
                    }}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '12px 16px',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>
                      {item.title}
                    </p>
                    <p
                      style={{
                        fontSize: 11,
                        color: 'var(--text-muted)',
                        marginTop: 2,
                        lineHeight: 1.45,
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {item.body}
                    </p>
                    <p style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 4 }}>
                      {formatAnnouncementTimeAgo(item.createdAt)}
                      {` · ${announcementAudienceLabel(item.audience)}`}
                    </p>
                  </button>
                ))
              )}
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                padding: '10px 16px',
                textAlign: 'center',
              }}
            >
              <Link
                to="/admin?tab=announcements"
                onClick={() => setOpen(false)}
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  color: '#8b5cf6',
                  textDecoration: 'none',
                }}
              >
                Manage all announcements
              </Link>
            </div>
          </div>
        )}
      </div>

      <AnnouncementDetailModal
        announcement={selected}
        open={selected !== null}
        onClose={() => setSelected(null)}
      />
    </>
  )
}

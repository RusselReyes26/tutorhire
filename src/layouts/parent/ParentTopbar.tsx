import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useParentShell } from '@/context/ParentShellContext'
import { AnnouncementsTopbarButton } from '@/components/AnnouncementsTopbarButton'
import { NotificationsTopbarButton } from '@/components/NotificationsTopbarButton'
import { getInitials } from '@/utils/studentUi'

export function ParentTopbar() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const isHelpPage = pathname === '/parent/help'
  const isChildrenPage = pathname === '/parent/children'
  const isBillingPage = pathname === '/parent/billing'
  const isLiveSearchPage =
    isHelpPage || pathname === '/parent/settings' || isChildrenPage || isBillingPage
  const {
    theme,
    toggleTheme,
    setMobileSidebarOpen,
    sidebarCollapsed,
    toggleSidebarCollapsed,
  } = useParentShell()
  const [search, setSearch] = useState('')
  const [themeSpinning, setThemeSpinning] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  function handleSearchSubmit() {
    const q = search.trim()
    if (!q) return
    if (isLiveSearchPage) {
      setSearchParams(q ? { q } : {}, { replace: true })
      setSearch('')
      return
    }
    navigate(`/parent/appointments?search=${encodeURIComponent(q)}`)
    setSearch('')
  }

  const liveSearch = searchParams.get('q') ?? ''

  function handleThemeToggle() {
    setThemeSpinning(true)
    window.setTimeout(() => setThemeSpinning(false), 400)
    toggleTheme()
  }

  if (!profile) return null

  const initials = getInitials(profile.displayName)

  const searchPlaceholder = isHelpPage
    ? 'Search help articles...'
    : pathname === '/parent/settings'
      ? 'Search settings...'
      : isChildrenPage
        ? 'Search children...'
        : isBillingPage
          ? 'Search transactions...'
          : 'Search tutors, sessions, or children...'

  return (
    <header className="parent-topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          type="button"
          className="parent-mobile-toggle"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open menu"
        >
          <Icon icon="ph:list" width={18} />
        </button>
        {sidebarCollapsed && (
          <button
            type="button"
            className="parent-desktop-expand-btn"
            onClick={toggleSidebarCollapsed}
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <Icon icon="ph:sidebar-simple" width={18} style={{ transform: 'scaleX(-1)' }} />
          </button>
        )}
        <div className="parent-search-box">
          <Icon icon="ph:magnifying-glass" style={{ color: 'var(--text-faint)', fontSize: 16, flexShrink: 0 }} />
          <input
            ref={searchRef}
            type="text"
            placeholder={searchPlaceholder}
            value={isLiveSearchPage ? liveSearch : search}
            onChange={(e) => {
              if (isLiveSearchPage) {
                const value = e.target.value
                setSearchParams(value ? { q: value } : {}, { replace: true })
              } else {
                setSearch(e.target.value)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearchSubmit()
            }}
          />
          <span className="parent-kbd-hint">⌘K</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className={`parent-theme-toggle${themeSpinning ? ' spinning' : ''}`}
          onClick={handleThemeToggle}
          title="Toggle theme"
          aria-label="Toggle theme"
        >
          <Icon icon={theme === 'dark' ? 'ph:moon' : 'ph:sun'} width={18} />
        </button>

        <AnnouncementsTopbarButton
          role="parent"
          userId={profile.uid}
          className="parent-topbar-btn"
          panelClassName="parent-notif-panel"
          dotClassName="parent-notif-dot"
        />

        <NotificationsTopbarButton
          role="parent"
          userId={profile.uid}
          className="parent-topbar-btn"
          panelClassName="parent-notif-panel"
          dotClassName="parent-notif-dot"
        />

        <div style={{ width: 1, height: 24, background: 'var(--border-subtle)', margin: '0 4px' }} />

        <Link
          to="/parent"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '4px 8px',
            borderRadius: 10,
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              fontWeight: 600,
              color: '#fff',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              initials
            )}
          </div>
          <div style={{ lineHeight: 1.3, display: 'none' }} className="sm:block">
            <div style={{ fontSize: 13, fontWeight: 500 }}>{profile.displayName}</div>
            <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Parent · Rosario</div>
          </div>
        </Link>
      </div>
    </header>
  )
}

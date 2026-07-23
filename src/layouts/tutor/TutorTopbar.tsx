import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useTutorShell } from '@/context/TutorShellContext'
import { AnnouncementsTopbarButton } from '@/components/AnnouncementsTopbarButton'
import { NotificationsTopbarButton } from '@/components/NotificationsTopbarButton'
import { getInitials } from '@/utils/studentUi'

export function TutorTopbar() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const isStudentsPage = location.pathname === '/tutor/students'
  const isEarningsPage = location.pathname === '/tutor/earnings'
  const isSessionsPage = location.pathname === '/tutor/sessions'
  const isLiveSearchPage = isStudentsPage || isEarningsPage || isSessionsPage
  const {
    theme,
    toggleTheme,
    setMobileSidebarOpen,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    verified,
  } = useTutorShell()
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
      const next = new URLSearchParams(searchParams)
      if (q) next.set('q', q)
      else next.delete('q')
      setSearchParams(next, { replace: true })
      setSearch('')
      return
    }
    navigate(`/tutor/appointments?search=${encodeURIComponent(q)}`)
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

  return (
    <header className="tutor-topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          type="button"
          className="tutor-mobile-toggle"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open menu"
        >
          <Icon icon="ph:list" width={18} />
        </button>
        {sidebarCollapsed && (
          <button
            type="button"
            className="tutor-desktop-expand-btn"
            onClick={toggleSidebarCollapsed}
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <Icon icon="ph:sidebar-simple" width={18} style={{ transform: 'scaleX(-1)' }} />
          </button>
        )}
        <div className="tutor-search-box">
          <Icon icon="ph:magnifying-glass" style={{ color: 'var(--text-faint)', fontSize: 16, flexShrink: 0 }} />
          <input
            ref={searchRef}
            type="text"
            placeholder={
              isSessionsPage
                ? 'Search sessions...'
                : isEarningsPage
                  ? 'Search transactions...'
                  : isStudentsPage
                    ? 'Search students...'
                    : 'Search students, sessions, or assignments...'
            }
            value={isLiveSearchPage ? liveSearch : search}
            onChange={(e) => {
              if (isLiveSearchPage) {
                const value = e.target.value
                const next = new URLSearchParams(searchParams)
                if (value) next.set('q', value)
                else next.delete('q')
                setSearchParams(next, { replace: true })
              } else {
                setSearch(e.target.value)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearchSubmit()
            }}
          />
          <span className="tutor-kbd-hint">⌘K</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className={`tutor-theme-toggle${themeSpinning ? ' spinning' : ''}`}
          onClick={handleThemeToggle}
          title="Toggle theme"
          aria-label="Toggle theme"
        >
          <Icon icon={theme === 'dark' ? 'ph:moon' : 'ph:sun'} width={18} />
        </button>

        <AnnouncementsTopbarButton
          role="tutor"
          userId={profile.uid}
          className="tutor-topbar-btn"
          panelClassName="tutor-notif-panel"
          dotClassName="tutor-notif-dot"
        />

        <NotificationsTopbarButton
          role="tutor"
          userId={profile.uid}
          className="tutor-topbar-btn"
          panelClassName="tutor-notif-panel"
          dotClassName="tutor-notif-dot"
        />

        <div style={{ width: 1, height: 24, background: 'var(--border-subtle)', margin: '0 4px' }} />

        {verified && (
          <div className="tutor-topbar-verified-pill">
            <div className="tutor-topbar-verified-dot" />
            <span>Verified · Live</span>
          </div>
        )}

        <Link
          to="/tutor"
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
            }}
          >
            {initials}
          </div>
          <div style={{ lineHeight: 1.3, display: 'none' }} className="sm:block">
            <div style={{ fontSize: 13, fontWeight: 500 }}>{profile.displayName}</div>
            <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Tutor · Rosario</div>
          </div>
        </Link>
      </div>
    </header>
  )
}

import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useStudentShell } from '@/context/StudentShellContext'
import { AnnouncementsTopbarButton } from '@/components/AnnouncementsTopbarButton'
import { NotificationsTopbarButton } from '@/components/NotificationsTopbarButton'
import { getInitials } from '@/utils/studentUi'

export function StudentTopbar() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const isHelpPage = pathname === '/student/help'
  const isLiveSearchPage =
    isHelpPage || pathname === '/student/progress' || pathname === '/student/sessions' || pathname === '/student/settings'
  const {
    theme,
    toggleTheme,
    setMobileSidebarOpen,
    sidebarCollapsed,
    toggleSidebarCollapsed,
  } = useStudentShell()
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
    navigate(`/tutors?search=${encodeURIComponent(q)}`)
    setSearch('')
  }

  const liveSearch = searchParams.get('q') ?? ''

  function handleThemeToggle() {
    setThemeSpinning(true)
    window.setTimeout(() => setThemeSpinning(false), 400)
    toggleTheme()
  }

  const searchPlaceholder = isHelpPage
    ? 'Search help articles...'
    : pathname === '/student/progress'
      ? 'Search progress...'
      : pathname === '/student/sessions'
        ? 'Search sessions...'
        : pathname === '/student/settings'
          ? 'Search settings...'
          : 'Search tutors, subjects, or sessions...'

  if (!profile) return null

  const initials = getInitials(profile.displayName)

  return (
    <header className="student-topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          type="button"
          className="student-mobile-toggle"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open menu"
        >
          <Icon icon="ph:list" width={18} />
        </button>
        {sidebarCollapsed && (
          <button
            type="button"
            className="student-desktop-expand-btn"
            onClick={toggleSidebarCollapsed}
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <Icon icon="ph:sidebar-simple" width={18} style={{ transform: 'scaleX(-1)' }} />
          </button>
        )}
        <div className="student-search-box">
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
          <span className="student-kbd-hint">⌘K</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className={`student-theme-toggle${themeSpinning ? ' spinning' : ''}`}
          onClick={handleThemeToggle}
          title="Toggle theme"
          aria-label="Toggle theme"
        >
          <Icon icon={theme === 'dark' ? 'ph:moon' : 'ph:sun'} width={18} />
        </button>

        <AnnouncementsTopbarButton
          role="student"
          userId={profile.uid}
          className="student-topbar-btn"
          panelClassName="student-notif-panel"
          dotClassName="student-notif-dot"
        />

        <NotificationsTopbarButton
          role="student"
          userId={profile.uid}
          className="student-topbar-btn"
          panelClassName="student-notif-panel"
          dotClassName="student-notif-dot"
        />

        <div style={{ width: 1, height: 24, background: 'var(--border-subtle)', margin: '0 4px' }} />

        <Link
          to="/student"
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
            <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Student · Rosario</div>
          </div>
        </Link>
      </div>
    </header>
  )
}

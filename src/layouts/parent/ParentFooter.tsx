import { Link } from 'react-router-dom'
import { useParentShell } from '@/context/ParentShellContext'

export function ParentFooter() {
  const { showToast } = useParentShell()

  function handlePlaceholder(label: string) {
    showToast(`${label} — coming soon`, 'ph:clock')
  }

  return (
    <footer className="parent-dash-footer">
      <div style={{ fontSize: 11, color: 'var(--text-ghost)' }}>
        © 2026 TutorHire · Rosario, Batangas · Built by Rymar Jardin, Arsel Inandan, Gabriel Lontoc
      </div>
      <div style={{ display: 'flex', gap: 16 }}>
        {(['Terms', 'Privacy'] as const).map((label) => (
          <button
            key={label}
            type="button"
            onClick={() => handlePlaceholder(label)}
            style={{
              fontSize: 11,
              color: 'var(--text-faint)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            {label}
          </button>
        ))}
        <Link
          to="/parent/help"
          style={{ fontSize: 11, color: 'var(--text-faint)', textDecoration: 'none' }}
        >
          Help
        </Link>
      </div>
    </footer>
  )
}

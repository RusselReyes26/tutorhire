import { useAdminShell } from '@/context/AdminShellContext'

export function AdminFooter() {
  const { showToast } = useAdminShell()

  return (
    <footer className="admin-dash-footer">
      <div style={{ fontSize: 11, color: 'var(--text-ghost)' }}>
        © 2026 TutorHire · Rosario, Batangas · Built by Rymar Jardin, Arsel Inandan, Gabriel Lontoc
      </div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        {(
          [
            ['Terms', 'ph:legal'],
            ['Privacy', 'ph:shield-check'],
            ['Support', 'ph:envelope-simple'],
          ] as const
        ).map(([label, icon]) => (
          <button
            key={label}
            type="button"
            onClick={() => showToast(`${label} — coming soon`, icon)}
            style={{
              fontSize: 11,
              color: 'var(--text-faint)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </footer>
  )
}

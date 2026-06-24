import { Link } from 'react-router-dom'
import { useStudentShell } from '@/context/StudentShellContext'

export function StudentFooter() {
  const { showToast } = useStudentShell()

  function handlePlaceholder(label: string) {
    showToast(`${label} — coming soon`, 'ph:clock')
  }

  return (
    <footer className="student-dash-footer">
      <div className="student-dash-footer-text">
        © 2026 TutorHire · Rosario, Batangas · Built by Rymar Jardin, Arsel Inandan, Gabriel Lontoc
      </div>
      <div style={{ display: 'flex', gap: 16 }}>
        {(['Terms', 'Privacy'] as const).map((label) => (
          <button
            key={label}
            type="button"
            className="student-dash-footer-link"
            onClick={() => handlePlaceholder(label)}
          >
            {label}
          </button>
        ))}
        <Link to="/student/help" className="student-dash-footer-link">
          Help
        </Link>
      </div>
    </footer>
  )
}

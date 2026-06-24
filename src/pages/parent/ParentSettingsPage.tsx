import { Icon } from '@iconify/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AccountSettingsSection } from '@/components/settings/AccountSettingsSection'
import { MyReportsSection } from '@/components/reports/MyReportsSection'
import { useAuth } from '@/context/AuthContext'
import { useParentShell } from '@/context/ParentShellContext'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/settings.css'

export function ParentSettingsPage() {
  const { profile, resetPassword } = useAuth()
  const { showToast } = useParentShell()
  const [resettingPassword, setResettingPassword] = useState(false)

  async function handleResetPassword() {
    if (!profile?.email) return
    setResettingPassword(true)
    try {
      await resetPassword(profile.email)
      showToast('Password reset email sent. Check your inbox.', 'ph:key')
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setResettingPassword(false)
    }
  }

  if (!profile) return null

  return (
    <div className="settings-scope">
      <div className="settings-page-header">
        <div className="settings-page-breadcrumb">
          <Link to="/parent" className="settings-page-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="settings-page-breadcrumb-active">Settings</span>
        </div>
        <h1 className="settings-page-title">Settings</h1>
        <p className="settings-page-subtitle">Manage your TutorHire account</p>
      </div>

      <div className="settings-grid">
        <MyReportsSection reporterId={profile.uid} />
        <AccountSettingsSection
          email={profile.email}
          onResetPassword={handleResetPassword}
          resettingPassword={resettingPassword}
          role="parent"
        />
      </div>
    </div>
  )
}

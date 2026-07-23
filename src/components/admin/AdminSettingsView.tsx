import { Icon } from '@iconify/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminSuspensionPolicyNote } from '@/components/admin/AdminSuspensionPolicyNote'
import { ADMIN_INTERNAL_RULES_INTRO } from '@/constants/adminInternalRules'
import { useAuth } from '@/context/AuthContext'
import { useAdminShell } from '@/context/AdminShellContext'
import {
  PLATFORM_LOCATION,
  PLATFORM_NAME,
  PLATFORM_SUPPORT_EMAIL,
  PLATFORM_TAGLINE,
  PLATFORM_VERIFICATION_FEE,
  PLATFORM_VERSION,
} from '@/constants/platform'
import {
  PRIVACY_POLICY_PATH,
  PRIVACY_POLICY_TITLE,
  TERMS_OF_SERVICE_PATH,
  TERMS_OF_SERVICE_TITLE,
} from '@/constants/platformLegal'
import { PLATFORM_LEGAL_POLICY_LINKS } from '@/constants/platformPolicies'
import { formatAdminDate } from '@/utils/adminUi'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/admin-settings.css'

type SettingsTab = 'profile' | 'appearance' | 'platform' | 'policies'

const SETTINGS_TABS: { id: SettingsTab; label: string; icon: string }[] = [
  { id: 'profile', label: 'Profile', icon: 'ph:user-circle' },
  { id: 'appearance', label: 'Appearance', icon: 'ph:palette' },
  { id: 'platform', label: 'Platform', icon: 'ph:buildings' },
  { id: 'policies', label: 'Policies', icon: 'ph:scales' },
]

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="admin-settings-field">
      <div className="admin-settings-field-label">{label}</div>
      <div className="admin-settings-field-value">{value}</div>
    </div>
  )
}

export function AdminSettingsView() {
  const { profile, resetPassword } = useAuth()
  const { theme, toggleTheme, sidebarCollapsed, toggleSidebarCollapsed, showToast } = useAdminShell()
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')
  const [resettingPassword, setResettingPassword] = useState(false)

  if (!profile) return null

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

  return (
    <>
      <AdminPageHeader
        badge="System"
        title="Settings"
        subtitle="Admin account preferences and platform reference"
      />

      <div className="admin-settings-layout admin-fade-in admin-fd2">
        <nav className="admin-settings-tabs" aria-label="Settings sections">
          {SETTINGS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`admin-settings-tab${activeTab === tab.id ? ' active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? 'page' : undefined}
            >
              <Icon icon={tab.icon} />
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="admin-settings-panel">
          {activeTab === 'profile' && (
            <>
              <div className="admin-settings-card">
                <div className="admin-settings-card-title">
                  <Icon icon="ph:user-circle" style={{ color: '#06b6d4' }} />
                  Admin profile
                </div>
                <p className="admin-settings-card-desc">Your administrator account on TutorHire</p>
                <div className="admin-settings-field-grid">
                  <ReadOnlyField label="Full name" value={profile.displayName} />
                  <ReadOnlyField label="Email address" value={profile.email} />
                  <ReadOnlyField label="Role" value="Admin" />
                  <ReadOnlyField label="Member since" value={formatAdminDate(profile.createdAt)} />
                </div>
              </div>

              <div className="admin-settings-card">
                <div className="admin-settings-card-title">
                  <Icon icon="ph:lock-key" style={{ color: '#f59e0b' }} />
                  Password
                </div>
                <p className="admin-settings-card-desc">
                  We&apos;ll email you a secure link to set a new password.
                </p>
                <div className="admin-settings-row-action">
                  <div>
                    <div className="admin-settings-row-title">Change password</div>
                    <div className="admin-settings-row-hint">Uses Firebase password reset email</div>
                  </div>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => void handleResetPassword()}
                    disabled={resettingPassword}
                  >
                    <Icon icon="ph:key" style={{ fontSize: 14 }} />
                    {resettingPassword ? 'Sending…' : 'Send reset email'}
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === 'appearance' && (
            <div className="admin-settings-card">
              <div className="admin-settings-card-title">
                <Icon icon="ph:palette" style={{ color: '#06b6d4' }} />
                Appearance
              </div>
              <p className="admin-settings-card-desc">Customize how the admin panel looks on this device</p>

              <div className="admin-settings-setting-row">
                <div className="admin-settings-setting-info">
                  <h4>Theme</h4>
                  <p>Dark or light mode for the admin dashboard</p>
                </div>
                <div className="admin-settings-theme-btns">
                  <button
                    type="button"
                    className={`admin-settings-theme-btn${theme === 'dark' ? ' active' : ''}`}
                    onClick={() => theme !== 'dark' && toggleTheme()}
                  >
                    <Icon icon="ph:moon" style={{ fontSize: 16 }} />
                    Dark
                  </button>
                  <button
                    type="button"
                    className={`admin-settings-theme-btn${theme === 'light' ? ' active' : ''}`}
                    onClick={() => theme !== 'light' && toggleTheme()}
                  >
                    <Icon icon="ph:sun" style={{ fontSize: 16 }} />
                    Light
                  </button>
                </div>
              </div>

              <div className="admin-settings-setting-row">
                <div className="admin-settings-setting-info">
                  <h4>Collapsed sidebar</h4>
                  <p>Show icon-only navigation to save horizontal space</p>
                </div>
                <button
                  type="button"
                  className={`admin-settings-toggle${sidebarCollapsed ? ' on' : ''}`}
                  onClick={toggleSidebarCollapsed}
                  aria-pressed={sidebarCollapsed}
                  aria-label="Toggle collapsed sidebar"
                >
                  <span className="admin-settings-toggle-knob" />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'platform' && (
            <div className="admin-settings-card">
              <div className="admin-settings-card-title">
                <Icon icon="ph:buildings" style={{ color: '#06b6d4' }} />
                Platform information
              </div>
              <p className="admin-settings-card-desc">
                Read-only reference values used across TutorHire. Changes require a code update or
                deployment.
              </p>
              <div className="admin-settings-field-grid">
                <ReadOnlyField label="Platform name" value={PLATFORM_NAME} />
                <ReadOnlyField label="Location" value={PLATFORM_LOCATION} />
                <ReadOnlyField label="Version" value={PLATFORM_VERSION} />
                <ReadOnlyField
                  label="Verification fee"
                  value={`₱${PLATFORM_VERIFICATION_FEE.toLocaleString('en-PH')} / tutor`}
                />
              </div>
              <div className="admin-settings-field" style={{ marginTop: 16 }}>
                <div className="admin-settings-field-label">Tagline</div>
                <div className="admin-settings-field-value admin-settings-field-value--multiline">
                  {PLATFORM_TAGLINE}
                </div>
              </div>
              <div className="admin-settings-field-grid" style={{ marginTop: 16 }}>
                <ReadOnlyField label="Support email" value={PLATFORM_SUPPORT_EMAIL} />
              </div>
            </div>
          )}

          {activeTab === 'policies' && (
            <>
              <div className="admin-settings-card">
                <div className="admin-settings-card-title">
                  <Icon icon="ph:scales" style={{ color: '#6366f1' }} />
                  Legal &amp; policies
                </div>
                <p className="admin-settings-card-desc">
                  Public policies users accept at registration and see in Help
                </p>
                <div className="admin-settings-policy-links">
                  <Link to={TERMS_OF_SERVICE_PATH} className="admin-settings-policy-link">
                    <Icon icon="ph:file-text" width={16} />
                    {TERMS_OF_SERVICE_TITLE}
                  </Link>
                  <Link to={PRIVACY_POLICY_PATH} className="admin-settings-policy-link">
                    <Icon icon="ph:shield-check" width={16} />
                    {PRIVACY_POLICY_TITLE}
                  </Link>
                  {PLATFORM_LEGAL_POLICY_LINKS.map((link) => (
                    <Link key={link.to} to={link.to} className="admin-settings-policy-link">
                      <Icon icon="ph:book-open-text" width={16} />
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="admin-settings-card">
                <div className="admin-settings-card-title">
                  <Icon icon="ph:shield-warning" style={{ color: '#f59e0b' }} />
                  Internal admin rules
                </div>
                <p className="admin-settings-card-desc">{ADMIN_INTERNAL_RULES_INTRO}</p>
                <AdminSuspensionPolicyNote collapsible={false} />
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}

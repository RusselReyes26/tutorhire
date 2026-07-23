import { Icon } from '@iconify/react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ParentAccountDetailsSection } from '@/components/parent/ParentAccountDetailsSection'
import { AccountSettingsSection } from '@/components/settings/AccountSettingsSection'
import { LegalPoliciesSection } from '@/components/settings/LegalPoliciesSection'
import { NotificationPreferencesSection } from '@/components/settings/NotificationPreferencesSection'
import { PrivacySettingsSection } from '@/components/settings/PrivacySettingsSection'
import { MyReportsSection } from '@/components/reports/MyReportsSection'
import { SettingRow, SettingsSection } from '@/components/settings/SettingParts'
import { useAuth } from '@/context/AuthContext'
import { useParentShell } from '@/context/ParentShellContext'
import { SUPPORT_TICKET_SUCCESS_MESSAGE } from '@/constants/supportTickets'
import { DEFAULT_NOTIFICATION_PREFERENCES } from '@/types/notificationPreferences'
import type { NotificationPreferences } from '@/types/notificationPreferences'
import {
  updateUserNotificationPreferences,
  updateUserShowOnlineStatus,
} from '@/services/users'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { replayWorkplaceTutorial } from '@/services/workplaceTutorial'
import '@/styles/settings.css'

export function ParentSettingsPage() {
  const { profile, resetPassword, refreshProfile } = useAuth()
  const { showToast } = useParentShell()
  const [resettingPassword, setResettingPassword] = useState(false)
  const [reportsRefreshKey, setReportsRefreshKey] = useState(0)
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(
    () => profile?.notificationPreferences ?? DEFAULT_NOTIFICATION_PREFERENCES,
  )
  const [showOnlineStatus, setShowOnlineStatus] = useState(
    () => profile?.showOnlineStatus !== false,
  )

  useEffect(() => {
    if (!profile) return
    setShowOnlineStatus(profile.showOnlineStatus !== false)
  }, [profile])

  const updateNotifPrefs = useCallback(
    async (patch: Partial<NotificationPreferences>) => {
      if (!profile) throw new Error('Not signed in')
      const saved = await updateUserNotificationPreferences(profile.uid, patch)
      setNotifPrefs(saved)
      void refreshProfile()
      return saved
    },
    [profile, refreshProfile],
  )

  function handleOnlineStatusChange(checked: boolean) {
    if (!profile) return
    setShowOnlineStatus(checked)
    void updateUserShowOnlineStatus(profile.uid, checked)
      .then(() => {
        void refreshProfile()
        showToast(
          checked ? 'Online status visible' : 'Online status hidden',
          'ph:broadcast',
        )
      })
      .catch((err) => {
        setShowOnlineStatus(!checked)
        showToast(getFirebaseErrorMessage(err), 'ph:warning')
      })
  }

  function handleTicketSubmitted() {
    showToast(SUPPORT_TICKET_SUCCESS_MESSAGE, 'ph:ticket-fill')
    setReportsRefreshKey((key) => key + 1)
  }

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
        <ParentAccountDetailsSection
          profile={profile}
          onUpdated={refreshProfile}
          onToast={showToast}
        />

        <PrivacySettingsSection
          role="parent"
          showOnlineStatus={showOnlineStatus}
          onShowOnlineStatusChange={handleOnlineStatusChange}
        />

        <NotificationPreferencesSection
          role="parent"
          initialPrefs={profile.notificationPreferences ?? notifPrefs}
          onUpdate={updateNotifPrefs}
          onToast={showToast}
        />

        <AccountSettingsSection
          email={profile.email}
          onResetPassword={handleResetPassword}
          resettingPassword={resettingPassword}
          role="parent"
          onTicketSubmitted={handleTicketSubmitted}
        />

        <LegalPoliciesSection profile={profile} helpPath="/parent/help" />
        <MyReportsSection reporterId={profile.uid} refreshKey={reportsRefreshKey} />

        <SettingsSection title="Workplace tutorial" icon="ph:play-circle" iconColor="#06b6d4">
          <SettingRow
            icon="ph:book-open"
            iconColor="#06b6d4"
            title="Replay workplace tutorial"
            description="Reopens the first-time onboarding walkthrough for your parent workspace."
          >
            <button
              type="button"
              className="btn-ghost"
              style={{ height: 38 }}
              onClick={async () => {
                try {
                  await replayWorkplaceTutorial(profile.uid)
                  showToast('Tutorial replay is ready.', 'ph:check-circle-fill')
                  window.location.assign('/parent')
                } catch (err) {
                  showToast(getFirebaseErrorMessage(err), 'ph:warning')
                }
              }}
            >
              Replay
            </button>
          </SettingRow>
        </SettingsSection>
      </div>
    </div>
  )
}

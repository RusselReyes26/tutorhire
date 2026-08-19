import { Icon } from '@iconify/react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PendingParentLinksSection } from '@/components/student/PendingParentLinksSection'
import { MyReportsSection } from '@/components/reports/MyReportsSection'
import { LegalPoliciesSection } from '@/components/settings/LegalPoliciesSection'
import { AccountSettingsSection } from '@/components/settings/AccountSettingsSection'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { SettingRow, SettingsSection, SettingToggle } from '@/components/settings/SettingParts'
import { PrivacySettingsSection } from '@/components/settings/PrivacySettingsSection'
import { useAuth } from '@/context/AuthContext'
import { useStudentShell } from '@/context/StudentShellContext'
import { getLinkedParents, type LinkedParent } from '@/services/parents'
import {
  applyFontSize,
  fontSizeLabel,
  type FontSizeOption,
} from '@/utils/studentSettings'
import { SUPPORT_TICKET_SUCCESS_MESSAGE } from '@/constants/supportTickets'
import {
  STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY,
  STUDENT_ELIGIBILITY_TEEN_AGE_SUMMARY,
} from '@/constants/studentEligibilityPolicy'
import { formatParentStudentRelationship } from '@/constants/parentStudentRelationship'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { replayWorkplaceTutorial } from '@/services/workplaceTutorial'
import '@/styles/settings.css'

const FONT_OPTIONS: FontSizeOption[] = ['small', 'default', 'medium', 'large']

export function StudentSettingsPage() {
  const { profile, resetPassword } = useAuth()
  const {
    theme,
    setTheme,
    showToast,
    sidebarCollapsed,
    setSidebarCollapsed,
    settings,
    settingsReady,
    updateAppSettings,
  } = useStudentShell()
  const [resettingPassword, setResettingPassword] = useState(false)
  const [reportsRefreshKey, setReportsRefreshKey] = useState(0)
  const [linkedParents, setLinkedParents] = useState<LinkedParent[]>([])
  const [loadingParents, setLoadingParents] = useState(true)

  function handleTicketSubmitted() {
    showToast(SUPPORT_TICKET_SUCCESS_MESSAGE, 'ph:ticket-fill')
    setReportsRefreshKey((key) => key + 1)
  }

  const loadLinkedParents = useCallback(async () => {
    if (!profile) return
    setLoadingParents(true)
    try {
      setLinkedParents(await getLinkedParents(profile.uid))
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setLoadingParents(false)
    }
  }, [profile, showToast])

  useEffect(() => {
    void loadLinkedParents()
  }, [loadLinkedParents])

  const persist = useCallback(
    (patch: Parameters<typeof updateAppSettings>[0], toast?: { msg: string; icon: string }) => {
      void updateAppSettings(patch).catch((err) => {
        showToast(getFirebaseErrorMessage(err), 'ph:warning')
      })
      if (toast) showToast(toast.msg, toast.icon)
    },
    [showToast, updateAppSettings],
  )

  function handleTheme(next: 'dark' | 'light') {
    if (theme === next) return
    setTheme(next)
    persist(
      { theme: next },
      {
        msg: `Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`,
        icon: next === 'dark' ? 'ph:moon' : 'ph:sun',
      },
    )
  }

  function handleFontSize(value: FontSizeOption) {
    applyFontSize(value)
    persist({ fontSize: value }, { msg: `Font size set to ${fontSizeLabel(value)}`, icon: 'ph:text-aa' })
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
  if (!settingsReady) return <LoadingSpinner label="Loading settings..." size="sm" variant="student" />

  return (
    <div className="settings-scope">
      <div className="settings-page-header">
        <div className="settings-page-breadcrumb">
          <Link to="/student" className="settings-page-breadcrumb-muted">
            Dashboard
          </Link>
          <Icon icon="ph:caret-right" width={10} style={{ color: 'var(--text-ghost)' }} />
          <span className="settings-page-breadcrumb-active">Settings</span>
        </div>
        <h1 className="settings-page-title">Settings</h1>
        <p className="settings-page-subtitle">Customize your TutorHire experience</p>
      </div>

      <div className="settings-grid">
        <SettingsSection title="Parent guardians" icon="ph:users-three" iconColor="#06b6d4">
          <PendingParentLinksSection
            studentId={profile.uid}
            showToast={showToast}
            onChanged={loadLinkedParents}
          />

          <div className="settings-guardians-panel">
            <div className="settings-guardians-status">
              <div className="settings-guardians-status-main">
                <div className="settings-icon settings-guardians-status-icon">
                  <Icon icon="ph:link-simple" style={{ color: '#06b6d4', fontSize: 16 }} />
                </div>
                <div>
                  <div className="settings-label-text">Linked parents</div>
                  <div className="settings-guardians-status-sub">
                    {loadingParents
                      ? 'Checking your parent links…'
                      : linkedParents.length > 0
                        ? 'These accounts can view your progress and help manage bookings.'
                        : 'No parent is linked to this account yet.'}
                  </div>
                </div>
              </div>
              <span
                className={`settings-guardians-badge${
                  !loadingParents && linkedParents.length === 0 ? ' is-empty' : ''
                }${!loadingParents && linkedParents.length > 0 ? ' is-linked' : ''}`}
              >
                {loadingParents
                  ? 'Loading'
                  : linkedParents.length > 0
                    ? `${linkedParents.length} linked`
                    : 'None linked'}
              </span>
            </div>

            {!loadingParents && linkedParents.length > 0 ? (
              <div className="settings-guardians-list">
                {linkedParents.map((parent) => (
                  <div key={parent.uid} className="settings-guardians-person">
                    <div className="settings-guardians-person-avatar">
                      <Icon icon="ph:user" width={16} />
                    </div>
                    <div className="settings-guardians-person-copy">
                      <div className="settings-guardians-person-name">{parent.displayName}</div>
                      <div className="settings-guardians-person-meta">
                        {parent.relationship
                          ? `${parent.email} · ${formatParentStudentRelationship(parent.relationship)}`
                          : parent.email}
                      </div>
                    </div>
                    <span className="settings-guardians-person-pill">Linked</span>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="settings-guardians-guide">
              <div className="settings-guardians-guide-title">How linking works</div>
              <ul className="settings-guardians-guide-list">
                <li>{STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY}</li>
                <li>{STUDENT_ELIGIBILITY_TEEN_AGE_SUMMARY}</li>
              </ul>
              {!loadingParents && linkedParents.length === 0 ? (
                <div className="settings-guardians-howto">
                  <Icon icon="ph:info" className="settings-guardians-howto-icon" />
                  <p>
                    Ask your parent to create a TutorHire account, finish parent verification, then
                    send a link request from <strong>My children</strong> using your email{' '}
                    <span className="settings-guardians-email">{profile.email}</span> and birthdate.
                    Confirm the request here when it appears.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </SettingsSection>

        <PrivacySettingsSection
          role="student"
          showOnlineStatus={settings.showOnlineStatus}
          onShowOnlineStatusChange={(checked) =>
            persist(
              { showOnlineStatus: checked },
              {
                msg: checked ? 'Online status visible' : 'Online status hidden',
                icon: 'ph:broadcast',
              },
            )
          }
          studentPrivacy={{
            values: {
              profileVisibility: settings.profileVisibility,
              showProgressToTutors: settings.showProgressToTutors,
              showOnlineStatus: settings.showOnlineStatus,
              showRatings: settings.showRatings,
            },
            onProfileVisibilityChange: (value) =>
              persist(
                { profileVisibility: value },
                {
                  msg:
                    value === 'nobody'
                      ? 'Profile hidden from tutors'
                      : 'Profile visible to your tutors',
                  icon: 'ph:eye',
                },
              ),
            onShowProgressChange: (checked) =>
              persist(
                { showProgressToTutors: checked },
                {
                  msg: checked ? 'Progress visible to tutors' : 'Progress hidden',
                  icon: 'ph:chart-line-up',
                },
              ),
            onShowRatingsChange: (checked) =>
              persist(
                { showRatings: checked },
                {
                  msg: checked ? 'Name shown on reviews' : 'Reviews appear as anonymous',
                  icon: 'ph:star',
                },
              ),
          }}
        />

        <SettingsSection title="Appearance" icon="ph:palette" iconColor="#8b5cf6">
          <SettingRow
            icon="ph:moon-stars"
            iconColor="#8b5cf6"
            title="Theme"
            description="Choose between dark and light mode"
          >
            <div className="settings-theme-btns">
              <button
                type="button"
                className={`settings-theme-btn${theme === 'dark' ? ' active' : ''}`}
                onClick={() => handleTheme('dark')}
              >
                <Icon icon="ph:moon" width={15} style={{ color: '#8b5cf6' }} />
                Dark
              </button>
              <button
                type="button"
                className={`settings-theme-btn${theme === 'light' ? ' active' : ''}`}
                onClick={() => handleTheme('light')}
              >
                <Icon icon="ph:sun" width={15} />
                Light
              </button>
            </div>
          </SettingRow>
          <SettingRow
            icon="ph:text-aa"
            iconColor="#06b6d4"
            title="Font Size"
            description="Adjust text size across the platform"
          >
            <select
              className="settings-input narrow"
              style={{ width: 140 }}
              value={settings.fontSize}
              onChange={(e) => handleFontSize(e.target.value as FontSizeOption)}
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {fontSizeLabel(opt)}
                </option>
              ))}
            </select>
          </SettingRow>
          <SettingRow
            icon="ph:sidebar-simple"
            iconColor="#f59e0b"
            title="Compact Sidebar"
            description="Use a narrower sidebar to maximize content space"
          >
            <SettingToggle
              checked={sidebarCollapsed}
              ariaLabel="Compact sidebar"
              onChange={(checked) => {
                setSidebarCollapsed(checked)
                persist(
                  { sidebarCollapsed: checked },
                  {
                    msg: checked ? 'Compact sidebar enabled' : 'Compact sidebar disabled',
                    icon: 'ph:sidebar-simple',
                  },
                )
              }}
            />
          </SettingRow>
        </SettingsSection>

        <AccountSettingsSection
          email={profile.email}
          onResetPassword={handleResetPassword}
          resettingPassword={resettingPassword}
          role="student"
          onTicketSubmitted={handleTicketSubmitted}
        />

        <div className="settings-section-span-2">
          <LegalPoliciesSection profile={profile} helpPath="/student/help" />
        </div>

        <MyReportsSection reporterId={profile.uid} refreshKey={reportsRefreshKey} />

        <SettingsSection title="Workplace tutorial" icon="ph:play-circle" iconColor="#06b6d4">
          <SettingRow
            icon="ph:book-open"
            iconColor="#06b6d4"
            title="Replay workplace tutorial"
            description="Reopens the first-time onboarding walkthrough for your dashboard."
          >
            <button
              type="button"
              className="btn-ghost"
              style={{ height: 38 }}
              onClick={async () => {
                try {
                  if (!profile) return
                  await replayWorkplaceTutorial(profile.uid)
                  showToast('Tutorial replay is ready.', 'ph:check-circle-fill')
                  window.location.assign('/student')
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

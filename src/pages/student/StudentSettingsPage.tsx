import { Icon } from '@iconify/react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PendingParentLinksSection } from '@/components/student/PendingParentLinksSection'
import { MyReportsSection } from '@/components/reports/MyReportsSection'
import { LegalPoliciesSection } from '@/components/settings/LegalPoliciesSection'
import { AccountSettingsSection } from '@/components/settings/AccountSettingsSection'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { SettingRow, SettingsSection, SettingToggle } from '@/components/settings/SettingParts'
import { useAuth } from '@/context/AuthContext'
import { useStudentShell } from '@/context/StudentShellContext'
import { getLinkedParents, type LinkedParent } from '@/services/parents'
import {
  applyFontSize,
  fontSizeLabel,
  type FontSizeOption,
  type ProfileVisibility,
} from '@/utils/studentSettings'
import { SUPPORT_TICKET_SUCCESS_MESSAGE } from '@/constants/supportTickets'
import {
  STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY,
  STUDENT_ELIGIBILITY_TEEN_AGE_SUMMARY,
} from '@/constants/studentEligibilityPolicy'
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

        <SettingsSection title="Privacy" icon="ph:shield-check" iconColor="#10b981">
          <SettingRow
            icon="ph:eye"
            iconColor="#10b981"
            title="Profile Visibility"
            description="Controls whether tutors you've completed sessions with can see your grade, school, and bio"
          >
            <select
              className="settings-input narrow"
              style={{ width: 180 }}
              value={settings.profileVisibility}
              onChange={(e) =>
                persist(
                  { profileVisibility: e.target.value as ProfileVisibility },
                  { msg: `Visibility set to ${e.target.value}`, icon: 'ph:eye' },
                )
              }
            >
              <option value="everyone">Everyone</option>
              <option value="tutors">Tutors Only</option>
              <option value="nobody">Nobody</option>
            </select>
          </SettingRow>
          <SettingRow
            icon="ph:chart-line-up"
            iconColor="#06b6d4"
            title="Show Progress to Tutors"
            description="Let tutors you've completed sessions with see your grade and school on their student list"
          >
            <SettingToggle
              checked={settings.showProgressToTutors}
              ariaLabel="Show progress to tutors"
              onChange={(checked) =>
                persist(
                  { showProgressToTutors: checked },
                  {
                    msg: checked ? 'Progress visible to tutors' : 'Progress hidden',
                    icon: 'ph:chart-line-up',
                  },
                )
              }
            />
          </SettingRow>
          <SettingRow
            icon="ph:video-camera"
            iconColor="#8b5cf6"
            title="Show Online Status"
            description="Let others see when you're online in messages"
          >
            <SettingToggle
              checked={settings.showOnlineStatus}
              ariaLabel="Show online status"
              onChange={(checked) =>
                persist(
                  { showOnlineStatus: checked },
                  {
                    msg: checked ? 'Online status visible' : 'Online status hidden',
                    icon: 'ph:video-camera',
                  },
                )
              }
            />
          </SettingRow>
          <SettingRow
            icon="ph:star"
            iconColor="#f59e0b"
            title="Show name on reviews"
            description="Show your name on public tutor profile reviews"
          >
            <SettingToggle
              checked={settings.showRatings}
              ariaLabel="Show ratings"
              onChange={(checked) =>
                persist(
                  { showRatings: checked },
                  {
                    msg: checked ? 'Ratings visible' : 'Ratings hidden',
                    icon: 'ph:star',
                  },
                )
              }
            />
          </SettingRow>
        </SettingsSection>

        <SettingsSection title="Parent guardians" icon="ph:users-three" iconColor="#06b6d4">
          <PendingParentLinksSection
            studentId={profile.uid}
            showToast={showToast}
            onChanged={loadLinkedParents}
          />
          <SettingRow
            icon="ph:users-three"
            iconColor="#06b6d4"
            title="Linked parents"
            description={`${STUDENT_ELIGIBILITY_CHILD_AGE_SUMMARY} ${STUDENT_ELIGIBILITY_TEEN_AGE_SUMMARY}`}
          >
            <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'right' }}>
              {loadingParents
                ? 'Loading...'
                : linkedParents.length > 0
                  ? `${linkedParents.length} linked`
                  : 'None linked'}
            </div>
          </SettingRow>
          {!loadingParents && linkedParents.length === 0 && (
            <p style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.6, marginTop: -4 }}>
              Ask your parent to create a TutorHire account, complete parent verification, and send a link
              request from <strong>My children</strong> using your student email ({profile.email}) and
              birthdate. You must confirm the request here.
            </p>
          )}
          {!loadingParents &&
            linkedParents.map((parent) => (
              <SettingRow
                key={parent.uid}
                icon="ph:user-circle"
                iconColor="#10b981"
                title={parent.displayName}
                description={parent.email}
              >
                <span style={{ fontSize: 12, color: 'var(--verified-text)' }}>Linked</span>
              </SettingRow>
            ))}
        </SettingsSection>

        <MyReportsSection reporterId={profile.uid} refreshKey={reportsRefreshKey} />

        <LegalPoliciesSection profile={profile} helpPath="/student/help" />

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

        <AccountSettingsSection
          email={profile.email}
          onResetPassword={handleResetPassword}
          resettingPassword={resettingPassword}
          role="student"
          onTicketSubmitted={handleTicketSubmitted}
        />
      </div>
    </div>
  )
}

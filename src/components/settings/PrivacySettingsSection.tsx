import type { ReactNode } from 'react'
import { SettingRow, SettingsSection, SettingToggle } from '@/components/settings/SettingParts'
import type { UserRole } from '@/types'
import type { ProfileVisibility } from '@/utils/studentSettings'

export interface StudentPrivacyValues {
  profileVisibility: ProfileVisibility
  showOnlineStatus: boolean
  showProgressToTutors: boolean
  showRatings: boolean
}

interface PrivacySettingsSectionProps {
  role: UserRole
  showOnlineStatus: boolean
  onShowOnlineStatusChange: (checked: boolean) => void
  /** Student-only privacy controls. */
  studentPrivacy?: {
    values: StudentPrivacyValues
    onProfileVisibilityChange: (value: ProfileVisibility) => void
    onShowProgressChange: (checked: boolean) => void
    onShowRatingsChange: (checked: boolean) => void
  }
  /** Extra content in the same card (e.g. notification prefs). */
  children?: ReactNode
  title?: string
}

export function PrivacySettingsSection({
  role,
  showOnlineStatus,
  onShowOnlineStatusChange,
  studentPrivacy,
  children,
  title = 'Privacy',
}: PrivacySettingsSectionProps) {
  const isStudent = role === 'student'

  return (
    <SettingsSection title={title} icon="ph:shield-check" iconColor="#10b981">
      {isStudent && studentPrivacy ? (
        <>
          <SettingRow
            icon="ph:eye"
            iconColor="#10b981"
            title="Share profile with tutors"
            description="Tutors you've completed a session with can see your school, bio, location, and contact details"
          >
            <select
              className="settings-input narrow"
              style={{ width: 200 }}
              value={studentPrivacy.values.profileVisibility}
              onChange={(e) =>
                studentPrivacy.onProfileVisibilityChange(e.target.value as ProfileVisibility)
              }
            >
              <option value="tutors">Tutors with sessions</option>
              <option value="nobody">Hidden</option>
            </select>
          </SettingRow>
          <SettingRow
            icon="ph:chart-line-up"
            iconColor="#06b6d4"
            title="Show progress to tutors"
            description="Also share your grade level and assignment progress with those tutors"
          >
            <SettingToggle
              checked={studentPrivacy.values.showProgressToTutors}
              ariaLabel="Show progress to tutors"
              onChange={studentPrivacy.onShowProgressChange}
            />
          </SettingRow>
        </>
      ) : null}

      <SettingRow
        icon="ph:broadcast"
        iconColor="#8b5cf6"
        title="Show online status"
        description="Let others see when you're online in messages"
      >
        <SettingToggle
          checked={showOnlineStatus}
          ariaLabel="Show online status"
          onChange={onShowOnlineStatusChange}
        />
      </SettingRow>

      {isStudent && studentPrivacy ? (
        <SettingRow
          icon="ph:star"
          iconColor="#f59e0b"
          title="Show name on reviews"
          description="Show your name on public tutor profile reviews (not session ratings)"
        >
          <SettingToggle
            checked={studentPrivacy.values.showRatings}
            ariaLabel="Show name on reviews"
            onChange={studentPrivacy.onShowRatingsChange}
          />
        </SettingRow>
      ) : null}

      {children}
    </SettingsSection>
  )
}

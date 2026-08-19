import { Icon } from '@iconify/react'
import { useCallback, useEffect, useState } from 'react'
import { SettingRow, SettingsSection, SettingToggle } from '@/components/settings/SettingParts'
import type { UserRole } from '@/types'
import type { NotificationPreferences } from '@/types/notificationPreferences'
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  getNotifPrefRows,
} from '@/types/notificationPreferences'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

type PrefsUpdater = (
  patch: Partial<NotificationPreferences>,
) => Promise<NotificationPreferences>

interface NotificationPreferencesSectionProps {
  role: UserRole
  /** Initial prefs (e.g. from loaded profile). */
  initialPrefs?: NotificationPreferences | null
  /** Persist a single-key patch; return saved prefs. */
  onUpdate: PrefsUpdater
  onToast: (message: string, icon: string) => void
  /** settings = Settings page cards; profile = student profile tab; embedded = rows only (inside another card). */
  variant?: 'settings' | 'profile' | 'embedded'
}

export function NotificationPreferencesSection({
  role,
  initialPrefs,
  onUpdate,
  onToast,
  variant = 'settings',
}: NotificationPreferencesSectionProps) {
  const [prefs, setPrefs] = useState<NotificationPreferences>(
    initialPrefs ?? DEFAULT_NOTIFICATION_PREFERENCES,
  )

  useEffect(() => {
    if (initialPrefs) setPrefs(initialPrefs)
  }, [initialPrefs])

  const toggle = useCallback(
    (key: keyof NotificationPreferences) => {
      const nextValue = !prefs[key]
      setPrefs((current) => ({ ...current, [key]: nextValue }))
      void onUpdate({ [key]: nextValue })
        .then((saved) => {
          setPrefs(saved)
          onToast('Preference updated', 'ph:check-circle-fill')
        })
        .catch((err) => {
          setPrefs((current) => ({ ...current, [key]: !nextValue }))
          onToast(getFirebaseErrorMessage(err), 'ph:warning')
        })
    },
    [onToast, onUpdate, prefs],
  )

  const rows = getNotifPrefRows(role)

  if (variant === 'embedded') {
    return (
      <div className="settings-embedded-notifications">
        <div className="settings-embedded-notifications-heading">
          <Icon icon="ph:bell-ringing" style={{ color: '#f59e0b', fontSize: 15 }} aria-hidden />
          <span>Notifications</span>
        </div>
        <p className="settings-label-desc" style={{ margin: '0 0 8px', padding: '0 4px' }}>
          Choose which in-app bell alerts you want for your tutoring activity
        </p>
        {rows.map(({ label, desc, key, icon, iconColor }) => (
          <SettingRow
            key={label}
            icon={icon}
            iconColor={iconColor}
            title={label}
            description={desc}
          >
            <SettingToggle
              checked={prefs[key]}
              onChange={() => toggle(key)}
              ariaLabel={label}
            />
          </SettingRow>
        ))}
      </div>
    )
  }

  if (variant === 'profile') {
    return (
      <div className="profile-section-card profile-fade-in" style={{ padding: 28 }}>
        <div className="profile-card-title profile-card-title-tight">
          <Icon icon="ph:bell-ringing" style={{ color: '#f59e0b', fontSize: 18 }} />
          Notification Preferences
        </div>
        <p className="profile-card-subtitle" style={{ marginBottom: 20 }}>
          Choose which in-app bell alerts you want for your tutoring activity
        </p>

        {rows.map(({ label, desc, key }) => (
          <div key={label} className="profile-notif-row">
            <div>
              <div className="profile-notif-label">{label}</div>
              <div className="profile-notif-desc">{desc}</div>
            </div>
            <div className="profile-notif-toggles">
              <label className="profile-toggle-switch">
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={() => toggle(key)}
                  aria-label={label}
                />
                <span className="profile-toggle-slider" />
              </label>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <SettingsSection title="Notifications" icon="ph:bell-ringing" iconColor="#f59e0b">
      <p className="settings-label-desc" style={{ margin: '0 0 8px', padding: '0 4px' }}>
        Choose which in-app bell alerts you want for your tutoring activity
      </p>
      {rows.map(({ label, desc, key, icon, iconColor }) => (
        <SettingRow
          key={label}
          icon={icon}
          iconColor={iconColor}
          title={label}
          description={desc}
        >
          <SettingToggle
            checked={prefs[key]}
            onChange={() => toggle(key)}
            ariaLabel={label}
          />
        </SettingRow>
      ))}
    </SettingsSection>
  )
}

import { Icon } from '@iconify/react'
import type { ReactNode } from 'react'

export function SettingsSection({
  title,
  icon,
  iconColor,
  children,
  className = '',
  headerClassName = '',
  titleClassName = '',
}: {
  title: string
  icon: string
  iconColor: string
  children: ReactNode
  className?: string
  headerClassName?: string
  titleClassName?: string
}) {
  return (
    <div className={`settings-section-card ${className}`.trim()}>
      <div className={`settings-section-header ${headerClassName}`.trim()}>
        <span className={`settings-section-title ${titleClassName}`.trim()}>
          <Icon icon={icon} style={{ color: iconColor, fontSize: 16 }} />
          {title}
        </span>
      </div>
      <div className="settings-section-body">{children}</div>
    </div>
  )
}

export function SettingRow({
  icon,
  iconColor,
  title,
  description,
  children,
}: {
  icon: string
  iconColor: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="settings-row">
      <div className="settings-label">
        <div className="settings-icon">
          <Icon icon={icon} style={{ color: iconColor, fontSize: 16 }} />
        </div>
        <div>
          <div className="settings-label-text">{title}</div>
          <div className="settings-label-desc">{description}</div>
        </div>
      </div>
      {children}
    </div>
  )
}

export function SettingToggle({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  ariaLabel: string
}) {
  return (
    <label className="settings-toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={ariaLabel}
      />
      <span className="settings-toggle-slider" />
    </label>
  )
}

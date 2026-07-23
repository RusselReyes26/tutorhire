export type FontSizeOption = 'small' | 'default' | 'medium' | 'large'
/** Tutors with a completed session, or hidden from all tutors. */
export type ProfileVisibility = 'tutors' | 'nobody'

export interface StudentAppSettings {
  fontSize: FontSizeOption
  profileVisibility: ProfileVisibility
  showProgressToTutors: boolean
  showOnlineStatus: boolean
  showRatings: boolean
}

export const DEFAULT_STUDENT_SETTINGS: StudentAppSettings = {
  fontSize: 'default',
  profileVisibility: 'tutors',
  showProgressToTutors: true,
  showOnlineStatus: true,
  showRatings: true,
}

const SETTINGS_KEY = 'tutorhire-student-settings'

export const SETTINGS_UPDATED_EVENT = 'tutorhire-settings-update'

function settingsKey(uid: string) {
  return `${SETTINGS_KEY}-${uid}`
}

function normalizeProfileVisibility(value: unknown): ProfileVisibility {
  // Legacy "everyone" behaved the same as tutors-with-sessions.
  if (value === 'nobody') return 'nobody'
  return 'tutors'
}

export function readStudentSettings(uid: string): StudentAppSettings {
  try {
    const raw = localStorage.getItem(settingsKey(uid))
    if (!raw) return { ...DEFAULT_STUDENT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<StudentAppSettings> & {
      profileVisibility?: string
    }
    return {
      fontSize: parsed.fontSize ?? DEFAULT_STUDENT_SETTINGS.fontSize,
      profileVisibility: normalizeProfileVisibility(parsed.profileVisibility),
      showProgressToTutors:
        parsed.showProgressToTutors ?? DEFAULT_STUDENT_SETTINGS.showProgressToTutors,
      showOnlineStatus: parsed.showOnlineStatus ?? DEFAULT_STUDENT_SETTINGS.showOnlineStatus,
      showRatings: parsed.showRatings ?? DEFAULT_STUDENT_SETTINGS.showRatings,
    }
  } catch {
    return { ...DEFAULT_STUDENT_SETTINGS }
  }
}

export function writeStudentSettings(uid: string, settings: StudentAppSettings): void {
  try {
    localStorage.setItem(settingsKey(uid), JSON.stringify(settings))
    window.dispatchEvent(new CustomEvent(SETTINGS_UPDATED_EVENT))
  } catch {
    /* ignore */
  }
}

export function clearStudentSettingsLocal(uid: string): void {
  try {
    localStorage.removeItem(settingsKey(uid))
    window.dispatchEvent(new CustomEvent(SETTINGS_UPDATED_EVENT))
  } catch {
    /* ignore */
  }
}

export function readShowOnlineStatus(uid?: string | null): boolean {
  if (!uid) return true
  return readStudentSettings(uid).showOnlineStatus
}

export function applyFontSize(size: FontSizeOption): void {
  document.querySelector('.student-shell')?.setAttribute('data-student-font-size', size)
}

/** Use in inline styles inside the student shell so text respects the font-size setting. */
export function scaledStudentFont(px: number): string {
  return `calc(${px}px * var(--student-fs-scale, 1))`
}

export function fontSizeLabel(size: FontSizeOption): string {
  const labels: Record<FontSizeOption, string> = {
    small: 'Small (12px)',
    default: 'Default (13px)',
    medium: 'Medium (14px)',
    large: 'Large (16px)',
  }
  return labels[size]
}

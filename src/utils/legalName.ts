/** Legal / display full name: letters, spaces, hyphens, apostrophes, periods — no digits or emails. */

const LEGAL_NAME_PATTERN = /^[\p{L}][\p{L}\s.'’\-]*$/u
const EMAIL_LIKE = /@/

export function isValidLegalName(value: string): boolean {
  return legalNameValidationMessage(value) === null
}

export function legalNameValidationMessage(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Legal name is required.'
  if (EMAIL_LIKE.test(trimmed)) {
    return 'Enter your real name, not an email address.'
  }
  if (/\d/.test(trimmed)) {
    return 'Legal name cannot include numbers. Use letters only (spaces, hyphens, and apostrophes are allowed).'
  }
  if (trimmed.length < 2) return 'Enter your full legal name.'
  if (!LEGAL_NAME_PATTERN.test(trimmed)) {
    return 'Legal name can only include letters, spaces, hyphens, apostrophes, and periods.'
  }
  return null
}

/** First / middle / last name parts — no numbers or symbols (letters, spaces, hyphens, apostrophes, periods OK). */
export function personNamePartValidationMessage(
  value: string,
  options: { label: string; required: boolean },
): string | null {
  const trimmed = value.trim()
  if (!trimmed) {
    return options.required ? `${options.label} is required.` : null
  }
  if (EMAIL_LIKE.test(trimmed)) {
    return `Enter your ${options.label.toLowerCase()}, not an email address.`
  }
  if (/\d/.test(trimmed)) {
    return `${options.label} cannot include numbers.`
  }
  if (!LEGAL_NAME_PATTERN.test(trimmed)) {
    return `${options.label} can only include letters, spaces, hyphens, apostrophes, and periods.`
  }
  return null
}

export function formatPersonDisplayName(
  firstName: string,
  middleName: string,
  lastName: string,
): string {
  return [firstName, middleName, lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ')
}

export function splitPersonDisplayName(displayName: string): {
  firstName: string
  middleName: string
  lastName: string
} {
  const parts = displayName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { firstName: '', middleName: '', lastName: '' }
  if (parts.length === 1) return { firstName: parts[0], middleName: '', lastName: '' }
  if (parts.length === 2) return { firstName: parts[0], middleName: '', lastName: parts[1] }
  return {
    firstName: parts[0],
    middleName: parts.slice(1, -1).join(' '),
    lastName: parts[parts.length - 1],
  }
}

/** @deprecated Prefer first/middle/last fields — kept for older single-field flows. */
export function displayNameValidationMessage(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Full name is required.'
  if (EMAIL_LIKE.test(trimmed)) {
    return 'Enter your full name here. Use the Email field for your email address.'
  }
  if (/\d/.test(trimmed)) {
    return 'Full name cannot include numbers. Use letters only (spaces, hyphens, and apostrophes are allowed).'
  }
  if (trimmed.length < 2) return 'Enter your full name (at least 2 characters).'
  if (!LEGAL_NAME_PATTERN.test(trimmed)) {
    return 'Full name can only include letters, spaces, hyphens, apostrophes, and periods.'
  }
  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length < 2) {
    return 'Enter your first and last name.'
  }
  return null
}

export function emailValidationMessage(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Email is required.'
  // Practical email shape; Firebase Auth also validates.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Enter a valid email address.'
  }
  return null
}

export function passwordValidationMessage(value: string): string | null {
  if (!value) return 'Password is required.'
  if (value.length < 6) return 'Password must be at least 6 characters.'
  return null
}

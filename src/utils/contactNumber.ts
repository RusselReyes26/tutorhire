/** Contact / phone number: digits only. Optional on profiles; required on verification. */

export const CONTACT_DIGITS_MIN = 7
export const CONTACT_DIGITS_MAX = 15

/** Strip everything except digits (0–9). */
export function sanitizeContactNumberInput(value: string): string {
  return value.replace(/\D/g, '')
}

export function normalizeContactNumberForSave(value: string): string {
  return sanitizeContactNumberInput(value).slice(0, CONTACT_DIGITS_MAX)
}

export function isValidContactNumber(
  value: string,
  options?: { required?: boolean },
): boolean {
  return contactNumberValidationMessage(value, options) === null
}

export function contactNumberValidationMessage(
  value: string,
  options?: { required?: boolean },
): string | null {
  const digits = sanitizeContactNumberInput(value)
  if (!digits) {
    return options?.required ? 'Phone number is required.' : null
  }
  if (digits.length < CONTACT_DIGITS_MIN) {
    return `Phone number must be at least ${CONTACT_DIGITS_MIN} digits.`
  }
  if (digits.length > CONTACT_DIGITS_MAX) {
    return `Phone number must be at most ${CONTACT_DIGITS_MAX} digits.`
  }
  if (/\D/.test(value.trim())) {
    return 'Phone number must contain numbers only — no letters or symbols.'
  }
  return null
}

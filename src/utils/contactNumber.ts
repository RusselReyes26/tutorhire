/** Optional contact number: digits only, one number per profile. */

const CONTACT_DIGITS_MIN = 7
const CONTACT_DIGITS_MAX = 15

/** Strip everything except digits (0–9). */
export function sanitizeContactNumberInput(value: string): string {
  return value.replace(/\D/g, '')
}

export function normalizeContactNumberForSave(value: string): string {
  return sanitizeContactNumberInput(value).slice(0, CONTACT_DIGITS_MAX)
}

/** Empty is valid (optional). Non-empty must be digits only within length bounds. */
export function isValidContactNumber(value: string): boolean {
  const digits = sanitizeContactNumberInput(value)
  if (!digits) return true
  return digits.length >= CONTACT_DIGITS_MIN && digits.length <= CONTACT_DIGITS_MAX
}

export function contactNumberValidationMessage(value: string): string | null {
  const digits = sanitizeContactNumberInput(value)
  if (!digits) return null
  if (digits.length < CONTACT_DIGITS_MIN) {
    return `Contact number must be at least ${CONTACT_DIGITS_MIN} digits.`
  }
  if (digits.length > CONTACT_DIGITS_MAX) {
    return `Contact number must be at most ${CONTACT_DIGITS_MAX} digits.`
  }
  if (/\D/.test(value.trim())) {
    return 'Contact number must contain numbers only — no letters or symbols.'
  }
  return null
}

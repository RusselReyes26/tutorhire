import type { EducationalAttainment } from '@/types/tutor'

/** Attainment levels that may list a college degree program (optional). */
export const DEGREE_ELIGIBLE_ATTAINMENTS: EducationalAttainment[] = [
  'college_undergraduate',
  'bachelors',
  'masters',
  'doctorate',
]

/** Certifications that require college-level attainment (hard block for high school). */
export const COLLEGE_REQUIRED_CERTIFICATIONS = [
  'Licensed Professional Teacher (LPT)',
  'Board Exam Passer',
] as const

/** Allowed on high school, but show a soft warning. */
export const HIGH_SCHOOL_SOFT_WARNING_CERTIFICATIONS = [
  'TESOL',
  'TEFL',
  'NC III',
  'IELTS',
] as const

const BLOCKED_OTHER_CERT_PATTERN =
  /\b(lpt|let|board\b|licensed\s+teacher|licensed\s+professional\s+teacher)\b/i

export function allowsDegreeProgram(attainment: EducationalAttainment | ''): boolean {
  return Boolean(attainment && DEGREE_ELIGIBLE_ATTAINMENTS.includes(attainment))
}

export function isCollegeRequiredCertification(tag: string): boolean {
  return (COLLEGE_REQUIRED_CERTIFICATIONS as readonly string[]).includes(tag)
}

export function isHighSchoolSoftWarningCertification(tag: string): boolean {
  return (HIGH_SCHOOL_SOFT_WARNING_CERTIFICATIONS as readonly string[]).includes(tag)
}

export function otherCertificationHasBlockedKeywords(text: string): boolean {
  return BLOCKED_OTHER_CERT_PATTERN.test(text.trim())
}

export interface TutorEducationValidationInput {
  educationalAttainment: EducationalAttainment | ''
  degreeProgram: string
  certificationTags: string[]
  otherCertification: string
}

export interface TutorEducationValidationResult {
  /** Hard errors — block save. */
  errors: string[]
  /** Soft warnings — allow save. */
  warnings: string[]
  /** Values safe to persist after force-fix. */
  normalized: {
    degreeProgram: string
    certificationTags: string[]
  }
}

export function validateTutorEducation(
  input: TutorEducationValidationInput,
): TutorEducationValidationResult {
  const attainment = input.educationalAttainment
  const degreeAllowed = allowsDegreeProgram(attainment)
  const errors: string[] = []
  const warnings: string[] = []

  const degreeProgramRaw = input.degreeProgram.trim()
  const otherCertification = input.otherCertification.trim()
  let certificationTags = [...input.certificationTags]

  if (!degreeAllowed) {
    const blockedSelected = certificationTags.filter(isCollegeRequiredCertification)
    if (blockedSelected.length > 0) {
      errors.push(
        `With High School Graduate selected, remove: ${blockedSelected.join(', ')}. Those certifications require college-level attainment.`,
      )
      certificationTags = certificationTags.filter((t) => !isCollegeRequiredCertification(t))
    }

    if (otherCertification && otherCertificationHasBlockedKeywords(otherCertification)) {
      errors.push(
        'Other certification cannot mention LPT, LET, board, or licensed teacher while Highest educational attainment is High School Graduate.',
      )
    }

    const softSelected = certificationTags.filter(isHighSchoolSoftWarningCertification)
    if (softSelected.length > 0) {
      warnings.push(
        `Note: ${softSelected.join(', ')} are unusual with High School Graduate. You can still save if this is accurate.`,
      )
    }
  }

  return {
    errors,
    warnings,
    normalized: {
      degreeProgram: degreeAllowed ? degreeProgramRaw : '',
      certificationTags,
    },
  }
}

/** Normalize + hard-validate before Firestore write (forces empty degree on high school). */
export function normalizeTutorEducationForSave(input: TutorEducationValidationInput): {
  degreeProgram: string
  certificationTags: string[]
} {
  const result = validateTutorEducation(input)
  if (result.errors.length > 0) {
    throw new Error(result.errors[0])
  }

  const tags = [...result.normalized.certificationTags]
  const custom = input.otherCertification.trim()
  if (custom) {
    if (
      !allowsDegreeProgram(input.educationalAttainment) &&
      otherCertificationHasBlockedKeywords(custom)
    ) {
      throw new Error(
        'Other certification cannot mention LPT, LET, board, or licensed teacher while Highest educational attainment is High School Graduate.',
      )
    }
    tags.push(custom)
  }

  return {
    degreeProgram: result.normalized.degreeProgram,
    certificationTags: tags,
  }
}

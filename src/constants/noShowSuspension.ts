/** Escalating no-show suspension lengths (days) per offense — tutors and students. */
export const NO_SHOW_SUSPENSION_DAYS = [3, 7, 14] as const

/** After this many no-show suspensions, tutors are also unverified. */
export const TUTOR_NO_SHOW_UNVERIFY_AFTER_OFFENSES = 3

export const MS_PER_DAY = 24 * 60 * 60 * 1000

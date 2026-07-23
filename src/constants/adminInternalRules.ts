/**
 * Internal admin business rules — not shown on public legal or help pages.
 */

import {
  SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS,
  SUSPENSION_BAN_REFUND_EFFECT_TITLE,
} from '@/constants/suspensionRefundObligations'

export { SUSPENSION_BAN_REFUND_EFFECT_PARAGRAPHS, SUSPENSION_BAN_REFUND_EFFECT_TITLE }

/** Resolved no-show reports against the same account before auto-suspension kicks in. */
export const NO_SHOW_AUTO_SUSPEND_AFTER_RESOLVED_REPORTS = 3

export const ADMIN_INTERNAL_RULES_INTRO =
  'Reference for moderation, reports, suspensions, and account enforcement.'

export const ADMIN_TEMPORARY_SUSPENSION_TRIGGERS = [
  'A report is resolved with Temporary Suspension, or',
  'Suspend is selected from All Users.',
] as const

export const ADMIN_SUSPENSION_ESCALATION_ROWS = [
  { offense: '1st', action: '3-day suspension' },
  { offense: '2nd', action: '7-day suspension' },
  { offense: '3rd and above', action: '14-day suspension + Tutor verification removed' },
] as const

export const ADMIN_NO_SHOW_AUTO_SUSPEND_NOTE = `A ${ordinal(NO_SHOW_AUTO_SUSPEND_AFTER_RESOLVED_REPORTS)} (or later) resolved no-show automatically applies a suspension, even if Warning or another non-suspension action is selected.`

export const ADMIN_NO_SHOW_DISMISSED_NOTE = 'Dismissed reports do not count toward offense history.'

export const ADMIN_PERMANENT_BAN_NOTES = [
  'Permanent bans are separate from temporary suspensions.',
  'A written reason is required before a permanent ban can be issued.',
] as const

export const ADMIN_OFFENSE_HISTORY_NOTES = [
  'Offense history is never reset when a suspension is lifted early.',
  'Previous offenses continue to count toward future suspension escalations.',
] as const

/** @deprecated Use structured sections in AdminSuspensionPolicyNote */
export const ADMIN_INTERNAL_NO_SHOW_AUTO_SUSPEND_NOTE = `When you resolve a no-show report and it is the ${NO_SHOW_AUTO_SUSPEND_AFTER_RESOLVED_REPORTS}rd (or later) resolved no-show against that account, suspension is applied automatically — even if you choose Warning or another non-suspension action. Dismissed reports do not count.`

function ordinal(n: number): string {
  const suffix =
    n % 10 === 1 && n % 100 !== 11
      ? 'st'
      : n % 10 === 2 && n % 100 !== 12
        ? 'nd'
        : n % 10 === 3 && n % 100 !== 13
          ? 'rd'
          : 'th'
  return `${n}${suffix}`
}

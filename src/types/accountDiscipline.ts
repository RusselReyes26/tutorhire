import type { SuspensionMeta } from '@/types/suspension'

export type SuspensionReason = 'no_show_report' | 'admin_manual' | 'report_policy'

export interface AccountBanMeta {
  permanentlyBanned?: boolean
  bannedAt?: string | null
  bannedBy?: string | null
  banReason?: string | null
}

export interface AccountDisciplineMeta extends SuspensionMeta, AccountBanMeta {
  noShowSuspensionCount?: number
  suspendedUntilMs?: number | null
}

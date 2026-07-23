export type SuspensionReason = 'no_show_report' | 'admin_manual' | 'report_policy' | string

export interface SuspensionMeta {
  lastSuspensionAt?: string | null
  lastSuspensionBy?: string | null
  lastSuspensionReason?: SuspensionReason | null
  lastSuspensionNote?: string | null
}

export interface AccountBanMeta {
  permanentlyBanned?: boolean
  bannedAt?: string | null
  bannedBy?: string | null
  banReason?: string | null
}

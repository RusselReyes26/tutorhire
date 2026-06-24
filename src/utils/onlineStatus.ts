export type OnlineStatus = 'online' | 'away' | 'offline'

/** @deprecated Use useUserPresence + Firebase presence instead. */
export function getDemoOnlineStatus(_userId: string): OnlineStatus {
  return 'offline'
}

export const ONLINE_STATUS_LABEL: Record<OnlineStatus, string> = {
  online: 'Online',
  away: 'Away',
  offline: 'Offline',
}

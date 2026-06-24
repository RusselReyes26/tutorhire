import type { UserRole } from '@/types'

const ROLE_STYLES: Record<UserRole, string> = {
  student: 'bg-sky-100 text-sky-800',
  parent: 'bg-violet-100 text-violet-800',
  tutor: 'bg-emerald-100 text-emerald-800',
  admin: 'bg-amber-100 text-amber-800',
}

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${ROLE_STYLES[role]}`}
    >
      {role}
    </span>
  )
}

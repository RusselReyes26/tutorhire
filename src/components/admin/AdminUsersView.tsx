import { Icon } from '@iconify/react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import { AdminApplySuspensionModal } from '@/components/admin/AdminApplySuspensionModal'
import { AdminUserSuspensionModal } from '@/components/admin/AdminUserSuspensionModal'
import { AdminPermanentBanModal } from '@/components/admin/AdminPermanentBanModal'
import { AdminSuspensionPolicyNote } from '@/components/admin/AdminSuspensionPolicyNote'
import { liftPermanentAccountBan } from '@/services/accountBan'
import { setTutorVerified } from '@/services/admin'
import { isAccountPermanentlyBanned } from '@/utils/accountDiscipline'
import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import {
  ADMIN_USER_ROLE_FILTERS,
  ADMIN_USER_SORT_OPTIONS,
  ADMIN_USER_STATUS_FILTERS,
  ADMIN_USER_TUTOR_VERIFIED_FILTERS,
  filterAdminUsers,
  parseAdminUserRoleFilter,
  parseAdminUserSort,
  parseAdminUserStatusFilter,
  parseAdminUserTutorVerifiedFilter,
  sortAdminUsers,
  type AdminUserRoleFilter,
  type AdminUserSort,
  type AdminUserStatusFilter,
  type AdminUserTutorVerifiedFilter,
} from '@/utils/adminUsersDisplay'
import {
  formatAdminUserAccountStatus,
  getAdminUserAccountStatus,
  isAdminUserSuspended,
} from '@/utils/adminUserAccountStatus'
import { adminAvatarStyle, formatAdminDate, roleIcon } from '@/utils/adminUi'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

interface AdminUsersViewProps {
  users: AppUser[]
  tutors: TutorProfile[]
  loading: boolean
  onRefresh: () => void
  showToast: (message: string, icon?: string) => void
}

export function AdminUsersView({ users, tutors, loading, onRefresh, showToast }: AdminUsersViewProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [suspensionUser, setSuspensionUser] = useState<AppUser | null>(null)
  const [suspendTarget, setSuspendTarget] = useState<AppUser | null>(null)
  const [banTarget, setBanTarget] = useState<AppUser | null>(null)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState('')

  const search = (searchParams.get('search') ?? '').trim()
  const roleFilter = parseAdminUserRoleFilter(searchParams.get('userRole'))
  const statusFilter = parseAdminUserStatusFilter(searchParams.get('userStatus'))
  const tutorVerifiedFilter = parseAdminUserTutorVerifiedFilter(searchParams.get('userTutorVerified'))
  const sort = parseAdminUserSort(searchParams.get('userSort'))
  const showTutorVerifiedFilter = roleFilter === 'all' || roleFilter === 'tutor'

  const tutorById = useMemo(() => new Map(tutors.map((tutor) => [tutor.uid, tutor])), [tutors])

  const displayedUsers = useMemo(() => {
    const filtered = filterAdminUsers(users, {
      search,
      role: roleFilter,
      status: statusFilter,
      tutorVerified: showTutorVerifiedFilter ? tutorVerifiedFilter : 'all',
      tutorById,
    })
    return sortAdminUsers(filtered, sort)
  }, [users, search, roleFilter, statusFilter, tutorVerifiedFilter, showTutorVerifiedFilter, sort, tutorById])

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams)
    if (value === 'all' || (key === 'userSort' && value === 'name_asc')) {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    if (!next.get('tab')) next.set('tab', 'users')
    setSearchParams(next, { replace: true })
  }

  function setRoleFilter(value: AdminUserRoleFilter) {
    const next = new URLSearchParams(searchParams)
    if (value === 'all') {
      next.delete('userRole')
    } else {
      next.set('userRole', value)
    }
    if (value !== 'all' && value !== 'tutor') {
      next.delete('userTutorVerified')
    }
    if (!next.get('tab')) next.set('tab', 'users')
    setSearchParams(next, { replace: true })
  }

  function setStatusFilter(value: AdminUserStatusFilter) {
    updateParam('userStatus', value)
  }

  function setTutorVerifiedFilter(value: AdminUserTutorVerifiedFilter) {
    const next = new URLSearchParams(searchParams)
    if (value === 'all') {
      next.delete('userTutorVerified')
    } else {
      next.set('userTutorVerified', value)
      if (parseAdminUserRoleFilter(next.get('userRole')) === 'all') {
        next.set('userRole', 'tutor')
      }
    }
    if (!next.get('tab')) next.set('tab', 'users')
    setSearchParams(next, { replace: true })
  }

  function setSort(value: AdminUserSort) {
    updateParam('userSort', value)
  }

  const hasActiveFilters =
    Boolean(search) ||
    roleFilter !== 'all' ||
    statusFilter !== 'all' ||
    tutorVerifiedFilter !== 'all' ||
    sort !== 'name_asc'

  function clearFilters() {
    const next = new URLSearchParams(searchParams)
    next.delete('search')
    next.delete('userRole')
    next.delete('userStatus')
    next.delete('userTutorVerified')
    next.delete('userSort')
    if (!next.get('tab')) next.set('tab', 'users')
    setSearchParams(next, { replace: true })
  }

  async function handleToggleVerified(tutor: TutorProfile) {
    setActing(true)
    setError('')
    try {
      await setTutorVerified(tutor.uid, !tutor.verified)
      showToast(
        tutor.verified
          ? `${tutor.displayName} is no longer verified.`
          : `${tutor.displayName} is now verified.`,
      )
      onRefresh()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  async function handleLiftBan(user: AppUser) {
    setActing(true)
    setError('')
    try {
      await liftPermanentAccountBan(user, tutorById.get(user.uid))
      showToast(`${user.displayName}'s ban has been lifted.`, 'ph:check-circle')
      onRefresh()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setActing(false)
    }
  }

  return (
    <section>
      <AdminPageHeader
        badge="Admin Control Panel"
        title="All Users"
        subtitle="Manage every account — verify tutors, suspend users, and filter by role or status."
      />

      {error && (
        <p style={{ fontSize: 13, color: 'var(--danger-text)', marginBottom: 12 }}>{error}</p>
      )}

      <AdminSuspensionPolicyNote />

      <div className="section-card admin-users-card">
        <div className="admin-users-bar">
          <div className="admin-users-bar-controls">
            <select
              className="admin-users-select"
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as AdminUserRoleFilter)}
            >
              {ADMIN_USER_ROLE_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              className="admin-users-select"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as AdminUserStatusFilter)}
            >
              {ADMIN_USER_STATUS_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {showTutorVerifiedFilter && (
              <select
                className="admin-users-select"
                aria-label="Filter tutors by verification"
                value={tutorVerifiedFilter}
                onChange={(event) =>
                  setTutorVerifiedFilter(event.target.value as AdminUserTutorVerifiedFilter)
                }
              >
                {ADMIN_USER_TUTOR_VERIFIED_FILTERS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
            <select
              className="admin-users-select"
              aria-label="Sort users"
              value={sort}
              onChange={(event) => setSort(event.target.value as AdminUserSort)}
            >
              {ADMIN_USER_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="admin-users-bar-meta">
            <span>{displayedUsers.length} users</span>
            {hasActiveFilters && (
              <button type="button" className="admin-users-reset" onClick={clearFilters}>
                Reset
              </button>
            )}
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayedUsers.map((user) => {
              const avatar = adminAvatarStyle(user)
              const tutor = tutorById.get(user.uid)
              const accountStatus = formatAdminUserAccountStatus(getAdminUserAccountStatus(user, tutor))
              const banned = isAccountPermanentlyBanned(user, tutor)
              const canSuspend =
                (user.role === 'student' || user.role === 'tutor' || user.role === 'parent') &&
                !banned &&
                !isAdminUserSuspended(user, tutor?.suspendedUntilMs)
              const canBan = user.role !== 'admin' && !banned
              return (
                <tr key={user.uid}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="admin-data-avatar" style={avatar.style}>
                        {avatar.initials}
                      </div>
                      <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                        {user.displayName}
                      </span>
                    </div>
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`admin-role-tag ${user.role}`}>
                      <Icon icon={roleIcon(user.role)} style={{ fontSize: 10 }} />
                      {user.role}
                    </span>
                  </td>
                  <td>
                    {accountStatus.tone === 'suspended' ? (
                      <button
                        type="button"
                        className={`admin-account-status-tag ${accountStatus.tone} admin-account-status-btn`}
                        onClick={() => setSuspensionUser(user)}
                        title="View suspension details"
                      >
                        <span className={`admin-status-dot ${accountStatus.tone}`} aria-hidden />
                        {accountStatus.label}
                      </button>
                    ) : (
                      <span className={`admin-account-status-tag ${accountStatus.tone}`}>
                        <span className={`admin-status-dot ${accountStatus.tone}`} aria-hidden />
                        {accountStatus.label}
                      </span>
                    )}
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>{formatAdminDate(user.createdAt)}</td>
                  <td>
                    <div className="admin-tutors-actions">
                      {user.role === 'tutor' && tutor ? (
                        <button
                          type="button"
                          disabled={acting}
                          onClick={() => void handleToggleVerified(tutor)}
                          className={
                            tutor.verified
                              ? 'admin-users-action-btn admin-users-action-unverify'
                              : 'admin-users-action-btn admin-users-action-verify'
                          }
                        >
                          {tutor.verified ? 'Unverify' : 'Verify'}
                        </button>
                      ) : null}
                      {canSuspend ? (
                        <button
                          type="button"
                          className="admin-users-action-btn admin-users-action-suspend"
                          disabled={acting}
                          onClick={() => setSuspendTarget(user)}
                        >
                          Suspend
                        </button>
                      ) : accountStatus.tone === 'suspended' ? (
                        <button
                          type="button"
                          className="admin-users-action-btn"
                          disabled={acting}
                          onClick={() => setSuspensionUser(user)}
                        >
                          Manage
                        </button>
                      ) : null}
                      {canBan ? (
                        <button
                          type="button"
                          className="admin-users-action-btn admin-users-action-ban"
                          disabled={acting}
                          onClick={() => setBanTarget(user)}
                        >
                          Ban
                        </button>
                      ) : banned ? (
                        <button
                          type="button"
                          className="admin-users-action-btn"
                          disabled={acting}
                          onClick={() => void handleLiftBan(user)}
                        >
                          Lift ban
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {!loading && displayedUsers.length === 0 && (
          <p className="admin-users-empty">
            {hasActiveFilters ? 'No users match the current filters.' : 'No users found.'}
          </p>
        )}
        </div>
      </div>

      {banTarget && (
        <AdminPermanentBanModal
          user={banTarget}
          tutor={tutorById.get(banTarget.uid)}
          onClose={() => setBanTarget(null)}
          onApplied={onRefresh}
          showToast={showToast}
        />
      )}

      {suspendTarget && (
        <AdminApplySuspensionModal
          user={suspendTarget}
          tutor={tutorById.get(suspendTarget.uid)}
          onClose={() => setSuspendTarget(null)}
          onApplied={onRefresh}
          showToast={showToast}
        />
      )}

      {suspensionUser && (
        <AdminUserSuspensionModal
          user={suspensionUser}
          tutor={tutorById.get(suspensionUser.uid)}
          onClose={() => setSuspensionUser(null)}
          onLifted={onRefresh}
          showToast={showToast}
        />
      )}
    </section>
  )
}

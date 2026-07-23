import { Icon } from '@iconify/react'
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AdminInfoPopoverButton } from '@/components/admin/AdminInfoPopoverButton'
import { AdminPageHeader } from '@/components/admin/AdminPageHeader'
import {
  PLATFORM_LOCATION,
  PLATFORM_VERIFICATION_FEE,
  PLATFORM_VERSION,
} from '@/constants/platform'
import { useAdminShell } from '@/context/AdminShellContext'
import type { AdminStats } from '@/services/admin'
import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import {
  adminAvatarStyle,
  formatAdminDate,
  formatAdminTimeAgo,
  roleIcon,
  tutorAvatarStyle,
  userStatusLabel,
  usersJoinedThisWeek,
} from '@/utils/adminUi'
import {
  ADMIN_USER_ROLE_FILTERS,
  excludeAdminAccounts,
  filterAdminUsers,
  type AdminUserRoleFilter,
} from '@/utils/adminUsersDisplay'

interface AdminOverviewViewProps {
  stats: AdminStats
  users: AppUser[]
  tutors: TutorProfile[]
  onRefresh: () => void
  loading: boolean
}

function StarRow({ rating }: { rating: number }) {
  const full = Math.floor(rating)
  const half = rating - full >= 0.5
  return (
    <div style={{ marginTop: 10, display: 'flex', gap: 2, alignItems: 'center' }}>
      {Array.from({ length: 5 }).map((_, index) => {
        const filled = index < full
        const isHalf = !filled && half && index === full
        return (
          <Icon
            key={index}
            icon={filled ? 'ph:star-fill' : isHalf ? 'ph:star-half-fill' : 'ph:star'}
            style={{ color: '#f59e0b', fontSize: 14 }}
          />
        )
      })}
      <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 6, fontWeight: 600 }}>
        {rating.toFixed(1)}
      </span>
    </div>
  )
}

function buildActivityItems(users: AppUser[], tutors: TutorProfile[]) {
  const items: Array<{
    id: string
    initials: string
    avatarStyle: CSSProperties
    html: ReactNode
    time: string
    sortAt: number
  }> = []

  for (const user of users) {
    if (!user.createdAt) continue
    const avatar = adminAvatarStyle(user)
    items.push({
      id: `reg-${user.uid}`,
      initials: avatar.initials,
      avatarStyle: avatar.style,
      html: (
        <>
          <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{user.displayName}</strong>{' '}
          registered as a{' '}
          <span style={{ color: user.role === 'parent' ? '#d97706' : '#8b5cf6', fontWeight: 600 }}>
            {user.role}
          </span>
        </>
      ),
      time: formatAdminTimeAgo(user.createdAt),
      sortAt: new Date(user.createdAt).getTime(),
    })
  }

  for (const tutor of tutors.filter((t) => t.verified)) {
    const sortAt = new Date(tutor.updatedAt || tutor.createdAt).getTime()
    const avatar = tutorAvatarStyle(tutor)
    items.push({
      id: `verified-${tutor.uid}`,
      initials: avatar.initials,
      avatarStyle: avatar.style,
      html: (
        <>
          <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{tutor.displayName}</strong>{' '}
          was <span style={{ color: 'var(--verified-text)', fontWeight: 600 }}>verified</span> as a tutor
        </>
      ),
      time: formatAdminTimeAgo(tutor.updatedAt || tutor.createdAt),
      sortAt,
    })
  }

  return items.sort((a, b) => b.sortAt - a.sortAt).slice(0, 8)
}

type OverviewUserStatusFilter = 'all' | 'active' | 'verified' | 'unverified'

const OVERVIEW_STATUS_FILTERS: { value: OverviewUserStatusFilter; label: string }[] = [
  { value: 'all', label: 'All status' },
  { value: 'active', label: 'Active' },
  { value: 'verified', label: 'Verified' },
  { value: 'unverified', label: 'Unverified' },
]

function matchesOverviewStatusFilter(
  user: AppUser,
  tutor: TutorProfile | undefined,
  filter: OverviewUserStatusFilter,
): boolean {
  if (filter === 'all') return true
  const status = userStatusLabel(user, tutor)
  if (filter === 'active') return status.tone === 'active'
  if (filter === 'verified') return status.tone === 'verified'
  return status.tone === 'pending'
}

export function AdminOverviewView({ stats, users, tutors, onRefresh, loading }: AdminOverviewViewProps) {
  const { showToast } = useAdminShell()
  const [userFiltersOpen, setUserFiltersOpen] = useState(false)
  const [roleFilter, setRoleFilter] = useState<AdminUserRoleFilter>('all')
  const [statusFilter, setStatusFilter] = useState<OverviewUserStatusFilter>('all')
  const weekUsers = usersJoinedThisWeek(users)
  const verifiedTutors = tutors.filter((t) => t.verified)
  const unverifiedTutors = tutors.length - verifiedTutors.length
  const verifyPercent = tutors.length > 0 ? Math.round((verifiedTutors.length / tutors.length) * 100) : 0
  const satisfaction = stats.totalRatings > 0 ? Math.round((stats.averagePlatformRating / 5) * 100) : 0
  const platformUserCount = stats.students + stats.parents + stats.tutors
  const tutorById = useMemo(() => new Map(tutors.map((t) => [t.uid, t])), [tutors])

  const filteredPlatformUsers = useMemo(() => {
    const filtered = filterAdminUsers(excludeAdminAccounts(users), {
      role: roleFilter,
      tutorById,
    })
    return filtered.filter((user) =>
      matchesOverviewStatusFilter(user, tutorById.get(user.uid), statusFilter),
    )
  }, [users, roleFilter, statusFilter, tutorById])

  const previewUsers = useMemo(
    () =>
      [...filteredPlatformUsers]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 6),
    [filteredPlatformUsers],
  )

  const hasUserFilters = roleFilter !== 'all' || statusFilter !== 'all'

  const activity = buildActivityItems(users, tutors)
  const paidVerificationLabel =
    stats.approvedVerificationCount === 0
      ? 'no paid verifications yet'
      : stats.approvedVerificationCount === 1
        ? '1 paid verification'
        : `${stats.approvedVerificationCount} paid verifications`

  return (
    <>
      <AdminPageHeader
        badge="Admin Control Panel"
        title="Dashboard Overview"
        subtitle={`Platform operations snapshot — ${PLATFORM_LOCATION}`}
        actions={
          <button
            type="button"
            className="btn-ghost"
            disabled={loading}
            onClick={() => {
              onRefresh()
              showToast('Refreshing data...', 'ph:arrows-clockwise')
            }}
          >
            <Icon icon="ph:arrows-clockwise" style={{ fontSize: 14 }} />
            Refresh
          </button>
        }
      />

      <div className="admin-stats-grid-4 admin-fade-in admin-fd2" style={{ marginBottom: 24 }}>
        <MetricCard
          glow="#06b6d4"
          icon="ph:users-fill"
          iconColor="#06b6d4"
          iconBg="rgba(6,182,212,.1)"
          change={weekUsers > 0 ? `+${weekUsers} this week` : 'No change'}
          changeTone={weekUsers > 0 ? 'up' : 'neutral'}
          value={stats.totalUsers}
          label="Total Users"
          footer={
            <div style={{ marginTop: 10, fontSize: 10, color: 'var(--text-ghost)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <span>{stats.students} students</span>
              <span>·</span>
              <span>{stats.parents} parents</span>
              <span>·</span>
              <span>{stats.tutors} tutors</span>
              <span>·</span>
              <span>{Math.max(0, stats.totalUsers - stats.students - stats.parents - stats.tutors)} admin</span>
            </div>
          }
        />
        <MetricCard
          glow="#10b981"
          icon="ph:seal-check-fill"
          iconColor="#10b981"
          iconBg="rgba(16,185,129,.1)"
          change={verifiedTutors.length > 0 ? `+${verifiedTutors.length} verified` : 'No change'}
          changeTone={verifiedTutors.length > 0 ? 'up' : 'neutral'}
          value={stats.verifiedTutors}
          label="Verified Tutors"
          footer={
            <>
              <div style={{ marginTop: 10, height: 4, borderRadius: 2, background: 'var(--bg-inset)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${verifyPercent}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg,#10b981,#06b6d4)',
                    borderRadius: 2,
                  }}
                />
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 4 }}>
                {verifyPercent}% of {tutors.length} tutor profiles
              </div>
            </>
          }
        />
        <MetricCard
          glow="#f59e0b"
          icon="ph:clock-fill"
          iconColor="#f59e0b"
          iconBg="rgba(245,158,11,.1)"
          change="No change"
          changeTone="neutral"
          value={stats.pendingVerifications}
          label="Pending Verifications"
          footer={
            stats.pendingVerifications === 0 ? (
              <div
                style={{
                  marginTop: 10,
                  padding: '8px 12px',
                  background: 'var(--success-bg)',
                  border: '1px solid rgba(16,185,129,.1)',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Icon icon="ph:check-circle-fill" style={{ color: 'var(--success-text)', fontSize: 13 }} />
                <span style={{ fontSize: 10, color: 'var(--success-text)', fontWeight: 500 }}>
                  All caught up — no pending reviews
                </span>
              </div>
            ) : (
              <Link to="/admin?tab=verification" className="btn-ghost" style={{ marginTop: 10, fontSize: 11 }}>
                Review queue
              </Link>
            )
          }
        />
        <MetricCard
          glow="#8b5cf6"
          icon="ph:wallet-fill"
          iconColor="#8b5cf6"
          iconBg="rgba(139,92,246,.1)"
          change={stats.totalVerificationRevenue > 0 ? `+₱${stats.totalVerificationRevenue}` : 'No revenue yet'}
          changeTone={stats.totalVerificationRevenue > 0 ? 'up' : 'neutral'}
          value={`₱${stats.totalVerificationRevenue.toLocaleString('en-PH')}`}
          label="Verification Revenue"
          info={{
            title: 'Verification Revenue',
            description:
              'Total verification fees collected from tutors who passed review. Each approved payment is added to this sum.',
          }}
          footer={
            <div style={{ marginTop: 10, fontSize: 10, color: 'var(--text-ghost)' }}>
              ₱{PLATFORM_VERIFICATION_FEE.toLocaleString('en-PH')}/tutor official fee ·{' '}
              {stats.totalVerificationRevenue > 0
                ? `₱${stats.totalVerificationRevenue.toLocaleString('en-PH')} from ${paidVerificationLabel}`
                : paidVerificationLabel}
            </div>
          }
        />
      </div>

      <div className="admin-stats-grid-3 admin-fade-in admin-fd3" style={{ marginBottom: 24 }}>
        <MetricCard
          glow="#f59e0b"
          icon="ph:star-fill"
          iconColor="#f59e0b"
          iconBg="rgba(245,158,11,.1)"
          value={stats.totalRatings}
          label="Total Session Ratings"
          info={{
            title: 'Total Session Ratings',
            description:
              'How many star ratings students and parents have submitted after completed tutoring sessions across all tutors.',
          }}
          footer={stats.totalRatings > 0 ? <StarRow rating={stats.averagePlatformRating} /> : null}
        />
        <MetricCard
          glow="#06b6d4"
          icon="ph:chart-bar-fill"
          iconColor="#06b6d4"
          iconBg="rgba(6,182,212,.1)"
          value={
            stats.totalRatings > 0 ? (
              <>
                {stats.averagePlatformRating}
                <span className="unit">/5</span>
              </>
            ) : (
              '—'
            )
          }
          label="Average Tutor Rating"
          info={{
            title: 'Average Tutor Rating',
            description:
              'The mean star score from all session ratings, out of 5. The satisfaction bar shows that average as a percentage.',
          }}
          footer={
            stats.totalRatings > 0 ? (
              <>
                <div style={{ marginTop: 10, height: 4, borderRadius: 2, background: 'var(--bg-inset)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${satisfaction}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg,#f59e0b,#f43f5e)',
                      borderRadius: 2,
                    }}
                  />
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 4 }}>
                  {satisfaction}% satisfaction score
                </div>
              </>
            ) : null
          }
        />
        <MetricCard
          glow="#f43f5e"
          icon="ph:user-circle-fill"
          iconColor="#f43f5e"
          iconBg="rgba(244,63,94,.1)"
          change={weekUsers > 0 ? `+${weekUsers} this week` : 'No change'}
          changeTone={weekUsers > 0 ? 'up' : 'neutral'}
          value={tutors.length}
          label="Tutor Profiles"
          footer={
            <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: 10,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: 'rgba(16,185,129,.08)',
                  color: 'var(--success-text)',
                  fontWeight: 600,
                }}
              >
                {verifiedTutors.length} verified
              </span>
              <span
                style={{
                  fontSize: 10,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: 'var(--bg-hover)',
                  color: 'var(--text-faint)',
                  fontWeight: 500,
                }}
              >
                {unverifiedTutors} unverified
              </span>
            </div>
          }
        />
      </div>

      <div className="admin-main-grid admin-fade-in admin-fd4" style={{ marginBottom: 18 }}>
        <div className="section-card">
          <div className="section-header">
            <span className="section-title">
              <Icon icon="ph:users-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
              All Users
              <span style={{ fontSize: 11, color: 'var(--text-faint)', fontWeight: 400, marginLeft: 4 }}>
                ({platformUserCount})
              </span>
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`btn-ghost${userFiltersOpen || hasUserFilters ? ' admin-overview-filter-active' : ''}`}
                style={{ fontSize: 11, padding: '5px 10px' }}
                onClick={() => setUserFiltersOpen((open) => !open)}
                aria-expanded={userFiltersOpen}
              >
                <Icon icon="ph:funnel" style={{ fontSize: 12 }} />
                Filter
              </button>
            </div>
          </div>
          {userFiltersOpen && (
            <div className="admin-overview-user-filters">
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
                onChange={(event) =>
                  setStatusFilter(event.target.value as OverviewUserStatusFilter)
                }
              >
                {OVERVIEW_STATUS_FILTERS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {hasUserFilters && (
                <button
                  type="button"
                  className="admin-users-reset"
                  onClick={() => {
                    setRoleFilter('all')
                    setStatusFilter('all')
                  }}
                >
                  Reset
                </button>
              )}
            </div>
          )}
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="admin-hide-mobile">Joined</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {previewUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                      No users match the current filters.
                    </td>
                  </tr>
                ) : (
                previewUsers.map((user) => {
                  const avatar = adminAvatarStyle(user)
                  const status = userStatusLabel(user, tutorById.get(user.uid))
                  return (
                    <tr key={user.uid}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="admin-data-avatar" style={avatar.style}>
                            {avatar.initials}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>
                              {user.displayName}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`admin-role-tag ${user.role}`}>
                          <Icon icon={roleIcon(user.role)} style={{ fontSize: 10 }} />
                          {user.role}
                        </span>
                      </td>
                      <td>
                        <span className={`admin-status-dot ${status.tone}`} />
                        <span
                          style={{
                            fontSize: 12,
                            color:
                              status.tone === 'verified'
                                ? 'var(--verified-text)'
                                : status.tone === 'pending'
                                  ? 'var(--pending-text)'
                                  : 'var(--online-color)',
                            fontWeight: 500,
                          }}
                        >
                          {status.label}
                        </span>
                      </td>
                      <td className="admin-hide-mobile" style={{ fontSize: 12, color: 'var(--text-faint)' }}>
                        {formatAdminDate(user.createdAt)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ fontSize: 10, padding: '4px 10px' }}
                          onClick={() =>
                            showToast(`Opening ${user.displayName} profile...`, 'ph:eye')
                          }
                        >
                          <Icon icon="ph:eye" style={{ fontSize: 12 }} />
                          View
                        </button>
                      </td>
                    </tr>
                  )
                })
                )}
              </tbody>
            </table>
          </div>
          <div
            style={{
              padding: '14px 18px',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
              Showing {previewUsers.length} of {filteredPlatformUsers.length} users
              {hasUserFilters ? ` (${platformUserCount} total)` : ''}
            </span>
            <Link
              to={roleFilter !== 'all' ? `/admin?tab=users&userRole=${roleFilter}` : '/admin?tab=users'}
              className="btn-ghost"
              style={{ fontSize: 11, padding: '5px 12px' }}
            >
              View All <Icon icon="ph:arrow-right" style={{ fontSize: 12 }} />
            </Link>
          </div>
        </div>

        <div className="section-card">
          <div className="section-header">
            <span className="section-title">
              <Icon icon="ph:clock-clockwise" style={{ color: '#06b6d4', fontSize: 16 }} />
              Recent Activity
            </span>
          </div>
          <div style={{ maxHeight: 520, overflowY: 'auto' }}>
            {activity.length === 0 ? (
              <p style={{ padding: 24, textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
                No recent platform activity yet.
              </p>
            ) : (
              activity.map((item) => (
                <div key={item.id} className="admin-activity-item">
                  <div className="admin-activity-avatar" style={item.avatarStyle}>
                    {item.initials}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {item.html}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-ghost)', marginTop: 3 }}>
                      {item.time}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="admin-bottom-grid admin-fade-in admin-fd5" style={{ marginBottom: 18 }}>
        <div className="section-card">
          <div className="section-header">
            <span className="section-title">
              <Icon icon="ph:seal-check-fill" style={{ color: '#10b981', fontSize: 16 }} />
              Verification Status
            </span>
            <Link to="/admin?tab=verification" className="btn-ghost" style={{ fontSize: 11, padding: '5px 10px' }}>
              Manage <Icon icon="ph:arrow-right" style={{ fontSize: 12 }} />
            </Link>
          </div>
          <div style={{ padding: 22 }}>
            <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
              <SummaryTile label="Verified" value={verifiedTutors.length} tone="verified" />
              <SummaryTile label="Pending" value={stats.pendingVerifications} tone="pending" />
              <SummaryTile label="Rejected" value={0} tone="muted" />
            </div>
            <div
              style={{
                fontSize: 10,
                color: 'var(--text-faint)',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: 10,
              }}
            >
              Recently Verified
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {verifiedTutors.slice(0, 3).map((tutor) => {
                const avatar = tutorAvatarStyle(tutor)
                return (
                  <div
                    key={tutor.uid}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="admin-data-avatar" style={{ ...avatar.style, width: 32, height: 32, fontSize: 11, borderRadius: 8 }}>
                      {avatar.initials}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>
                        {tutor.displayName}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>
                        {tutor.degreeProgram || tutor.professionalTitle || tutor.school || 'Tutor profile'}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 10,
                        color: 'var(--verified-text)',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      <Icon icon="ph:seal-check-fill" style={{ fontSize: 11 }} />
                      Verified
                    </span>
                  </div>
                )
              })}
              {verifiedTutors.length === 0 && (
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>No verified tutors yet.</p>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="glass-card" style={{ padding: 22 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-primary)',
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Icon icon="ph:lightning-fill" style={{ color: '#f59e0b', fontSize: 16 }} />
              Quick Actions
            </div>
            <div className="admin-quick-grid">
              <QuickAction
                icon="ph:seal-check"
                color="#10b981"
                label="Review Docs"
                to="/admin?tab=credentials"
              />
              <QuickAction
                icon="ph:megaphone-simple"
                color="#8b5cf6"
                label="Announce"
                to="/admin?tab=announcements"
              />
              <QuickAction
                icon="ph:flag"
                color="#f43f5e"
                label="Reports"
                to="/admin?tab=reports"
              />
            </div>
          </div>

          <div className="glass-card" style={{ padding: 22, flex: 1 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-primary)',
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Icon icon="ph:info-fill" style={{ color: '#06b6d4', fontSize: 16 }} />
              Platform Info
            </div>
            <PlatformInfoRow label="Platform Version" value={PLATFORM_VERSION} mono />
            <PlatformInfoRow label="Location" value={PLATFORM_LOCATION} />
            <PlatformInfoRow
              label="Verification Fee"
              value={`₱${PLATFORM_VERIFICATION_FEE.toLocaleString('en-PH')}/tutor`}
              mono
              last
            />
          </div>
        </div>
      </div>
    </>
  )
}

function MetricCard({
  glow,
  icon,
  iconColor,
  iconBg,
  change,
  changeTone,
  value,
  label,
  footer,
  info,
}: {
  glow: string
  icon: string
  iconColor: string
  iconBg: string
  change?: string
  changeTone?: 'up' | 'down' | 'neutral'
  value: ReactNode
  label: string
  footer?: ReactNode
  info?: { title: string; description: string }
}) {
  return (
    <div className="admin-metric-card">
      <div className="admin-metric-glow" style={{ background: glow }} />
      {(info || change) && (
        <div className="admin-metric-card-actions">
          {change && (
            <span className={`admin-stat-change ${changeTone ?? 'neutral'}`} style={{ marginTop: 0 }}>
              {changeTone === 'up' && <Icon icon="ph:arrow-up-right" style={{ fontSize: 10 }} />}
              {changeTone === 'neutral' && <Icon icon="ph:minus" style={{ fontSize: 10 }} />}
              {change}
            </span>
          )}
          {info && (
            <AdminInfoPopoverButton title={info.title} description={info.description} align="right" />
          )}
        </div>
      )}
      {icon && (
        <div style={{ marginBottom: 16 }}>
          <div className="admin-metric-icon" style={{ background: iconBg }}>
            <Icon icon={icon} style={{ color: iconColor, fontSize: 20 }} />
          </div>
        </div>
      )}
      <div className="admin-metric-value">{value}</div>
      <div className="admin-metric-label">{label}</div>
      {footer}
    </div>
  )
}

function SummaryTile({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: 'verified' | 'pending' | 'muted'
}) {
  const styles =
    tone === 'verified'
      ? { border: 'var(--verified-border)', background: 'var(--verified-bg)', color: 'var(--verified-text)' }
      : tone === 'pending'
        ? { border: 'var(--pending-border)', background: 'var(--pending-bg)', color: 'var(--pending-text)' }
        : { border: 'var(--border-subtle)', background: 'var(--bg-hover)', color: 'var(--text-muted)' }

  return (
    <div
      style={{
        flex: '1 1 100px',
        padding: '14px 16px',
        borderRadius: 12,
        border: `1px solid ${styles.border}`,
        background: styles.background,
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 24, fontWeight: 700, color: styles.color, lineHeight: 1 }}>{value}</div>
      <div
        style={{
          fontSize: 10,
          color: styles.color,
          fontWeight: 500,
          marginTop: 4,
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        }}
      >
        {label}
      </div>
    </div>
  )
}

function QuickAction({
  icon,
  color,
  label,
  onClick,
  to,
}: {
  icon: string
  color: string
  label: string
  onClick?: () => void
  to?: string
}) {
  const content = (
    <>
      <Icon icon={icon} style={{ fontSize: 20, color }} />
      <span style={{ fontSize: 11 }}>{label}</span>
    </>
  )

  if (to) {
    return (
      <Link to={to} className="btn-ghost" style={{ justifyContent: 'center', padding: '14px 12px', flexDirection: 'column', gap: 6 }}>
        {content}
      </Link>
    )
  }

  return (
    <button
      type="button"
      className="btn-ghost"
      style={{ justifyContent: 'center', padding: '14px 12px', flexDirection: 'column', gap: 6 }}
      onClick={onClick}
    >
      {content}
    </button>
  )
}

function PlatformInfoRow({
  label,
  value,
  mono,
  last,
}: {
  label: string
  value: ReactNode
  mono?: boolean
  last?: boolean
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 0',
        borderBottom: last ? 'none' : '1px solid var(--border-subtle)',
        gap: 12,
      }}
    >
      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</span>
      <span
        className={mono ? 'font-mono' : undefined}
        style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 500, textAlign: 'right' }}
      >
        {value}
      </span>
    </div>
  )
}

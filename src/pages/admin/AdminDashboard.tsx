import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AdminAssignmentsView } from '@/components/admin/AdminAssignmentsView'
import { AdminAuditView } from '@/components/admin/AdminAuditView'
import { AdminAnalyticsView } from '@/components/admin/AdminAnalyticsView'
import { AdminRevenueView } from '@/components/admin/AdminRevenueView'
import { AdminAnnouncementsView } from '@/components/admin/AdminAnnouncementsView'
import { AdminOverviewView } from '@/components/admin/AdminOverviewView'
import { AdminCredentialsView } from '@/components/admin/AdminCredentialsView'
import { AdminVerificationView } from '@/components/admin/AdminVerificationView'
import { AdminSettingsView } from '@/components/admin/AdminSettingsView'
import { AdminReportsTab } from '@/components/admin/AdminReportsTab'
import { AdminUsersView } from '@/components/admin/AdminUsersView'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAdminShell } from '@/context/AdminShellContext'
import { shellClasses } from '@/types/ui'
import {
  getAdminStats,
  listAllTutorsForAdmin,
  listAllUsers,
  type AdminStats,
} from '@/services/admin'
import type { AppUser } from '@/types'
import type { TutorProfile } from '@/types/tutor'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

type AdminTab =
  | 'overview'
  | 'analytics'
  | 'revenue'
  | 'users'
  | 'verification'
  | 'credentials'
  | 'reports'
  | 'announcements'
  | 'settings'
  | 'audit'
  | 'assignments'

export function AdminDashboard() {
  const { refresh: refreshAdminStats, showToast } = useAdminShell()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as AdminTab) || 'overview'
  const shell = shellClasses('admin')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [users, setUsers] = useState<AppUser[]>([])
  const [tutors, setTutors] = useState<TutorProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [statsData, usersData, tutorsData] = await Promise.all([
        getAdminStats(),
        listAllUsers(),
        listAllTutorsForAdmin(),
      ])
      setStats(statsData)
      setUsers(usersData)
      setTutors(tutorsData)
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    if (searchParams.get('tab') === 'tutors') {
      navigate('/admin?tab=users&userRole=tutor', { replace: true })
    }
  }, [navigate, searchParams])

  return (
    <>
      {loading &&
        tab !== 'overview' &&
        tab !== 'analytics' &&
        tab !== 'revenue' &&
        tab !== 'audit' &&
        tab !== 'verification' &&
        tab !== 'credentials' &&
        tab !== 'announcements' &&
        tab !== 'assignments' && (
        <LoadingSpinner label="Loading admin data..." size="sm" />
      )}
      {error && <p className={`mt-4 ${shell.alertError}`}>{error}</p>}

      {tab === 'overview' && stats && (
        <AdminOverviewView
          stats={stats}
          users={users}
          tutors={tutors}
          onRefresh={() => void load()}
          loading={loading}
        />
      )}

      {tab === 'analytics' && (
        <AdminAnalyticsView
          users={users}
          usersLoading={loading}
          onRefreshUsers={() => void load()}
        />
      )}

      {tab === 'revenue' && <AdminRevenueView />}

      {tab === 'reports' && <AdminReportsTab onQueueChanged={refreshAdminStats} />}

      {tab === 'settings' && <AdminSettingsView />}

      {tab === 'audit' && <AdminAuditView />}

      {tab === 'verification' && <AdminVerificationView />}

      {tab === 'credentials' && <AdminCredentialsView />}

      {tab === 'users' && (
        <AdminUsersView
          users={users}
          tutors={tutors}
          loading={loading}
          onRefresh={() => void load()}
          showToast={showToast}
        />
      )}

      {tab === 'announcements' && <AdminAnnouncementsView />}

      {tab === 'assignments' && <AdminAssignmentsView />}
    </>
  )
}

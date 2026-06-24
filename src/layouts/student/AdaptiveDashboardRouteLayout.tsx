import { Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { AdminDashboardLayout } from '@/layouts/admin/AdminDashboardLayout'
import { ParentDashboardLayout } from '@/layouts/parent/ParentDashboardLayout'
import { StudentDashboardLayout } from '@/layouts/student/StudentDashboardLayout'
import { TutorDashboardLayout } from '@/layouts/tutor/TutorDashboardLayout'

/** Picks elevated shell by role for shared routes (tutors, messages). */
export function AdaptiveDashboardRouteLayout() {
  const { profile } = useAuth()

  if (profile?.role === 'student') {
    return <StudentDashboardLayout />
  }

  if (profile?.role === 'tutor') {
    return <TutorDashboardLayout />
  }

  if (profile?.role === 'parent') {
    return <ParentDashboardLayout />
  }

  if (profile?.role === 'admin') {
    return <AdminDashboardLayout />
  }

  return <Outlet />
}

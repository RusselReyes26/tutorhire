import { Outlet, useLocation } from 'react-router-dom'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { getPageTitle } from '@/layouts/pageTitles'

/** Wraps all authenticated app pages with the collapsible sidebar shell. */
export function DashboardRouteLayout() {
  const { pathname } = useLocation()
  const title = getPageTitle(pathname)

  return (
    <DashboardLayout title={title}>
      <Outlet />
    </DashboardLayout>
  )
}

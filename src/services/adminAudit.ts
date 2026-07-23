import { getAllParentVerificationApplications } from '@/services/parentVerification'
import {
  getAllApplications,
  listAllAppointmentsForAdmin,
  listAllTutorsForAdmin,
  listAllUsers,
} from '@/services/admin'
import { listAdminAuditEvents } from '@/services/adminAuditEvents'
import { listAllAnnouncements } from '@/services/platformAnnouncements'
import { listAllReportsForAdmin } from '@/services/userReports'

export async function fetchAdminAuditSources() {
  const [
    applications,
    parentApplications,
    tutors,
    reports,
    appointments,
    announcements,
    users,
    auditEvents,
  ] = await Promise.all([
    getAllApplications(),
    getAllParentVerificationApplications(),
    listAllTutorsForAdmin(),
    listAllReportsForAdmin(),
    listAllAppointmentsForAdmin(),
    listAllAnnouncements(100),
    listAllUsers(),
    listAdminAuditEvents(),
  ])

  return {
    applications,
    parentApplications,
    tutors,
    reports,
    appointments,
    announcements,
    users,
    auditEvents,
  }
}

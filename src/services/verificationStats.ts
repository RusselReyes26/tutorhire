import { getTutorAppointments } from './appointments'

export interface TutorVerificationStats {
  studentsConnected: number
  sessionsCompleted: number
  averageRating: number
  profileViews: number
}

export async function getTutorVerificationStats(
  tutorId: string,
  verifiedSince: string | null,
  profileViewCount: number,
  averageRating: number,
): Promise<TutorVerificationStats> {
  const appointments = await getTutorAppointments(tutorId)
  const sinceMs = verifiedSince ? new Date(verifiedSince).getTime() : 0

  const completed = appointments.filter((appointment) => {
    if (appointment.status !== 'completed') return false
    if (!sinceMs) return true
    return new Date(appointment.scheduledAt).getTime() >= sinceMs
  })

  const students = new Set(completed.map((appointment) => appointment.studentId))

  return {
    studentsConnected: students.size,
    sessionsCompleted: completed.length,
    averageRating,
    profileViews: profileViewCount,
  }
}

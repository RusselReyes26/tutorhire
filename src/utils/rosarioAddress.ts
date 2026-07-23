import {
  MEETING_PLACE_OPTIONS,
  ROSARIO_MUNICIPALITY,
  type MeetingPlace,
  type RosarioBarangay,
  isRosarioBarangay,
} from '@/constants/rosarioLocation'
import type { Appointment } from '@/types/appointment'
import type { TutorProfile } from '@/types/tutor'

export interface RosarioAddressParts {
  barangay: string
  addressLine: string
}

export function formatRosarioAddress(barangay: string, addressLine: string): string {
  const brgy = barangay.trim()
  const line = addressLine.trim()
  if (!brgy && !line) return ''
  if (!brgy) return `${line}, ${ROSARIO_MUNICIPALITY}`
  if (!line) return `${brgy}, ${ROSARIO_MUNICIPALITY}`
  return `${line}, ${brgy}, ${ROSARIO_MUNICIPALITY}`
}

export function formatMeetingPlaceLabel(place: MeetingPlace): string {
  return MEETING_PLACE_OPTIONS.find((o) => o.value === place)?.label ?? place
}

export function formatTutorServiceArea(tutor: Pick<TutorProfile, 'serviceBarangays'>): string {
  const areas = tutor.serviceBarangays ?? []
  if (areas.length === 0) return ROSARIO_MUNICIPALITY
  if (areas.length <= 2) return `${areas.join(', ')} · ${ROSARIO_MUNICIPALITY}`
  return `${areas.length} barangays · ${ROSARIO_MUNICIPALITY}`
}

export function formatServedBarangaysList(barangays: string[]): string {
  const areas = barangays.filter(Boolean)
  if (areas.length === 0) return ROSARIO_MUNICIPALITY
  return areas.join(', ')
}

export function sortServedBarangays(barangays: string[]): string[] {
  const unique = [...new Set(barangays.filter(Boolean))]
  return unique.sort((a, b) => a.localeCompare(b))
}

export function tutorServesBarangay(
  tutor: Pick<TutorProfile, 'serviceBarangays'>,
  barangay: string,
): boolean {
  if (!barangay) return true
  return (tutor.serviceBarangays ?? []).includes(barangay)
}

export function tutorPopularBarangayScore(tutor: Pick<TutorProfile, 'serviceBarangays'>): number {
  const served = new Set(tutor.serviceBarangays ?? [])
  let score = 0
  for (const barangay of ['Bagong Pook', 'Namuco', 'Quilib', 'Namunga', 'Itlugan']) {
    if (served.has(barangay)) score += 1
  }
  return score
}

export function resolveRosarioAddressParts(
  data: Partial<RosarioAddressParts> & { address?: string },
): RosarioAddressParts {
  const barangay = (data.barangay ?? '').trim()
  const addressLine = (data.addressLine ?? '').trim()
  if (barangay || addressLine) {
    return { barangay, addressLine }
  }

  const legacy = (data.address ?? '').trim()
  if (!legacy) return { barangay: '', addressLine: '' }

  for (const candidate of legacy.split(',').map((part) => part.trim())) {
    if (isRosarioBarangay(candidate)) {
      const line = legacy
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part !== candidate && part !== ROSARIO_MUNICIPALITY && !part.includes('Rosario'))
        .join(', ')
      return { barangay: candidate, addressLine: line }
    }
  }

  return { barangay: '', addressLine: legacy }
}

export function getAppointmentSessionAddress(appointment: Appointment): string | null {
  if (appointment.sessionAddress?.trim()) return appointment.sessionAddress.trim()
  if (appointment.sessionHomeAddress?.trim()) return appointment.sessionHomeAddress.trim()
  if (appointment.sessionBarangay || appointment.sessionAddressLine) {
    return formatRosarioAddress(
      appointment.sessionBarangay ?? '',
      appointment.sessionAddressLine ?? '',
    )
  }
  return null
}

export function isRosarioAddressComplete(parts: RosarioAddressParts): boolean {
  return Boolean(parts.barangay.trim() && parts.addressLine.trim())
}

export function assertRosarioBarangay(value: string): RosarioBarangay | '' {
  return isRosarioBarangay(value) ? value : ''
}

import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { FirebaseError } from 'firebase/app'
import type { MeetingPlace } from '@/constants/rosarioLocation'
import type { Appointment } from '@/types/appointment'
import { db } from './firebase'

export interface AppointmentSessionLocation {
  meetingPlace: MeetingPlace
  sessionBarangay: string
  sessionAddressLine: string
  sessionAddress: string
  studentId: string
  tutorId: string
  parentId: string | null
}

export interface AppointmentSessionLocationInput {
  meetingPlace: MeetingPlace
  sessionBarangay: string
  sessionAddressLine: string
  sessionAddress: string
  studentId: string
  tutorId: string
  parentId: string | null
}

export async function setAppointmentSessionLocation(
  appointmentId: string,
  location: AppointmentSessionLocationInput,
): Promise<void> {
  const payload: Record<string, unknown> = {
    meetingPlace: location.meetingPlace,
    sessionBarangay: location.sessionBarangay.trim(),
    sessionAddressLine: location.sessionAddressLine.trim(),
    sessionAddress: location.sessionAddress.trim(),
    studentId: location.studentId,
    tutorId: location.tutorId,
    parentId: location.parentId ?? null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  await setDoc(doc(db, 'appointmentSessionLocations', appointmentId), payload)
}

export async function getAppointmentSessionLocation(
  appointmentId: string,
): Promise<AppointmentSessionLocation | null> {
  try {
    const snapshot = await getDoc(doc(db, 'appointmentSessionLocations', appointmentId))
    if (!snapshot.exists()) return null
    const data = snapshot.data()
    return {
      meetingPlace: data.meetingPlace as MeetingPlace,
      sessionBarangay: (data.sessionBarangay as string) ?? '',
      sessionAddressLine: (data.sessionAddressLine as string) ?? '',
      sessionAddress: (data.sessionAddress as string) ?? '',
      studentId: (data.studentId as string) ?? '',
      tutorId: (data.tutorId as string) ?? '',
      parentId: (data.parentId as string | null) ?? null,
    }
  } catch (error) {
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      return null
    }
    throw error
  }
}

export function applySessionLocationToAppointment(
  appointment: Appointment,
  location: AppointmentSessionLocation | null,
): Appointment {
  if (!location) return appointment
  return {
    ...appointment,
    meetingPlace: location.meetingPlace,
    sessionBarangay: location.sessionBarangay,
    sessionAddressLine: location.sessionAddressLine,
    sessionAddress: location.sessionAddress,
    sessionHomeAddress: location.sessionAddress,
  }
}

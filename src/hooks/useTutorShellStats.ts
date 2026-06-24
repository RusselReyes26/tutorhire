import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { getTutorAppointments } from '@/services/appointments'
import { getTutorAssignments } from '@/services/assignments'
import {
  countUnread,
  getOtherParticipant,
  subscribeToConversations,
  subscribeToMessages,
} from '@/services/messages'
import { getTutorProfile } from '@/services/tutors'
import type { Appointment } from '@/types/appointment'
import type { Assignment } from '@/types/assignment'
import type { Conversation } from '@/types/message'
import type { TutorProfile } from '@/types/tutor'
import { isTutorVerified } from '@/utils/verification'
import { isAssignmentSubmitted } from '@/utils/tutorAssignmentDisplay'

export interface TutorMessagePreview {
  conversationId: string
  name: string
  preview: string
  time: string
  unread: number
  seed: string
}

export interface TutorShellStats {
  tutor: TutorProfile | null
  appointments: Appointment[]
  assignments: Assignment[]
  conversations: Conversation[]
  messagePreviews: TutorMessagePreview[]
  upcomingCount: number
  upcomingThisWeek: number
  pendingRequests: number
  assignmentsToGrade: number
  unreadMessages: number
  verified: boolean
  loading: boolean
}

function isUpcoming(appointment: Appointment): boolean {
  return (
    (appointment.status === 'pending' || appointment.status === 'confirmed') &&
    new Date(appointment.scheduledAt).getTime() > Date.now()
  )
}

function isThisWeek(iso: string): boolean {
  const d = new Date(iso)
  const end = new Date()
  end.setDate(end.getDate() + 7)
  return d.getTime() <= end.getTime()
}

export function useTutorShellStats(): TutorShellStats {
  const { profile } = useAuth()
  const [tutor, setTutor] = useState<TutorProfile | null>(null)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [unreadByConversation, setUnreadByConversation] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile || profile.role !== 'tutor') return

    let cancelled = false
    const uid = profile.uid

    async function load() {
      setLoading(true)
      try {
        const [appts, assigns, tutorProfile] = await Promise.all([
          getTutorAppointments(uid),
          getTutorAssignments(uid),
          getTutorProfile(uid),
        ])
        if (!cancelled) {
          setAppointments(appts)
          setAssignments(assigns)
          setTutor(tutorProfile)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [profile])

  useEffect(() => {
    if (!profile || profile.role !== 'tutor') return

    const unsubscribe = subscribeToConversations(
      profile.uid,
      (data) => setConversations(data),
      () => {},
    )

    return unsubscribe
  }, [profile])

  useEffect(() => {
    if (!profile) return

    const unsubscribes = conversations.map((conversation) =>
      subscribeToMessages(
        conversation.id,
        (messages) => {
          setUnreadByConversation((current) => ({
            ...current,
            [conversation.id]: countUnread(messages, profile.uid),
          }))
        },
        () => {},
      ),
    )

    return () => unsubscribes.forEach((unsub) => unsub())
  }, [conversations, profile])

  const upcoming = appointments.filter(isUpcoming)
  const unreadMessages = Object.values(unreadByConversation).reduce((sum, n) => sum + n, 0)

  const messagePreviews: TutorMessagePreview[] = conversations
    .map((conversation) => {
      if (!profile) return null
      const other = getOtherParticipant(conversation, profile.uid)
      if (!other) return null
      return {
        conversationId: conversation.id,
        name: other.name,
        preview: conversation.lastMessage || 'No messages yet',
        time: conversation.lastMessageAt,
        unread: unreadByConversation[conversation.id] ?? 0,
        seed: other.name,
      }
    })
    .filter((item): item is TutorMessagePreview => item !== null)
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 3)

  return {
    tutor,
    appointments,
    assignments,
    conversations,
    messagePreviews,
    upcomingCount: upcoming.length,
    upcomingThisWeek: upcoming.filter((a) => isThisWeek(a.scheduledAt)).length,
    pendingRequests: appointments.filter((a) => a.status === 'pending').length,
    assignmentsToGrade: assignments.filter((a) => isAssignmentSubmitted(a)).length,
    unreadMessages,
    verified: tutor ? isTutorVerified(tutor) : false,
    loading,
  }
}

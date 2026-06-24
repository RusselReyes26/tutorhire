import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { useAuth } from '@/context/AuthContext'
import { mapAppointment } from '@/services/appointments'
import { mapAssignment } from '@/services/assignments'
import { db } from '@/services/firebase'
import {
  countUnread,
  getOtherParticipant,
  subscribeToConversations,
  subscribeToMessages,
} from '@/services/messages'
import type { Appointment } from '@/types/appointment'
import type { Assignment } from '@/types/assignment'
import type { Conversation } from '@/types/message'

export interface StudentMessagePreview {
  conversationId: string
  name: string
  preview: string
  time: string
  unread: number
  seed: string
}

export interface StudentShellStats {
  appointments: Appointment[]
  assignments: Assignment[]
  conversations: Conversation[]
  messagePreviews: StudentMessagePreview[]
  upcomingCount: number
  upcomingThisWeek: number
  pendingAssignments: number
  unreadMessages: number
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

export function useStudentShellStats(): StudentShellStats {
  const { profile } = useAuth()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [unreadByConversation, setUnreadByConversation] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile || profile.role !== 'student') return

    setLoading(true)

    const appointmentsQuery = query(
      collection(db, 'appointments'),
      where('studentId', '==', profile.uid),
    )
    const assignmentsQuery = query(
      collection(db, 'assignments'),
      where('studentId', '==', profile.uid),
    )

    let appointmentsReady = false
    let assignmentsReady = false

    function maybeDoneLoading() {
      if (appointmentsReady && assignmentsReady) setLoading(false)
    }

    const unsubAppointments = onSnapshot(
      appointmentsQuery,
      (snapshot) => {
        const appts = snapshot.docs
          .map((docSnap) => mapAppointment(docSnap.id, docSnap.data()))
          .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
        setAppointments(appts)
        appointmentsReady = true
        maybeDoneLoading()
      },
      () => {
        appointmentsReady = true
        maybeDoneLoading()
      },
    )

    const unsubAssignments = onSnapshot(
      assignmentsQuery,
      (snapshot) => {
        const assigns = snapshot.docs
          .map((docSnap) => mapAssignment(docSnap.id, docSnap.data()))
          .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
        setAssignments(assigns)
        assignmentsReady = true
        maybeDoneLoading()
      },
      () => {
        assignmentsReady = true
        maybeDoneLoading()
      },
    )

    return () => {
      unsubAppointments()
      unsubAssignments()
    }
  }, [profile])

  useEffect(() => {
    if (!profile || profile.role !== 'student') return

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
  const pending = assignments.filter((a) => a.status === 'assigned')
  const unreadMessages = Object.values(unreadByConversation).reduce((sum, n) => sum + n, 0)

  const messagePreviews: StudentMessagePreview[] = conversations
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
    .filter((item): item is StudentMessagePreview => item !== null)
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 3)

  return {
    appointments,
    assignments,
    conversations,
    messagePreviews,
    upcomingCount: upcoming.length,
    upcomingThisWeek: upcoming.filter((a) => isThisWeek(a.scheduledAt)).length,
    pendingAssignments: pending.length,
    unreadMessages,
    loading,
  }
}

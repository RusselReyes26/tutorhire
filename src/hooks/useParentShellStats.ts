import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { getParentAppointments } from '@/services/appointments'
import { getAssignmentsForStudents } from '@/services/assignments'
import {
  countUnread,
  subscribeToConversations,
  subscribeToMessages,
} from '@/services/messages'
import { getLinkedStudents, type LinkedStudent } from '@/services/parents'
import type { Appointment } from '@/types/appointment'
import type { Assignment } from '@/types/assignment'
import type { Conversation } from '@/types/message'

export interface ParentShellStats {
  children: LinkedStudent[]
  appointments: Appointment[]
  assignments: Assignment[]
  conversations: Conversation[]
  childrenCount: number
  upcomingCount: number
  pendingAssignments: number
  unreadMessages: number
  loading: boolean
}

export function useParentShellStats(): ParentShellStats {
  const { profile } = useAuth()
  const [children, setChildren] = useState<LinkedStudent[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [unreadByConversation, setUnreadByConversation] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile || profile.role !== 'parent') return

    let cancelled = false
    const uid = profile.uid

    async function load() {
      setLoading(true)
      try {
        const linked = await getLinkedStudents(uid)
        const studentIds = linked.map((s) => s.uid)
        const [appts, assigns] = await Promise.all([
          getParentAppointments(uid, { studentIds }),
          getAssignmentsForStudents(studentIds),
        ])
        if (!cancelled) {
          setChildren(linked)
          setAppointments(appts)
          setAssignments(assigns)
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
    if (!profile || profile.role !== 'parent') return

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

  const upcoming = appointments.filter(
    (a) =>
      (a.status === 'pending' || a.status === 'confirmed') &&
      new Date(a.scheduledAt).getTime() > Date.now(),
  )

  return {
    children,
    appointments,
    assignments,
    conversations,
    childrenCount: children.length,
    upcomingCount: upcoming.length,
    pendingAssignments: assignments.filter((a) => a.status === 'assigned').length,
    unreadMessages: Object.values(unreadByConversation).reduce((sum, n) => sum + n, 0),
    loading,
  }
}

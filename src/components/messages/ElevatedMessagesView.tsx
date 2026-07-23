import { Icon } from '@iconify/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ElevatedChatPanel } from '@/components/messages/ElevatedChatPanel'
import { ElevatedConversationItem } from '@/components/messages/ElevatedConversationItem'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import {
  countUnread,
  getOrCreateConversation,
  subscribeToConversations,
  subscribeToMessages,
} from '@/services/messages'
import type { Conversation } from '@/types/message'
import type { UiVariant } from '@/types/ui'
import { shellPrefix } from '@/types/ui'
import { getUserProfile } from '@/services/users'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import '@/styles/messages.css'

const EMPTY_COPY: Record<
  Extract<UiVariant, 'student' | 'parent' | 'tutor'>,
  { empty: string; select: string }
> = {
  student: {
    empty: 'No conversations yet. Message a tutor after you send a booking request.',
    select: 'Choose a conversation from the list to start chatting with your tutor.',
  },
  parent: {
    empty: 'No conversations yet. Message a tutor after you book a session for your child.',
    select: 'Choose a conversation to chat with your child’s tutors.',
  },
  tutor: {
    empty: 'No conversations yet. Messaging opens after a student or parent sends a booking request.',
    select: 'Choose a conversation to chat with a student or parent.',
  },
}

interface ElevatedMessagesViewProps {
  uiVariant: Extract<UiVariant, 'student' | 'parent' | 'tutor'>
}

export function ElevatedMessagesView({ uiVariant }: ElevatedMessagesViewProps) {
  const { conversationId } = useParams<{ conversationId?: string }>()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [unreadByConversation, setUnreadByConversation] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const shell = shellPrefix(uiVariant)!
  const copy = EMPTY_COPY[uiVariant]

  useEffect(() => {
    if (!profile) return

    const unsubscribe = subscribeToConversations(
      profile.uid,
      (data) => {
        setConversations(data)
        setLoading(false)
      },
      (err) => {
        setError(getFirebaseErrorMessage(err))
        setLoading(false)
      },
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

  useEffect(() => {
    if (!conversationId || !profile || loading) return
    if (conversations.some((c) => c.id === conversationId)) return

    const parts = conversationId.split('_')
    if (parts.length !== 2) return

    const otherUid = parts.find((uid) => uid !== profile.uid)
    if (!otherUid) return

    let cancelled = false
    setError('')

    getUserProfile(otherUid)
      .then((otherUser) =>
        getOrCreateConversation(
          profile.uid,
          profile.displayName,
          profile.role,
          otherUid,
          otherUser?.displayName ?? 'User',
          otherUser?.role ?? 'user',
        ),
      )
      .then((id) => {
        if (cancelled) return
        if (id !== conversationId) navigate(`/messages/${id}`, { replace: true })
      })
      .catch((err) => {
        if (!cancelled) setError(getFirebaseErrorMessage(err))
      })

    return () => {
      cancelled = true
    }
  }, [conversationId, profile, conversations, loading, navigate])

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return conversations

    return conversations.filter((conversation) => {
      const otherUid = conversation.participants.find((uid) => uid !== profile?.uid)
      const name = otherUid ? (conversation.participantData[otherUid]?.name ?? '') : ''
      const haystack = `${name} ${conversation.lastMessage}`.toLowerCase()
      return haystack.includes(query)
    })
  }, [conversations, profile?.uid, search])

  const activeConversation = conversations.find((c) => c.id === conversationId)
  const showMobileChat = Boolean(conversationId && activeConversation)

  return (
    <div className="msg-chat-layout">
      <div className={`msg-convo-list${showMobileChat ? ' hidden-mobile' : ''}`}>
        <div className="msg-convo-list-header">
          <h2>
            <Icon icon="ph:chat-circle-dots" width={18} style={{ color: '#8b5cf6' }} />
            Conversations
          </h2>
          <div className="msg-convo-search">
            <Icon icon="ph:magnifying-glass" width={14} style={{ color: 'var(--text-faint)' }} />
            <input
              type="text"
              placeholder="Search conversations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="msg-convo-items">
          {error && (
            <div className={`${shell}-alert-error`} style={{ margin: '8px 12px', fontSize: 12 }}>
              {error}
              {error.includes('index') && (
                <p style={{ marginTop: 4 }}>
                  Firebase may need a composite index — check the browser console.
                </p>
              )}
            </div>
          )}

          {loading && (
            <div style={{ padding: 16 }}>
              <LoadingSpinner label="Loading conversations..." size="sm" variant={uiVariant} />
            </div>
          )}

          {!loading && conversations.length === 0 && (
            <div className="msg-convo-empty">
              <Icon icon="ph:chat-circle-dots" width={32} style={{ color: 'var(--text-ghost)' }} />
              <p>{copy.empty}</p>
            </div>
          )}

          {!loading && conversations.length > 0 && filteredConversations.length === 0 && (
            <div className="msg-convo-empty">
              <Icon icon="ph:magnifying-glass" width={32} style={{ color: 'var(--text-ghost)' }} />
              <p>No conversations found</p>
            </div>
          )}

          {filteredConversations.map((conversation) => (
            <ElevatedConversationItem
              key={conversation.id}
              conversation={conversation}
              currentUid={profile?.uid ?? ''}
              active={conversation.id === conversationId}
              unreadCount={unreadByConversation[conversation.id] ?? 0}
              to={`/messages/${conversation.id}`}
            />
          ))}
        </div>
      </div>

      <div className={`msg-chat-panel${!conversationId ? ' hidden-mobile' : ''}`}>
        {activeConversation ? (
          <ElevatedChatPanel
            conversation={activeConversation}
            onBack={() => navigate('/messages')}
          />
        ) : (
          <div className="msg-chat-empty">
            <Icon icon="ph:chat-circle-dots" className="msg-chat-empty-icon" />
            <h3>
              {error
                ? 'Could not open chat'
                : conversationId && !activeConversation
                  ? 'Loading conversation...'
                  : 'Select a conversation'}
            </h3>
            <p>
              {error
                ? error
                : conversationId && !activeConversation
                  ? 'Please wait while we load your chat.'
                  : copy.select}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

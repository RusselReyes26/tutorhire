import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChatPanel, ConversationListItem } from '@/components/ChatPanel'
import { ElevatedMessagesView } from '@/components/messages/ElevatedMessagesView'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAuth } from '@/context/AuthContext'
import { useUiVariant } from '@/hooks/useUiVariant'
import { isElevatedVariant, shellClasses } from '@/types/ui'
import {
  getOrCreateConversation,
  subscribeToConversations,
  subscribeToMessages,
  countUnread,
} from '@/services/messages'
import type { Conversation } from '@/types/message'
import { getUserProfile } from '@/services/users'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

export function MessagesPage() {
  const uiVariant = useUiVariant()

  if (uiVariant === 'student' || uiVariant === 'parent' || uiVariant === 'tutor') {
    return <ElevatedMessagesView uiVariant={uiVariant} />
  }

  return <LegacyMessagesPage />
}

function LegacyMessagesPage() {
  const { conversationId } = useParams<{ conversationId?: string }>()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [unreadByConversation, setUnreadByConversation] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const uiVariant = useUiVariant()
  const shell = shellClasses(uiVariant)
  const elevated = isElevatedVariant(uiVariant)
  const dashboardPath =
    profile?.role === 'tutor' ? '/tutor' : profile?.role === 'parent' ? '/parent' : '/student'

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
      .catch((err) => setError(getFirebaseErrorMessage(err)))
  }, [conversationId, profile, conversations, loading])

  const activeConversation = conversations.find((c) => c.id === conversationId)
  const panelClass = elevated ? 'glass-card p-3 lg:col-span-1' : 'rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:col-span-1'
  const emptyChatClass = elevated
    ? 'glass-card flex h-[calc(100vh-12rem)] min-h-[400px] items-center justify-center p-8'
    : 'flex h-[calc(100vh-12rem)] min-h-[400px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8'

  return (
    <>
      <PageHeader title="Messages" description="Chat with students and tutors." backTo={dashboardPath} variant={uiVariant} />

      {error && (
        <div className={`mb-4 ${elevated ? shell.alertError : 'rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700'}`}>
          {error}
          {error.includes('index') && (
            <p className="mt-1">Firebase may need a composite index — check the browser console for a setup link.</p>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className={`${panelClass} ${conversationId ? 'hidden lg:block' : ''}`}>
          <h2 className={elevated ? 'tutor-detail-section-title mb-3 px-2' : 'mb-3 px-2 text-lg font-semibold text-slate-900'}>
            Conversations
          </h2>

          {loading && <p className={`px-2 ${elevated ? shell.loadingText : 'text-sm text-slate-500'}`}>Loading...</p>}

          {!loading && conversations.length === 0 && (
            <p className={`px-2 ${elevated ? shell.loadingText : 'text-sm text-slate-500'}`}>
              No conversations yet. Message a tutor from their profile page.
            </p>
          )}

          <div className="space-y-1">
            {conversations.map((conversation) => (
              <ConversationListItem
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

        <div className={`lg:col-span-2 ${!conversationId ? 'hidden lg:block' : ''}`}>
          {activeConversation ? (
            <ChatPanel
              conversation={activeConversation}
              onBack={() => navigate('/messages')}
            />
          ) : (
            <div className={emptyChatClass}>
              <p className={elevated ? shell.loadingText : 'text-sm text-slate-500'}>
                {conversationId
                  ? 'Loading conversation...'
                  : 'Select a conversation to start chatting'}
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

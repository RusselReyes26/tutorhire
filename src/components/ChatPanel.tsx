import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { OnlineStatusBadge } from '@/components/OnlineStatusBadge'
import { useAuth } from '@/context/AuthContext'
import {
  getOtherParticipant,
  markMessagesAsRead,
  sendMessage,
  subscribeToMessages,
} from '@/services/messages'
import type { Conversation, Message } from '@/types/message'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { linkifyMessageText } from '@/utils/linkifyMessageText'
import { getDemoOnlineStatus } from '@/utils/onlineStatus'

interface ChatPanelProps {
  conversation: Conversation
  onBack?: () => void
}

export function ChatPanel({ conversation, onBack }: ChatPanelProps) {
  const { profile } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const other = profile ? getOtherParticipant(conversation, profile.uid) : null

  useEffect(() => {
    const unsubscribe = subscribeToMessages(
      conversation.id,
      (data) => {
        setMessages(data)
        if (profile) markMessagesAsRead(conversation.id, profile.uid)
      },
      (err) => setError(getFirebaseErrorMessage(err)),
    )
    return unsubscribe
  }, [conversation.id, profile])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend(event: FormEvent) {
    event.preventDefault()
    if (!profile || !text.trim()) return

    setSending(true)
    setError('')
    try {
      await sendMessage(conversation.id, profile.uid, text)
      setText('')
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex h-[calc(100vh-12rem)] min-h-[400px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="text-sm text-brand-600 hover:underline lg:hidden"
          >
            ← Back
          </button>
        )}
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-900">{other?.name ?? 'Chat'}</h3>
            {other && (
              <OnlineStatusBadge status={getDemoOnlineStatus(other.uid)} showLabel={false} />
            )}
          </div>
          <p className="text-xs text-slate-500 capitalize">
            {other?.role}
            {other && (
              <span className="ml-2 text-slate-400">
                · {getDemoOnlineStatus(other.uid)}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="text-center text-sm text-slate-400">No messages yet. Say hello!</p>
        )}
        {messages.map((msg) => {
          const isMine = msg.senderId === profile?.uid
          return (
            <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                  isMine
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-800'
                }`}
              >
                <p>{linkifyMessageText(msg.text)}</p>
                <p
                  className={`mt-1 text-[10px] ${
                    isMine ? 'text-brand-100' : 'text-slate-400'
                  }`}
                >
                  {new Date(msg.createdAt).toLocaleTimeString('en-PH', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="border-t border-slate-200 p-4">
        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  )
}

interface ConversationListItemProps {
  conversation: Conversation
  currentUid: string
  active: boolean
  unreadCount: number
  to: string
}

export function ConversationListItem({
  conversation,
  currentUid,
  active,
  unreadCount,
  to,
}: ConversationListItemProps) {
  const other = getOtherParticipant(conversation, currentUid)
  const onlineStatus = other ? getDemoOnlineStatus(other.uid) : 'offline'

  return (
    <Link
      to={to}
      className={`block rounded-xl px-4 py-3 transition ${
        active ? 'bg-brand-50 border border-brand-200' : 'hover:bg-slate-50'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="font-medium text-slate-900">{other?.name ?? 'User'}</p>
          {other && <OnlineStatusBadge status={onlineStatus} showLabel={false} />}
        </div>
        {unreadCount > 0 && (
          <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-medium text-white">
            {unreadCount}
          </span>
        )}
      </div>
      <p className="mt-1 truncate text-sm text-slate-500">
        {conversation.lastMessage || 'Start a conversation'}
      </p>
      {conversation.lastMessageAt && (
        <p className="mt-1 text-xs text-slate-400">
          {new Date(conversation.lastMessageAt).toLocaleString('en-PH', {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })}
        </p>
      )}
    </Link>
  )
}

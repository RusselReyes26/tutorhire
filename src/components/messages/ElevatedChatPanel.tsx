import { Icon } from '@iconify/react'

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'

import { ReportUserModal, type ReportTarget } from '@/components/reports/ReportUserModal'

import { ChatAvatar } from '@/components/messages/ChatAvatar'

import { useAuth } from '@/context/AuthContext'
import { useDashboardShellToast } from '@/hooks/useDashboardShellToast'

import {

  getOtherParticipant,

  markMessagesAsRead,

  sendMessage,

  subscribeToMessages,

} from '@/services/messages'

import type { UserRole } from '@/types'

import type { Conversation, Message } from '@/types/message'

import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { linkifyMessageText } from '@/utils/linkifyMessageText'

import {

  formatMessageBubbleTime,

  formatMessageDateDivider,

  formatParticipantRole,

  isMessageReadByOther,

  messageDateKey,

} from '@/utils/messageDisplay'

import { useUserPresence } from '@/hooks/useUserPresence'

import { ONLINE_STATUS_LABEL } from '@/utils/onlineStatus'
import { workplacePeerProfilePath } from '@/utils/profilePaths'
import { ProfileNameLink } from '@/components/ProfileNameLink'



interface ElevatedChatPanelProps {

  conversation: Conversation

  onBack?: () => void

}



export function ElevatedChatPanel({ conversation, onBack }: ElevatedChatPanelProps) {

  const { profile } = useAuth()
  const showToast = useDashboardShellToast()

  const [messages, setMessages] = useState<Message[]>([])

  const [text, setText] = useState('')

  const [sending, setSending] = useState(false)

  const [error, setError] = useState('')

  const [menuOpen, setMenuOpen] = useState(false)

  const [reportOpen, setReportOpen] = useState(false)

  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null)

  const menuRef = useRef<HTMLDivElement>(null)

  const bottomRef = useRef<HTMLDivElement>(null)

  const textareaRef = useRef<HTMLTextAreaElement>(null)



  const other = profile ? getOtherParticipant(conversation, profile.uid) : null
  const otherProfilePath =
    profile && other
      ? workplacePeerProfilePath(profile.role, other.role, other.uid)
      : null

  const onlineStatus = useUserPresence(other?.uid)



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



  useEffect(() => {

    if (!menuOpen) return

    function handlePointerDown(event: MouseEvent) {

      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {

        setMenuOpen(false)

      }

    }

    document.addEventListener('mousedown', handlePointerDown)

    return () => document.removeEventListener('mousedown', handlePointerDown)

  }, [menuOpen])



  function autoResize(el: HTMLTextAreaElement) {

    el.style.height = 'auto'

    el.style.height = `${Math.min(el.scrollHeight, 120)}px`

  }



  async function handleSend(event?: FormEvent) {

    event?.preventDefault()

    if (!profile || !text.trim()) return



    setSending(true)

    setError('')

    try {

      await sendMessage(conversation.id, profile.uid, text)

      setText('')

      if (textareaRef.current) textareaRef.current.style.height = 'auto'

    } catch (err) {

      setError(getFirebaseErrorMessage(err))

    } finally {

      setSending(false)

    }

  }



  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {

    if (event.key === 'Enter' && !event.shiftKey) {

      event.preventDefault()

      handleSend()

    }

  }



  return (

    <div className="msg-chat-panel" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>

      <div className="msg-chat-header">

        <div className="msg-chat-header-info">

          {onBack && (

            <button type="button" className="msg-chat-back-btn" onClick={onBack} aria-label="Back">

              <Icon icon="ph:caret-left" width={16} />

            </button>

          )}

          {other && (

            <ChatAvatar

              uid={other.uid}

              role={other.role}

              name={other.name}

              showOnlineDot

              online={onlineStatus === 'online'}

            />

          )}

          <div style={{ minWidth: 0 }}>

            <div className="msg-chat-header-name">
              {other && otherProfilePath ? (
                <ProfileNameLink to={otherProfilePath}>{other.name}</ProfileNameLink>
              ) : (
                (other?.name ?? 'Chat')
              )}
            </div>

            <div className={`msg-chat-header-status${onlineStatus === 'online' ? ' online' : ''}`}>

              {onlineStatus === 'online' ? (

                <>

                  <span

                    style={{

                      width: 6,

                      height: 6,

                      borderRadius: '50%',

                      background: '#10b981',

                      display: 'inline-block',

                    }}

                  />

                  Online

                </>

              ) : (

                ONLINE_STATUS_LABEL[onlineStatus]

              )}

              {other && (

                <span style={{ color: 'var(--text-ghost)' }}>

                  {' '}

                  · {formatParticipantRole(other.role)}

                </span>

              )}

            </div>

          </div>

        </div>

        <div className="msg-chat-header-actions">

          <div className="report-menu-wrap" ref={menuRef}>

            <button

              type="button"

              className="msg-header-icon-btn"

              title="More options"

              onClick={() => setMenuOpen((open) => !open)}

            >

              <Icon icon="ph:dots-three" width={15} />

            </button>

            {menuOpen && other && (

              <div className="report-menu-popover">

                <button

                  type="button"

                  className="report-menu-item danger"

                  onClick={() => {

                    setMenuOpen(false)

                    setReportTarget({

                      userId: other.uid,

                      userName: other.name,

                      userRole: (other.role as UserRole) || 'student',

                    })

                    setReportOpen(true)

                  }}

                >

                  <Icon icon="ph:flag" width={14} />

                  Report

                </button>

              </div>

            )}

          </div>

        </div>

      </div>



      <div className="msg-chat-messages">

        {messages.length === 0 && (

          <p

            style={{

              textAlign: 'center',

              fontSize: 13,

              color: 'var(--text-faint)',

              margin: 'auto 0',

            }}

          >

            No messages yet. Say hello!

          </p>

        )}

        {messages.map((msg, index) => {
          const isMine = msg.senderId === profile?.uid
          const prev = messages[index - 1]
          const next = messages[index + 1]
          const showDivider =
            index === 0 || messageDateKey(msg.createdAt) !== messageDateKey(prev.createdAt)
          const prevSameSender = Boolean(prev && prev.senderId === msg.senderId && !showDivider)
          const nextSameSender = Boolean(
            next &&
              next.senderId === msg.senderId &&
              messageDateKey(next.createdAt) === messageDateKey(msg.createdAt),
          )
          const showAvatar = !isMine && Boolean(other) && !nextSameSender
          const showTime = !nextSameSender
          const clusterClass = [
            prevSameSender ? 'cluster-follow' : '',
            nextSameSender ? 'cluster-continue' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <div key={msg.id} className="msg-chat-entry">
              {showDivider && (
                <div className="msg-date-divider">
                  <span>{formatMessageDateDivider(msg.createdAt)}</span>
                </div>
              )}
              <div
                className={`msg-chat-row ${isMine ? 'sent' : 'received'}${clusterClass ? ` ${clusterClass}` : ''} msg-appear`}
              >
                {!isMine && other && (
                  showAvatar ? (
                    <ChatAvatar
                      uid={other.uid}
                      role={other.role}
                      name={other.name}
                      className="msg-bubble-avatar"
                      size={28}
                    />
                  ) : (
                    <span className="msg-bubble-avatar-spacer" aria-hidden />
                  )
                )}
                <div className="msg-bubble-col">
                  <div className="msg-bubble">{linkifyMessageText(msg.text)}</div>
                </div>
              </div>
              {showTime && (
                <div className={`msg-time-row ${isMine ? 'sent' : 'received'}`}>
                  <div className="msg-time">
                    {formatMessageBubbleTime(msg.createdAt)}
                    {isMine && profile && isMessageReadByOther(msg, profile.uid) && (
                      <>
                        {' '}
                        <Icon
                          icon="ph:checks"
                          width={11}
                          style={{ color: '#06b6d4', verticalAlign: 'middle' }}
                        />
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )

        })}

        <div ref={bottomRef} />

      </div>



      <form className="msg-chat-input-area" onSubmit={handleSend}>

        {error && <p style={{ marginBottom: 8, fontSize: 12, color: '#f43f5e' }}>{error}</p>}

        <div className="msg-chat-input-wrapper">

          <textarea

            ref={textareaRef}

            rows={1}

            value={text}

            onChange={(e) => {

              setText(e.target.value)

              autoResize(e.target)

            }}

            onKeyDown={handleKeyDown}

            placeholder="Type a message..."

          />

          <button

            type="submit"

            className="msg-chat-send-btn"

            disabled={sending || !text.trim()}

            title="Send message"

          >

            <Icon icon="ph:paper-plane-tilt-fill" width={16} />

          </button>

        </div>

      </form>



      <ReportUserModal

        open={reportOpen}

        onClose={() => setReportOpen(false)}

        target={reportTarget}

        contextType="conversation"

        conversationId={conversation.id}

        onSubmitted={() => showToast('Report submitted. Our team will review it.', 'ph:flag')}

      />

    </div>

  )

}



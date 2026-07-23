import { Link } from 'react-router-dom'
import { ChatAvatar } from '@/components/messages/ChatAvatar'
import type { Conversation } from '@/types/message'
import { getOtherParticipant } from '@/services/messages'
import {
  formatConvoPreviewTime,
} from '@/utils/messageDisplay'
import { useUserPresence } from '@/hooks/useUserPresence'

interface ElevatedConversationItemProps {
  conversation: Conversation
  currentUid: string
  active: boolean
  unreadCount: number
  to: string
  previewPrefix?: string
}

export function ElevatedConversationItem({
  conversation,
  currentUid,
  active,
  unreadCount,
  to,
  previewPrefix,
}: ElevatedConversationItemProps) {
  const otherUid = conversation.participants.find((uid) => uid !== currentUid) ?? ''
  const onlineStatus = useUserPresence(otherUid)
  const other = getOtherParticipant(conversation, currentUid)
  if (!other) return null
  const isOnline = onlineStatus === 'online'
  const preview = conversation.lastMessage
    ? `${previewPrefix ?? ''}${conversation.lastMessage}`
    : 'Start a conversation'

  return (
    <Link
      to={to}
      className={`msg-convo-item${active ? ' active' : ''}`}
      aria-current={active ? 'true' : undefined}
    >
      <ChatAvatar
        uid={other.uid}
        role={other.role}
        name={other.name}
        className="msg-convo-avatar"
        showOnlineDot
        online={isOnline}
      />
      <div className="msg-convo-info">
        <div className="msg-convo-top">
          <span className="msg-convo-name">{other.name}</span>
          <span className="msg-convo-time">
            {formatConvoPreviewTime(conversation.lastMessageAt)}
          </span>
        </div>
        <div className="msg-convo-bottom">
          <span className="msg-convo-preview">{preview}</span>
          {unreadCount > 0 && <span className="msg-convo-unread">{unreadCount}</span>}
        </div>
      </div>
    </Link>
  )
}

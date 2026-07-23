import { useParticipantAvatar } from '@/hooks/useParticipantAvatar'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'

interface ChatAvatarProps {
  uid: string
  role: string
  name: string
  className?: string
  size?: number
  showOnlineDot?: boolean
  online?: boolean
}

export function ChatAvatar({
  uid,
  role,
  name,
  className = 'msg-chat-header-avatar',
  size,
  showOnlineDot = false,
  online = false,
}: ChatAvatarProps) {
  const photoUrl = useParticipantAvatar(uid, role)
  const avatar = getAvatarStyle(uid)

  return (
    <div
      className={className}
      style={{
        background: photoUrl ? 'transparent' : avatar.background,
        color: avatar.color,
        ...(size
          ? {
              width: size,
              height: size,
              minWidth: size,
              minHeight: size,
              fontSize: Math.round(size * 0.38),
            }
          : {}),
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        position: 'relative',
        flexShrink: 0,
        lineHeight: 1,
        boxSizing: 'border-box',
      }}
    >
      {photoUrl ? (
        <img
          src={photoUrl}
          alt=""
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        <span style={{ display: 'block', lineHeight: 1, textAlign: 'center' }}>
          {getInitials(name)}
        </span>
      )}
      {showOnlineDot && online && (
        <div
          className="msg-online-dot"
          style={{ width: 10, height: 10, borderWidth: 2 }}
          aria-hidden
        />
      )}
    </div>
  )
}

import { Icon } from '@iconify/react'
import { Link } from 'react-router-dom'
import { useUserPresence } from '@/hooks/useUserPresence'
import { getConversationId } from '@/services/messages'
import { getAvatarStyle, getInitials } from '@/utils/studentUi'
import { ONLINE_STATUS_LABEL } from '@/utils/onlineStatus'

interface TutorProfileStudentRowProps {
  tutorId: string
  studentId: string
  displayName: string
  grade?: string
  subject?: string
}

export function TutorProfileStudentRow({
  tutorId,
  studentId,
  displayName,
  grade,
  subject,
}: TutorProfileStudentRowProps) {
  const presence = useUserPresence(studentId)
  const isOnline = presence === 'online'
  const avatarStyle = getAvatarStyle(studentId)
  const conversationId = getConversationId(tutorId, studentId)

  const detailParts = [
    grade ? `Grade ${grade}` : null,
    subject ?? null,
    isOnline ? 'Online now' : ONLINE_STATUS_LABEL[presence],
  ].filter(Boolean)

  return (
    <Link to={`/messages/${conversationId}`} className="tutor-prof-student-row">
      <div
        className="tutor-prof-student-avatar"
        style={{ background: avatarStyle.background, color: avatarStyle.color }}
      >
        {getInitials(displayName)}
        {isOnline && (
          <span
            aria-hidden
            style={{
              position: 'absolute',
              bottom: -1,
              right: -1,
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: 'var(--tutor-prof-online)',
              border: '2.5px solid var(--bg-card)',
            }}
          />
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>
          {displayName}
        </div>
        <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>
          {detailParts.length > 0 ? detailParts.join(' · ') : 'Student'}
        </div>
      </div>
      <span
        className="tutor-prof-btn-ghost-sm"
        style={{ flexShrink: 0, padding: '4px 10px', fontSize: 10 }}
        onClick={(e) => e.stopPropagation()}
      >
        <Icon icon="ph:chat-circle-dots" width={12} />
      </span>
    </Link>
  )
}

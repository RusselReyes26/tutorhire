import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { SESSION_SAFETY_VIDEO_ANCHOR } from '@/constants/sessionSafetyPolicy'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { useAuth } from '@/context/AuthContext'
import {
  closeVideoSession,
  getAppointmentById,
  subscribeToAppointment,
} from '@/services/appointments'
import { sendSessionMessage, subscribeToSessionMessages } from '@/services/sessionChat'
import type { Appointment } from '@/types/appointment'
import type { SessionMessage } from '@/types/sessionChat'
import { formatAppointmentDate } from '@/utils/scheduling'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { linkifyMessageText } from '@/utils/linkifyMessageText'
import { canJoinVideoSession, isDemoAnytimeSession, isScheduledSessionOver, isVideoSessionRole, supportsVideoSession } from '@/utils/sessionVideo'
import { useJitsiMeet } from '@/hooks/useJitsiMeet'
import './videoSession.css'

const TIPS = [
  'Find a quiet, well-lit space with a stable internet connection for the best experience.',
  'Keep your microphone muted when not speaking to reduce background noise.',
  'Use the chat to share links, notes, or questions without interrupting the flow.',
] as const

const REACTIONS = ['👍', '❤️', '👏', '🎉', '✨', '💯'] as const

function defaultBackPath(role: string): string {
  if (role === 'parent') return '/parent/appointments'
  if (role === 'tutor') return '/tutor/appointments'
  return '/student/appointments'
}

function canAccessVideoRoom(appointment: Appointment, uid: string, role: string): boolean {
  if (role === 'tutor') return appointment.tutorId === uid
  if (role === 'student') return appointment.studentId === uid
  return false
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase()
}

function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function formatMsgTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function formatTopbarDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

type Panel = 'chat' | 'participants' | null

export function VideoSessionPage() {
  const { appointmentId } = useParams<{ appointmentId: string }>()
  const [searchParams] = useSearchParams()
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [appointment, setAppointment] = useState<Appointment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [panel, setPanel] = useState<Panel>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [messages, setMessages] = useState<SessionMessage[]>([])
  const [chatDraft, setChatDraft] = useState('')
  const [sendingChat, setSendingChat] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [endModalOpen, setEndModalOpen] = useState(false)
  const [ending, setEnding] = useState(false)
  const [toast, setToast] = useState<{ msg: string; icon: string } | null>(null)
  const [stayInRoom, setStayInRoom] = useState(false)
  const [, setJoinClock] = useState(0)

  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const closingLocally = useRef(false)
  const toastTimer = useRef<number | null>(null)

  const backPath = searchParams.get('from') ?? (profile ? defaultBackPath(profile.role) : '/')

  const showToast = (msg: string, icon = 'ph:check-circle-fill') => {
    setToast({ msg, icon })
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2500)
  }

  useEffect(() => {
    if (!appointmentId || !profile) return

    getAppointmentById(appointmentId)
      .then((data) => {
        if (!data) {
          setError('Session not found.')
          return
        }
        if (!canAccessVideoRoom(data, profile.uid, profile.role)) {
          setError(
            profile.role === 'parent'
              ? 'Video sessions are for the student and tutor only. Your child joins from their student account.'
              : 'You do not have access to this session.',
          )
          return
        }
        if (!supportsVideoSession(data) && !data.videoSessionClosedAt) {
          setError('This appointment is not available for video sessions.')
          return
        }
        setAppointment(data)
      })
      .catch((err) => setError(getFirebaseErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [appointmentId, profile])

  useEffect(() => {
    if (!appointmentId || !profile || loading || error) return
    return subscribeToAppointment(
      appointmentId,
      (data) => {
        if (!data) {
          setError('Session not found.')
          return
        }
        setAppointment(data)
      },
      (err) => setError(getFirebaseErrorMessage(err)),
    )
  }, [appointmentId, profile, loading, error])

  useEffect(() => {
    if (!appointmentId || !appointment) return
    return subscribeToSessionMessages(
      appointmentId,
      setMessages,
      (err) => showToast(getFirebaseErrorMessage(err), 'ph:warning-circle'),
    )
  }, [appointmentId, appointment?.id])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, panel])

  const sessionClosed = Boolean(
    appointment && appointment.videoSessionClosedAt && !isDemoAnytimeSession(appointment),
  )
  const canEnterRoom =
    Boolean(appointment) &&
    !sessionClosed &&
    isVideoSessionRole(profile?.role) &&
    canJoinVideoSession(appointment!)

  useEffect(() => {
    if (!appointment || sessionClosed) return
    const id = window.setInterval(() => setJoinClock((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [appointment?.id, sessionClosed])

  useEffect(() => {
    if (canEnterRoom) setStayInRoom(true)
  }, [canEnterRoom])

  useEffect(() => {
    if (sessionClosed) setStayInRoom(false)
  }, [sessionClosed])

  const roomOpen = !sessionClosed && (canEnterRoom || stayInRoom)

  const jitsi = useJitsiMeet({
    appointmentId: appointmentId ?? '',
    displayName: profile?.displayName ?? 'Guest',
    enabled: Boolean(appointmentId && profile && roomOpen),
  })

  useEffect(() => {
    if (!roomOpen) return
    const startedAt = Date.now()
    setElapsed(0)
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000))
    }, 1000)
    return () => window.clearInterval(id)
  }, [roomOpen, appointmentId])

  useEffect(() => {
    if (!appointment?.videoSessionClosedAt || closingLocally.current) return
    jitsi.hangup()
    showToast('Session ended by the other party', 'ph:phone-disconnect')
    const t = window.setTimeout(() => navigate(backPath), 1200)
    return () => window.clearTimeout(t)
  }, [appointment?.videoSessionClosedAt])

  useEffect(() => {
    if (jitsi.error) showToast(jitsi.error, 'ph:warning-circle')
  }, [jitsi.error])

  if (!profile) return null

  if (loading) {
    return (
      <div className="video-session flex items-center justify-center">
        <LoadingSpinner label="Loading video session..." size="lg" />
      </div>
    )
  }

  if (error || !appointment) {
    return (
      <div className="video-session flex flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-lg font-medium text-white">{error || 'Session unavailable'}</p>
        <Link to={backPath} className="text-sm text-cyan-300 hover:underline">
          ← Back to appointments
        </Link>
      </div>
    )
  }

  const otherParty =
    profile.role === 'tutor' ? appointment.studentName : appointment.tutorName

  const togglePanel = (next: Panel) => {
    setSidebarOpen(false)
    setPanel((current) => (current === next ? null : next))
  }

  const leaveSession = () => {
    setStayInRoom(false)
    jitsi.hangup()
    showToast('Leaving session...', 'ph:sign-out')
    navigate(backPath)
  }

  const confirmEndSession = async () => {
    if (!appointmentId) return
    setEnding(true)
    closingLocally.current = true
    try {
      await closeVideoSession(appointmentId, profile.uid)
      jitsi.hangup()
      showToast('Session ended', 'ph:phone-disconnect')
      setEndModalOpen(false)
      navigate(backPath)
    } catch (err) {
      closingLocally.current = false
      showToast(getFirebaseErrorMessage(err), 'ph:warning-circle')
    } finally {
      setEnding(false)
    }
  }

  const handleSendChat = async () => {
    if (!appointmentId || !chatDraft.trim() || sendingChat) return
    setSendingChat(true)
    try {
      await sendSessionMessage(appointmentId, profile.uid, profile.displayName, chatDraft)
      setChatDraft('')
    } catch (err) {
      showToast(getFirebaseErrorMessage(err), 'ph:warning-circle')
    } finally {
      setSendingChat(false)
    }
  }

  const controlsEnabled = roomOpen && !sessionClosed

  const roster = [
    {
      uid: appointment.tutorId,
      name: appointment.tutorName,
      role: 'Tutor',
      color: 'linear-gradient(135deg,#06b6d4,#3b82f6)',
      isYou: profile.uid === appointment.tutorId,
      host: true,
    },
    {
      uid: appointment.studentId,
      name: appointment.studentName,
      role: 'Student',
      color: 'linear-gradient(135deg,#ec4899,#8b5cf6)',
      isYou: profile.uid === appointment.studentId,
      host: false,
    },
  ]

  const liveInRoom = new Set(
    jitsi.participants.map((p) => p.displayName.trim().toLowerCase()).filter(Boolean),
  )

  return (
    <div className="video-session">
      <header className="vs-topbar">
        <button
          type="button"
          className="vs-icon-btn vs-sidebar-toggle"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open session info"
        >
          <Icon icon="ph:list" width={16} />
        </button>
        <div className={`vs-live-dot${sessionClosed ? ' ended' : ''}`} />
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: sessionClosed ? 'var(--vs-text-5)' : 'var(--vs-red)',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          {sessionClosed ? 'ENDED' : 'LIVE'}
        </span>
        <div style={{ width: 1, height: 20, background: 'var(--vs-border-2)', margin: '0 4px' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <Icon icon="ph:book-open" width={16} style={{ color: 'var(--vs-green)', flexShrink: 0 }} />
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: 'var(--vs-text-2)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {appointment.subject}
          </span>
          <span style={{ fontSize: 11, color: 'var(--vs-text-6)', flexShrink: 0 }}>·</span>
          <span style={{ fontSize: 11, color: 'var(--vs-text-5)', whiteSpace: 'nowrap' }}>
            {otherParty}
          </span>
        </div>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 11, color: 'var(--vs-text-6)', whiteSpace: 'nowrap' }}>
          {formatTopbarDate(appointment.scheduledAt)}
        </span>
        <div style={{ width: 1, height: 20, background: 'var(--vs-border-2)', margin: '0 4px' }} />
        <button
          type="button"
          className={`vs-icon-btn${panel === 'chat' ? ' active' : ''}`}
          onClick={() => togglePanel('chat')}
          title="Chat"
        >
          <Icon icon="ph:chat-circle-text" width={16} />
        </button>
        <button
          type="button"
          className={`vs-icon-btn${panel === 'participants' ? ' active' : ''}`}
          onClick={() => togglePanel('participants')}
          title="Participants"
        >
          <Icon icon="ph:users" width={16} />
        </button>
        <button
          type="button"
          className="vs-icon-btn"
          onClick={() => {
            if (controlsEnabled) jitsi.toggleSettings()
            else showToast('Settings available once the room opens', 'ph:gear-six')
          }}
          title="Settings"
        >
          <Icon icon="ph:gear-six" width={16} />
        </button>
        <button type="button" className="vs-icon-btn danger" onClick={leaveSession} title="Leave">
          <Icon icon="ph:sign-out" width={16} />
        </button>
      </header>

      {sidebarOpen && (
        <button
          type="button"
          className="vs-overlay"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`vs-sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="vs-section">
          <div className="vs-section-label">
            <Icon icon="ph:info" width={11} /> Session Info
          </div>
          <div className="vs-info-row">
            <span className="vs-info-label">
              <Icon icon="ph:chalkboard-teacher" width={13} style={{ color: 'var(--vs-accent)' }} />{' '}
              Tutor
            </span>
            <span className="vs-info-value">{appointment.tutorName}</span>
          </div>
          <div className="vs-info-row">
            <span className="vs-info-label">
              <Icon icon="ph:graduation-cap" width={13} style={{ color: 'var(--vs-purple)' }} />{' '}
              Student
            </span>
            <span className="vs-info-value">{appointment.studentName}</span>
          </div>
          <div className="vs-info-row">
            <span className="vs-info-label">
              <Icon icon="ph:clock" width={13} style={{ color: 'var(--vs-amber)' }} /> Duration
            </span>
            <span className="vs-info-value mono">{appointment.durationMinutes} min</span>
          </div>
          <div className="vs-info-row">
            <span className="vs-info-label">
              <Icon icon="ph:video-camera" width={13} style={{ color: 'var(--vs-green)' }} /> Mode
            </span>
            <span className="vs-info-value" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: 'var(--vs-green)',
                }}
              />
              Online
            </span>
          </div>
          <div className="vs-info-row">
            <span className="vs-info-label">
              <Icon icon="ph:book-open" width={13} style={{ color: 'var(--vs-green)' }} /> Subject
            </span>
            <span
              className="vs-info-value"
              style={{
                padding: '2px 8px',
                borderRadius: 5,
                background: 'rgba(16,185,129,.08)',
                color: 'var(--vs-green)',
                fontSize: 11,
                fontWeight: 600,
                border: '1px solid rgba(16,185,129,.12)',
              }}
            >
              {appointment.subject}
            </span>
          </div>
          <div className="vs-info-row" style={{ border: 'none', paddingBottom: 0 }}>
            <span className="vs-info-label">
              <Icon icon="ph:calendar-blank" width={13} /> Date
            </span>
            <span className="vs-info-value" style={{ fontSize: 11 }}>
              {formatTopbarDate(appointment.scheduledAt)}
            </span>
          </div>
        </div>

        <div className="vs-section" style={{ flex: 1 }}>
          <div className="vs-section-label">
            <Icon icon="ph:lightbulb" width={11} style={{ color: 'var(--vs-amber)' }} /> Tips
          </div>
          {TIPS.map((tip, i) => (
            <div className="vs-tip" key={tip}>
              <div className="vs-tip-num">{i + 1}</div>
              <div className="vs-tip-text">{tip}</div>
            </div>
          ))}
          <div className="vs-tip" style={{ marginBottom: 0 }}>
            <div className="vs-tip-num warn">!</div>
            <div className="vs-tip-text">
              If you experience technical issues, use the chat to notify the other party immediately.
            </div>
          </div>
        </div>

        <div className="vs-section" style={{ borderBottom: 'none' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="vs-icon-btn"
              style={{
                flex: 1,
                height: 34,
                borderRadius: 8,
                fontSize: 11,
                gap: 5,
                width: 'auto',
                padding: '0 10px',
              }}
              disabled={!controlsEnabled}
              onClick={() => {
                jitsi.toggleRaiseHand()
                showToast(
                  jitsi.handRaised ? 'Hand lowered' : 'Hand raised',
                  'ph:hand-palm',
                )
              }}
            >
              <Icon icon="ph:hand-palm" width={14} /> Raise Hand
            </button>
            <button
              type="button"
              className="vs-icon-btn"
              style={{
                flex: 1,
                height: 34,
                borderRadius: 8,
                fontSize: 11,
                gap: 5,
                width: 'auto',
                padding: '0 10px',
              }}
              disabled={!controlsEnabled}
              onClick={() => {
                jitsi.toggleWhiteboard()
                showToast('Toggling whiteboard...', 'ph:note-pencil')
              }}
            >
              <Icon icon="ph:note-pencil" width={14} /> Whiteboard
            </button>
          </div>
          <p style={{ marginTop: 12, fontSize: 10, color: 'var(--vs-text-6)', lineHeight: 1.5 }}>
            <Link to={SESSION_SAFETY_VIDEO_ANCHOR} style={{ color: 'var(--vs-text-4)' }}>
              Video session rules
            </Link>
          </p>
        </div>
      </aside>

      <div className={`vs-video-area${panel ? ' panel-open' : ''}`}>
        <div className="vs-video-main">
          {roomOpen ? (
            <div ref={jitsi.containerRef} className="vs-jitsi-host" />
          ) : (
            <div className="vs-waiting">
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  background: 'var(--vs-surface-3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon
                  icon={sessionClosed ? 'ph:phone-disconnect' : 'ph:video-camera'}
                  width={32}
                  style={{ color: 'var(--vs-text-5)' }}
                />
              </div>
              <div>
                <p style={{ fontSize: 18, fontWeight: 600, color: 'var(--vs-text-2)' }}>
                  {sessionClosed
                    ? 'Live session ended'
                    : isScheduledSessionOver(appointment)
                      ? 'Join window closed'
                      : 'Video room not open yet'}
                </p>
                <p
                  style={{
                    marginTop: 8,
                    maxWidth: 360,
                    fontSize: 13,
                    color: 'var(--vs-text-4)',
                    lineHeight: 1.55,
                  }}
                >
                  {sessionClosed
                    ? 'This tutoring room was closed for all participants. You can still review the appointment from your dashboard.'
                    : isScheduledSessionOver(appointment)
                      ? 'The scheduled session time has ended. If you left or dropped after that, you cannot rejoin. Anyone who stayed in the room can keep talking until End Session.'
                      : `You can join 15 minutes before ${formatAppointmentDate(appointment.scheduledAt)}.`}
                </p>
              </div>
              <Link
                to={backPath}
                style={{
                  marginTop: 8,
                  borderRadius: 10,
                  background: 'var(--vs-accent)',
                  color: '#041016',
                  padding: '10px 16px',
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                Back to appointments
              </Link>
            </div>
          )}
        </div>

        <div className="vs-controls">
          <div className="vs-timer">
            <div className="vs-timer-badge">
              <Icon icon="ph:timer" width={13} style={{ color: 'var(--vs-accent)' }} />
              <span className="vs-timer-digits">{formatClock(roomOpen ? elapsed : 0)}</span>
            </div>
          </div>

          <div style={{ flex: 1 }} />

          <button
            type="button"
            className={`vs-ctrl${jitsi.audioMuted ? ' muted' : ''}`}
            disabled={!controlsEnabled}
            onClick={() => jitsi.toggleAudio()}
          >
            <Icon
              icon={jitsi.audioMuted ? 'ph:microphone-slash' : 'ph:microphone'}
              width={20}
            />
            <span className="vs-ctrl-tip">Microphone</span>
          </button>
          <button
            type="button"
            className={`vs-ctrl${jitsi.videoMuted ? ' muted' : ''}`}
            disabled={!controlsEnabled}
            onClick={() => jitsi.toggleVideo()}
          >
            <Icon
              icon={jitsi.videoMuted ? 'ph:video-camera-slash' : 'ph:video-camera'}
              width={20}
            />
            <span className="vs-ctrl-tip">Camera</span>
          </button>
          <div className="vs-divider" />
          <button
            type="button"
            className={`vs-ctrl${jitsi.screenSharing ? ' active' : ''}`}
            disabled={!controlsEnabled}
            onClick={() => jitsi.toggleShareScreen()}
          >
            <Icon icon="ph:monitor-arrow-up" width={20} />
            <span className="vs-ctrl-tip">Share Screen</span>
          </button>
          <button
            type="button"
            className="vs-ctrl"
            disabled={!controlsEnabled}
            onClick={() => {
              jitsi.toggleWhiteboard()
              showToast('Toggling whiteboard...', 'ph:note-pencil')
            }}
          >
            <Icon icon="ph:note-pencil" width={20} />
            <span className="vs-ctrl-tip">Whiteboard</span>
          </button>
          <div className="vs-divider" />
          <button
            type="button"
            className={`vs-ctrl${jitsi.handRaised ? ' active' : ''}`}
            disabled={!controlsEnabled}
            onClick={() => jitsi.toggleRaiseHand()}
          >
            <Icon icon="ph:hand-palm" width={20} />
            <span className="vs-ctrl-tip">Raise Hand</span>
          </button>
          <button
            type="button"
            className="vs-ctrl"
            disabled={!controlsEnabled}
            onClick={() => {
              const emoji = REACTIONS[Math.floor(Math.random() * REACTIONS.length)]!
              jitsi.sendReaction(emoji)
            }}
          >
            <Icon icon="ph:smiley" width={20} />
            <span className="vs-ctrl-tip">Reactions</span>
          </button>
          <div className="vs-divider" />
          <button
            type="button"
            className="vs-ctrl end"
            disabled={sessionClosed || appointment.status !== 'confirmed'}
            onClick={() => setEndModalOpen(true)}
          >
            <Icon icon="ph:phone-disconnect" width={22} />
            <span className="vs-ctrl-tip">End Session</span>
          </button>
        </div>
      </div>

      <div className={`vs-panel${panel === 'chat' ? ' open' : ''}`}>
        <div className="vs-panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon icon="ph:chat-circle-text" width={16} style={{ color: 'var(--vs-accent)' }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--vs-text-2)' }}>
              Session Chat
            </span>
          </div>
          <button type="button" className="vs-icon-btn" style={{ width: 30, height: 30 }} onClick={() => setPanel(null)}>
            <Icon icon="ph:x" width={14} />
          </button>
        </div>
        <div className="vs-chat-messages">
          {messages.length === 0 && (
            <p style={{ fontSize: 12, color: 'var(--vs-text-5)', textAlign: 'center', marginTop: 24 }}>
              No messages yet. Say hello to start the session chat.
            </p>
          )}
          {messages.map((msg) => {
            const self = msg.senderId === profile.uid
            return (
              <div key={msg.id} className={`vs-chat-msg${self ? ' self' : ''}`}>
                <div className="vs-chat-meta">
                  <span className="vs-chat-name">{self ? 'You' : msg.senderName}</span>
                  <span className="vs-chat-time">{formatMsgTime(msg.createdAt)}</span>
                </div>
                <div className="vs-chat-body">{linkifyMessageText(msg.text)}</div>
              </div>
            )
          })}
          <div ref={chatEndRef} />
        </div>
        <div className="vs-chat-input-row">
          <input
            className="vs-chat-input"
            value={chatDraft}
            onChange={(e) => setChatDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSendChat()
            }}
            placeholder="Type a message..."
            maxLength={2000}
            disabled={appointment.status !== 'confirmed'}
          />
          <button
            type="button"
            className="vs-chat-send"
            onClick={() => void handleSendChat()}
            disabled={sendingChat || !chatDraft.trim() || appointment.status !== 'confirmed'}
            aria-label="Send message"
          >
            <Icon icon="ph:paper-plane-tilt-fill" width={16} />
          </button>
        </div>
      </div>

      <div className={`vs-panel${panel === 'participants' ? ' open' : ''}`}>
        <div className="vs-panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon icon="ph:users" width={16} style={{ color: 'var(--vs-accent)' }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--vs-text-2)' }}>
              Participants
            </span>
            <span
              style={{
                fontSize: 10,
                color: 'var(--vs-text-6)',
                background: 'var(--vs-surface-3)',
                padding: '1px 7px',
                borderRadius: 5,
                fontWeight: 600,
              }}
            >
              {roster.length}
            </span>
          </div>
          <button type="button" className="vs-icon-btn" style={{ width: 30, height: 30 }} onClick={() => setPanel(null)}>
            <Icon icon="ph:x" width={14} />
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {roster.map((person) => {
            const inRoom = liveInRoom.has(person.name.trim().toLowerCase()) || person.isYou
            return (
              <div key={person.uid} className="vs-participant-row">
                <div className="vs-avatar" style={{ background: person.color }}>
                  {initials(person.name)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--vs-text-2)' }}>
                    {person.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--vs-text-5)' }}>
                    {person.role}
                    {roomOpen ? (inRoom ? ' · In room' : ' · Not joined') : ''}
                  </div>
                </div>
                {person.host && (
                  <Icon icon="ph:crown-fill" width={16} style={{ color: 'var(--vs-amber)' }} />
                )}
                {person.isYou && (
                  <span style={{ fontSize: 10, color: 'var(--vs-text-6)', fontStyle: 'italic' }}>
                    You
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {endModalOpen && (
        <div className="vs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="vs-modal">
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'var(--vs-red-dim)',
                border: '2px solid var(--vs-red-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 18px',
              }}
            >
              <Icon icon="ph:phone-disconnect-fill" width={26} style={{ color: 'var(--vs-red)' }} />
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 600, color: 'var(--vs-text-1)', marginBottom: 8 }}>
              End Session?
            </h3>
            <p
              style={{
                fontSize: 13,
                color: 'var(--vs-text-4)',
                lineHeight: 1.6,
                marginBottom: 24,
              }}
            >
              This closes the live video room for everyone in this appointment. You can still mark
              delivery outcomes later from appointments. Leaving only exits for you.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setEndModalOpen(false)}
                disabled={ending}
                style={{
                  padding: '10px 20px',
                  borderRadius: 9,
                  border: '1px solid var(--vs-border-2)',
                  background: 'transparent',
                  color: 'var(--vs-text-3)',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmEndSession()}
                disabled={ending}
                style={{
                  padding: '10px 20px',
                  borderRadius: 9,
                  border: 'none',
                  background: 'var(--vs-red)',
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {ending ? 'Ending...' : 'End Session'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="vs-toast">
          <Icon icon={toast.icon} width={18} style={{ color: '#10b981', flexShrink: 0 }} />
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  )
}

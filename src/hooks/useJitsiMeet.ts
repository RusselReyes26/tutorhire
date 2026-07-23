import { useEffect, useRef, useState } from 'react'
import {
  buildJitsiRoomName,
  createJitsiApi,
  loadJitsiExternalApi,
  type JitsiApi,
  type JitsiParticipantInfo,
} from '@/utils/jitsiMeet'

type UseJitsiMeetOptions = {
  appointmentId: string
  displayName: string
  enabled: boolean
}

export function useJitsiMeet({ appointmentId, displayName, enabled }: UseJitsiMeetOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const apiRef = useRef<JitsiApi | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [audioMuted, setAudioMuted] = useState(false)
  const [videoMuted, setVideoMuted] = useState(false)
  const [screenSharing, setScreenSharing] = useState(false)
  const [handRaised, setHandRaised] = useState(false)
  const [participants, setParticipants] = useState<JitsiParticipantInfo[]>([])

  useEffect(() => {
    if (!enabled) return

    let cancelled = false
    let api: JitsiApi | null = null

    const syncParticipants = (instance: JitsiApi) => {
      try {
        setParticipants(instance.getParticipantsInfo() ?? [])
      } catch {
        /* ignore */
      }
    }

    ;(async () => {
      try {
        await loadJitsiExternalApi()
        if (cancelled || !containerRef.current) return

        containerRef.current.innerHTML = ''
        api = createJitsiApi({
          roomName: buildJitsiRoomName(appointmentId),
          displayName,
          parentNode: containerRef.current,
        })
        apiRef.current = api

        const onAudioMute = (payload: unknown) => {
          const muted = Boolean((payload as { muted?: boolean })?.muted)
          setAudioMuted(muted)
        }
        const onVideoMute = (payload: unknown) => {
          const muted = Boolean((payload as { muted?: boolean })?.muted)
          setVideoMuted(muted)
        }
        const onScreenShare = (payload: unknown) => {
          const on = Boolean((payload as { on?: boolean })?.on)
          setScreenSharing(on)
        }
        const onRaiseHand = (payload: unknown) => {
          const handRaisedFlag = Boolean(
            (payload as { handRaised?: boolean | number })?.handRaised,
          )
          setHandRaised(handRaisedFlag)
        }
        const onParticipantChange = () => {
          if (api) syncParticipants(api)
        }

        api.addListener('audioMuteStatusChanged', onAudioMute)
        api.addListener('videoMuteStatusChanged', onVideoMute)
        api.addListener('screenSharingStatusChanged', onScreenShare)
        api.addListener('raiseHandUpdated', onRaiseHand)
        api.addListener('participantJoined', onParticipantChange)
        api.addListener('participantLeft', onParticipantChange)
        api.addListener('videoConferenceJoined', async () => {
          if (!api) return
          try {
            setAudioMuted(await api.isAudioMuted())
            setVideoMuted(await api.isVideoMuted())
          } catch {
            /* ignore */
          }
          syncParticipants(api)
          setReady(true)
        })

        syncParticipants(api)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not start the video room.')
        }
      }
    })()

    return () => {
      cancelled = true
      setReady(false)
      apiRef.current = null
      try {
        api?.dispose()
      } catch {
        /* ignore */
      }
      if (containerRef.current) containerRef.current.innerHTML = ''
    }
  }, [appointmentId, displayName, enabled])

  const execute = (command: string, ...args: unknown[]) => {
    try {
      apiRef.current?.executeCommand(command, ...args)
    } catch {
      /* ignore when API not ready */
    }
  }

  return {
    containerRef,
    ready,
    error,
    audioMuted,
    videoMuted,
    screenSharing,
    handRaised,
    participants,
    toggleAudio: () => execute('toggleAudio'),
    toggleVideo: () => execute('toggleVideo'),
    toggleShareScreen: () => execute('toggleShareScreen'),
    toggleRaiseHand: () => execute('toggleRaiseHand'),
    toggleWhiteboard: () => execute('toggleWhiteboard'),
    toggleSettings: () => execute('toggleSettings'),
    hangup: () => execute('hangup'),
    sendReaction: (emoji: string) => execute('sendEmojiReaction', emoji),
  }
}

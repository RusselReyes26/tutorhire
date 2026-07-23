export const JITSI_DOMAIN = 'meet.jit.si'

export function buildJitsiRoomName(appointmentId: string): string {
  return `TutorHire_${appointmentId}`
}

export type JitsiParticipantInfo = {
  participantId: string
  displayName: string
  formattedDisplayName?: string
}

export type JitsiApi = {
  dispose: () => void
  executeCommand: (command: string, ...args: unknown[]) => void
  addListener: (event: string, listener: (...args: unknown[]) => void) => void
  removeListener: (event: string, listener: (...args: unknown[]) => void) => void
  getParticipantsInfo: () => JitsiParticipantInfo[]
  isAudioMuted: () => Promise<boolean>
  isVideoMuted: () => Promise<boolean>
}

type JitsiMeetExternalAPIConstructor = new (
  domain: string,
  options: Record<string, unknown>,
) => JitsiApi

declare global {
  interface Window {
    JitsiMeetExternalAPI?: JitsiMeetExternalAPIConstructor
  }
}

let loadPromise: Promise<JitsiMeetExternalAPIConstructor> | null = null

export function loadJitsiExternalApi(): Promise<JitsiMeetExternalAPIConstructor> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Jitsi is only available in the browser.'))
  }
  if (window.JitsiMeetExternalAPI) {
    return Promise.resolve(window.JitsiMeetExternalAPI)
  }
  if (loadPromise) return loadPromise

  loadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-jitsi-external-api]')
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.JitsiMeetExternalAPI) resolve(window.JitsiMeetExternalAPI)
        else reject(new Error('Jitsi External API failed to load.'))
      })
      existing.addEventListener('error', () => reject(new Error('Failed to load Jitsi script.')))
      return
    }

    const script = document.createElement('script')
    script.src = `https://${JITSI_DOMAIN}/external_api.js`
    script.async = true
    script.dataset.jitsiExternalApi = 'true'
    script.onload = () => {
      if (window.JitsiMeetExternalAPI) resolve(window.JitsiMeetExternalAPI)
      else reject(new Error('Jitsi External API failed to load.'))
    }
    script.onerror = () => reject(new Error('Failed to load Jitsi script.'))
    document.body.appendChild(script)
  })

  return loadPromise
}

export function createJitsiApi(options: {
  roomName: string
  displayName: string
  parentNode: HTMLElement
}): JitsiApi {
  const ExternalAPI = window.JitsiMeetExternalAPI
  if (!ExternalAPI) {
    throw new Error('Jitsi External API is not loaded.')
  }

  return new ExternalAPI(JITSI_DOMAIN, {
    roomName: options.roomName,
    parentNode: options.parentNode,
    width: '100%',
    height: '100%',
    userInfo: {
      displayName: options.displayName,
    },
    configOverwrite: {
      prejoinPageEnabled: false,
      prejoinConfig: { enabled: false },
      disableDeepLinking: true,
      disableInviteFunctions: true,
      enableWelcomePage: false,
      enableClosePage: false,
      hideConferenceSubject: true,
      hideConferenceTimer: true,
      disableProfile: true,
      toolbarButtons: [],
      buttonsWithNotifyClick: [],
      notifications: [],
      disabledNotifications: [
        'notify.chatMessages',
        'notify.raisedHand',
        'notify.participantJoined',
        'notify.participantLeft',
      ],
      startWithAudioMuted: false,
      startWithVideoMuted: false,
    },
    interfaceConfigOverwrite: {
      DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
      DISABLE_PRESENCE_STATUS: true,
      HIDE_INVITE_MORE_HEADER: true,
      MOBILE_APP_PROMO: false,
      SHOW_CHROME_EXTENSION_BANNER: false,
      SHOW_JITSI_WATERMARK: false,
      SHOW_BRAND_WATERMARK: false,
      SHOW_POWERED_BY: false,
      TOOLBAR_ALWAYS_VISIBLE: false,
      TOOLBAR_TIMEOUT: 1,
      TOOLBAR_BUTTONS: [],
      SETTINGS_SECTIONS: ['devices', 'language'],
      DEFAULT_BACKGROUND: '#07070a',
    },
  })
}

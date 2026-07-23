import { Icon } from '@iconify/react'
import { updateProfile } from 'firebase/auth'
import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import { SettingsSection } from '@/components/settings/SettingParts'
import { auth } from '@/services/firebase'
import { isUploadConfigured, uploadParentProfilePhoto } from '@/services/storage'
import { updateUserAccountDetails } from '@/services/users'
import { clearParticipantAvatarCache } from '@/services/participantAvatars'
import type { AppUser } from '@/types'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'
import { getInitials } from '@/utils/studentUi'

interface ParentAccountDetailsSectionProps {
  profile: AppUser
  onUpdated: () => Promise<void>
  onToast: (message: string, icon?: string) => void
}

export function ParentAccountDetailsSection({
  profile,
  onUpdated,
  onToast,
}: ParentAccountDetailsSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [displayName, setDisplayName] = useState(profile.displayName)
  const [photoURL, setPhotoURL] = useState<string | null>(profile.photoURL ?? null)
  const [savingName, setSavingName] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  useEffect(() => {
    setDisplayName(profile.displayName)
    setPhotoURL(profile.photoURL ?? null)
  }, [profile.displayName, profile.photoURL])

  const initials = getInitials(displayName || profile.displayName)
  const nameDirty = displayName.trim() !== profile.displayName.trim()

  async function handleSaveName() {
    const next = displayName.trim()
    if (!next || !nameDirty) return
    setSavingName(true)
    try {
      await updateUserAccountDetails(profile.uid, { displayName: next })
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: next })
      }
      await onUpdated()
      onToast('Display name updated', 'ph:check-circle-fill')
    } catch (err) {
      onToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setSavingName(false)
    }
  }

  async function handlePhotoSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!isUploadConfigured) {
      onToast('Photo upload is not configured yet.', 'ph:warning')
      return
    }

    setUploadingPhoto(true)
    try {
      const { url } = await uploadParentProfilePhoto(profile.uid, file)
      await updateUserAccountDetails(profile.uid, { photoURL: url })
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { photoURL: url })
      }
      clearParticipantAvatarCache(profile.uid)
      setPhotoURL(url)
      await onUpdated()
      onToast('Profile photo updated', 'ph:check-circle-fill')
    } catch (err) {
      onToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setUploadingPhoto(false)
    }
  }

  async function handleRemovePhoto() {
    if (!photoURL) return
    setUploadingPhoto(true)
    try {
      await updateUserAccountDetails(profile.uid, { photoURL: null })
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { photoURL: '' })
      }
      clearParticipantAvatarCache(profile.uid)
      setPhotoURL(null)
      await onUpdated()
      onToast('Profile photo removed', 'ph:check-circle-fill')
    } catch (err) {
      onToast(getFirebaseErrorMessage(err), 'ph:warning')
    } finally {
      setUploadingPhoto(false)
    }
  }

  return (
    <SettingsSection title="Account details" icon="ph:user-circle" iconColor="#06b6d4">
      <div className="parent-account-details">
        <div className="parent-account-details__photo">
          <div className="parent-account-details__avatar" aria-hidden>
            {photoURL ? (
              <img src={photoURL} alt="" />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <div className="parent-account-details__photo-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png"
              className="sr-only"
              onChange={handlePhotoSelected}
            />
            <button
              type="button"
              className="btn-ghost"
              style={{ height: 36 }}
              disabled={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
            >
              <Icon icon="ph:camera" width={14} />
              {uploadingPhoto ? 'Uploading…' : photoURL ? 'Change photo' : 'Upload photo'}
            </button>
            {photoURL ? (
              <button
                type="button"
                className="btn-ghost"
                style={{ height: 36 }}
                disabled={uploadingPhoto}
                onClick={() => void handleRemovePhoto()}
              >
                Remove
              </button>
            ) : null}
            <p className="parent-account-details__hint">JPG or PNG · max 10 MB</p>
          </div>
        </div>

        <div className="parent-account-details__field">
          <label className="parent-account-details__field-label" htmlFor="parent-display-name">
            <span className="parent-account-details__field-icon" aria-hidden>
              <Icon icon="ph:identification-card" width={16} style={{ color: '#8b5cf6' }} />
            </span>
            <span>
              <span className="parent-account-details__field-title">Display name</span>
              <span className="parent-account-details__field-desc">
                Shown in your parent workspace, messages, and bookings.
              </span>
            </span>
          </label>
          <div className="parent-account-details__name">
            <input
              id="parent-display-name"
              className="settings-input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={80}
              aria-label="Display name"
            />
            <button
              type="button"
              className="btn-primary"
              disabled={savingName || !nameDirty || !displayName.trim()}
              onClick={() => void handleSaveName()}
            >
              {savingName ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </SettingsSection>
  )
}

import { type ReactNode, useState } from 'react'
import { PlatformTermsAcceptanceCheckbox } from '@/components/legal/PlatformTermsAcceptanceCheckbox'
import {
  PLATFORM_TERMS_REACCEPT_BODY,
  PLATFORM_TERMS_REACCEPT_TITLE,
} from '@/constants/platformLegal'
import { useAuth } from '@/context/AuthContext'
import { acceptPlatformTerms } from '@/services/users'
import { needsPlatformTermsReaccept } from '@/utils/platformLegal'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

interface PlatformTermsReacceptGateProps {
  children: ReactNode
}

export function PlatformTermsReacceptGate({ children }: PlatformTermsReacceptGateProps) {
  const { profile, refreshProfile, logOut } = useAuth()
  const [checked, setChecked] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const blocked = needsPlatformTermsReaccept(profile)

  async function handleAccept() {
    if (!profile || !checked) {
      setError('Please accept the updated Terms and Privacy Policy to continue.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await acceptPlatformTerms(profile.uid)
      await refreshProfile()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className={blocked ? 'platform-terms-gate__content is-blocked' : 'platform-terms-gate__content'}>
        {children}
      </div>

      {blocked && profile ? (
        <div className="platform-terms-gate__overlay" role="presentation">
          <div
            className="platform-terms-gate__modal"
            role="dialog"
            aria-labelledby="platform-terms-reaccept-title"
            aria-modal="true"
          >
            <h2 id="platform-terms-reaccept-title" className="platform-terms-gate__title">
              {PLATFORM_TERMS_REACCEPT_TITLE}
            </h2>
            <p className="platform-terms-gate__body">{PLATFORM_TERMS_REACCEPT_BODY}</p>
            {profile.platformTermsVersion ? (
              <p className="platform-terms-gate__meta">
                Your last acceptance: version {profile.platformTermsVersion}
              </p>
            ) : null}
            <PlatformTermsAcceptanceCheckbox checked={checked} onChange={setChecked} />
            {error ? <p className="platform-terms-gate__error">{error}</p> : null}
            <button
              type="button"
              className="platform-terms-gate__btn"
              disabled={submitting || !checked}
              onClick={() => void handleAccept()}
            >
              {submitting ? 'Saving…' : 'Accept and continue'}
            </button>
            <button type="button" className="platform-terms-gate__logout" onClick={() => void logOut()}>
              Sign out instead
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
}

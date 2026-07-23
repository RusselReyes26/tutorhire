import { Icon } from '@iconify/react'
import { createPortal } from 'react-dom'
import { useEffect } from 'react'
import { TutorHireRobot } from '@/components/tutorial/TutorHireRobot'
import '@/styles/workplace-tutorial-modal.css'

type TutorialAction = {
  label: string
  icon?: string
  variant: 'primary' | 'secondary' | 'ghost'
  onClick: () => void
  disabled?: boolean
}

export type TutorialStepItem = {
  icon: string
  text: string
}

export interface WorkplaceTutorialModalProps {
  open: boolean
  title: string
  subtitle?: string
  eyebrow?: string
  bullets?: string[]
  steps?: TutorialStepItem[]
  variant?: 'default' | 'welcome'
  actions: TutorialAction[]
  onSkip: () => void
}

export function WorkplaceTutorialModal({
  open,
  title,
  subtitle,
  eyebrow,
  bullets = [],
  steps = [],
  variant = 'default',
  actions,
  onSkip,
}: WorkplaceTutorialModalProps) {
  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onSkip()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onSkip])

  if (!open) return null

  const isWelcome = variant === 'welcome'

  return createPortal(
    <div className="workplace-tutorial-backdrop" onClick={onSkip} role="presentation">
      <div
        className={`workplace-tutorial-modal${isWelcome ? ' workplace-tutorial-modal--welcome' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="workplace-tutorial-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="workplace-tutorial-modal__close workplace-tutorial-modal__close--floating"
          onClick={onSkip}
          aria-label="Skip tutorial"
        >
          <Icon icon="ph:x" width={18} />
        </button>

        {isWelcome ? (
          <>
            <div className="workplace-tutorial-welcome-box">
              <div className="workplace-tutorial-welcome-box__copy">
                {eyebrow ? <p className="workplace-tutorial-welcome-box__eyebrow">{eyebrow}</p> : null}
                <h2 id="workplace-tutorial-title" className="workplace-tutorial-welcome-box__title">
                  {title}
                </h2>
                {subtitle ? <p className="workplace-tutorial-welcome-box__subtitle">{subtitle}</p> : null}
              </div>
              <TutorHireRobot />
            </div>

            {steps.length > 0 ? (
              <ol className="workplace-tutorial-steps" aria-label="Getting started steps">
                {steps.map((step, index) => (
                  <li key={step.text} className="workplace-tutorial-step">
                    <span className="workplace-tutorial-step__index">{index + 1}</span>
                    <span className="workplace-tutorial-step__icon" aria-hidden>
                      <Icon icon={step.icon} width={18} />
                    </span>
                    <span className="workplace-tutorial-step__text">{step.text}</span>
                  </li>
                ))}
              </ol>
            ) : null}
          </>
        ) : (
          <div className="workplace-tutorial-modal__header">
            <div>
              <h2 id="workplace-tutorial-title" className="workplace-tutorial-modal__title">
                {title}
              </h2>
              {subtitle ? <p className="workplace-tutorial-modal__subtitle">{subtitle}</p> : null}
            </div>
          </div>
        )}

        {!isWelcome && bullets.length > 0 ? (
          <ul className="workplace-tutorial-bullets" aria-label="Highlights">
            {bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        ) : null}

        <div className="workplace-tutorial-actions">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              className={`workplace-tutorial-btn workplace-tutorial-btn--${action.variant}`}
              onClick={action.onClick}
              disabled={action.disabled}
            >
              {action.icon ? <Icon icon={action.icon} width={16} /> : null}
              {action.label}
            </button>
          ))}
        </div>

        <p className="workplace-tutorial-skip-note">
          You can replay this tutorial anytime in Settings.
        </p>
      </div>
    </div>,
    document.body,
  )
}

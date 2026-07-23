import { useState, type MouseEvent } from 'react'
import { LegalPolicyModal } from '@/components/legal/LegalPolicyModal'
import {
  SUSPENSION_BAN_REFUND_EFFECT_SUMMARY,
  SUSPENSION_BAN_REFUND_EFFECT_TITLE,
} from '@/constants/suspensionRefundObligations'

type SuspensionBanRefundEffectNoteVariant = 'callout' | 'compact' | 'inline'

interface SuspensionBanRefundEffectNoteProps {
  variant?: SuspensionBanRefundEffectNoteVariant
  className?: string
  /** When provided, parent controls the modal (e.g. SessionRulesCard). */
  onOpenClause?: (event: MouseEvent) => void
}

export function SuspensionBanRefundEffectNote({
  variant = 'callout',
  className = '',
  onOpenClause,
}: SuspensionBanRefundEffectNoteProps) {
  const [open, setOpen] = useState(false)

  function handleOpen(event: MouseEvent) {
    event.preventDefault()
    event.stopPropagation()
    if (onOpenClause) {
      onOpenClause(event)
      return
    }
    setOpen(true)
  }

  const clauseControl = (
    <button type="button" className="suspension-refund-note__link" onClick={handleOpen}>
      {variant === 'callout' ? 'Read full clause' : variant === 'compact' ? 'Full clause' : 'Read clause'}
    </button>
  )

  const ownedModal =
    onOpenClause == null ? (
      <LegalPolicyModal kind={open ? 'suspension-ban-refund' : null} onClose={() => setOpen(false)} />
    ) : null

  if (variant === 'inline') {
    return (
      <>
        <p className={`suspension-refund-note suspension-refund-note--inline ${className}`.trim()}>
          <strong>{SUSPENSION_BAN_REFUND_EFFECT_TITLE}:</strong> {SUSPENSION_BAN_REFUND_EFFECT_SUMMARY}{' '}
          {clauseControl}
        </p>
        {ownedModal}
      </>
    )
  }

  if (variant === 'compact') {
    return (
      <>
        <p className={`suspension-refund-note suspension-refund-note--compact ${className}`.trim()}>
          {SUSPENSION_BAN_REFUND_EFFECT_SUMMARY} {clauseControl}
        </p>
        {ownedModal}
      </>
    )
  }

  return (
    <>
      <div className={`policy-summary-box__callout suspension-refund-note ${className}`.trim()}>
        <p className="policy-summary-box__callout-title">{SUSPENSION_BAN_REFUND_EFFECT_TITLE}</p>
        <p className="policy-summary-box__callout-text">{SUSPENSION_BAN_REFUND_EFFECT_SUMMARY}</p>
        <button type="button" className="policy-summary-box__callout-link" onClick={handleOpen}>
          Read full clause
        </button>
      </div>
      {ownedModal}
    </>
  )
}

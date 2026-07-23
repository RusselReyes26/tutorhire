import { useState } from 'react'
import {
  PRIVACY_POLICY_TITLE,
  TERMS_OF_SERVICE_TITLE,
} from '@/constants/platformLegal'
import { LegalPolicyModal, type LegalPolicyModalKind } from '@/components/legal/LegalPolicyModal'

interface PlatformTermsAcceptanceCheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
}

export function PlatformTermsAcceptanceCheckbox({
  checked,
  onChange,
  className = '',
}: PlatformTermsAcceptanceCheckboxProps) {
  const [openPolicy, setOpenPolicy] = useState<LegalPolicyModalKind | null>(null)

  return (
    <>
      <label className={`flex items-start gap-3 text-sm ${className}`.trim()}>
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          required
        />
        <span style={{ color: 'var(--text-secondary, #475569)', lineHeight: 1.55 }}>
          I have read and agree to the{' '}
          <button
            type="button"
            className="font-medium text-brand-600 hover:underline"
            onClick={(e) => {
              e.preventDefault()
              setOpenPolicy('terms')
            }}
          >
            {TERMS_OF_SERVICE_TITLE}
          </button>{' '}
          and{' '}
          <button
            type="button"
            className="font-medium text-brand-600 hover:underline"
            onClick={(e) => {
              e.preventDefault()
              setOpenPolicy('privacy')
            }}
          >
            {PRIVACY_POLICY_TITLE}
          </button>
          .
        </span>
      </label>

      <LegalPolicyModal kind={openPolicy} onClose={() => setOpenPolicy(null)} />
    </>
  )
}

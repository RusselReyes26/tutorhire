import {
  ROSARIO_ADDRESS_LINE_HINT,
  ROSARIO_ADDRESS_LINE_LABEL,
  ROSARIO_ADDRESS_LINE_PLACEHOLDER,
  ROSARIO_MUNICIPALITY,
  sortBarangaysForSelect,
} from '@/constants/rosarioLocation'

interface RosarioAddressFieldsProps {
  barangay: string
  addressLine: string
  onBarangayChange: (value: string) => void
  onAddressLineChange: (value: string) => void
  disabled?: boolean
  required?: boolean
  barangayId?: string
  addressLineId?: string
  labelClass?: string
  inputClass?: string
  selectClass?: string
  textareaClass?: string
  hintClass?: string
  addressLineLabel?: string
  addressLinePlaceholder?: string
  addressLineHint?: string
  /** When set, only these barangays appear in the dropdown (e.g. tutor service area). */
  barangayOptions?: string[]
}

export function RosarioAddressFields({
  barangay,
  addressLine,
  onBarangayChange,
  onAddressLineChange,
  disabled = false,
  required = false,
  barangayId = 'rosario-barangay',
  addressLineId = 'rosario-address-line',
  labelClass = 'block text-sm font-medium mb-1',
  inputClass = 'w-full rounded-lg border px-3 py-2 text-sm',
  selectClass = inputClass,
  textareaClass = inputClass,
  hintClass = 'text-xs text-slate-500 mt-1',
  addressLineLabel = ROSARIO_ADDRESS_LINE_LABEL,
  addressLinePlaceholder = ROSARIO_ADDRESS_LINE_PLACEHOLDER,
  addressLineHint = ROSARIO_ADDRESS_LINE_HINT,
  barangayOptions,
}: RosarioAddressFieldsProps) {
  const barangaySelectOptions = barangayOptions?.length
    ? sortBarangaysForSelect(barangayOptions)
    : sortBarangaysForSelect()

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="rosario-municipality" className={labelClass}>
          Municipality
        </label>
        <input
          id="rosario-municipality"
          type="text"
          value={ROSARIO_MUNICIPALITY}
          readOnly
          disabled
          className={inputClass}
          style={{ opacity: 0.85 }}
        />
      </div>

      <div>
        <label htmlFor={barangayId} className={labelClass}>
          Barangay{required ? ' *' : ''}
        </label>
        <select
          id={barangayId}
          value={barangay}
          required={required}
          disabled={disabled}
          onChange={(e) => onBarangayChange(e.target.value)}
          className={selectClass}
        >
          <option value="">Select barangay</option>
          {barangaySelectOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={addressLineId} className={labelClass}>
          {addressLineLabel}
          {required ? ' *' : ''}
        </label>
        <textarea
          id={addressLineId}
          rows={2}
          value={addressLine}
          required={required}
          disabled={disabled}
          onChange={(e) => onAddressLineChange(e.target.value)}
          placeholder={addressLinePlaceholder}
          className={textareaClass}
        />
        <p className={hintClass}>{addressLineHint}</p>
      </div>
    </div>
  )
}

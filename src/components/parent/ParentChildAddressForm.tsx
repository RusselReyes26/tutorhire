import { Icon } from '@iconify/react'
import { useEffect, useState } from 'react'
import { RosarioAddressFields } from '@/components/location/RosarioAddressFields'
import { getStudentProfile, saveStudentRosarioAddress } from '@/services/students'
import { getFirebaseErrorMessage } from '@/utils/firebaseErrors'

interface ParentChildAddressFormProps {
  studentId: string
  studentName: string
  onSaved?: () => void
}

export function ParentChildAddressForm({
  studentId,
  studentName,
  onSaved,
}: ParentChildAddressFormProps) {
  const [open, setOpen] = useState(false)
  const [barangay, setBarangay] = useState('')
  const [addressLine, setAddressLine] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    setOpen(false)
    setLoading(true)
    setError('')
    setMessage('')
    getStudentProfile(studentId)
      .then((profile) => {
        if (!cancelled) {
          setBarangay(profile?.barangay ?? '')
          setAddressLine(profile?.addressLine ?? '')
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getFirebaseErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [studentId])

  async function handleSave() {
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await saveStudentRosarioAddress(studentId, barangay, addressLine)
      setMessage('Address saved for future home-based bookings.')
      onSaved?.()
    } catch (err) {
      setError(getFirebaseErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const hasAddress = Boolean(barangay.trim() || addressLine.trim())

  return (
    <div className={`parent-child-address-panel${open ? ' is-open' : ''}`}>
      <div className="parent-child-address-head">
        <Icon icon="ph:map-pin-fill" width={16} style={{ color: '#06b6d4' }} />
        <div className="parent-child-address-head-copy">
          <div className="parent-child-address-title">{studentName}&apos;s Rosario address</div>
          <div className="parent-child-address-desc">
            {open
              ? 'Used for home-based bookings and shared with tutors after deposit payment.'
              : hasAddress
                ? 'Address on file — view to review or update.'
                : 'Hidden until you need it for home-based bookings.'}
          </div>
        </div>
        <button
          type="button"
          className="btn-ghost parent-child-address-toggle"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <Icon icon={open ? 'ph:caret-up' : 'ph:eye'} width={14} />
          {open ? 'Hide' : 'View'}
        </button>
      </div>

      {open ? (
        <>
          <RosarioAddressFields
            barangay={barangay}
            addressLine={addressLine}
            onBarangayChange={setBarangay}
            onAddressLineChange={setAddressLine}
            disabled={loading || saving}
            required
            labelClass="parent-child-address-label"
            inputClass="parent-child-address-input"
            selectClass="parent-child-address-input"
            textareaClass="parent-child-address-input"
            hintClass="parent-child-address-hint"
            barangayId={`child-barangay-${studentId}`}
            addressLineId={`child-address-line-${studentId}`}
          />

          {error && <p className="parent-child-address-error">{error}</p>}
          {message && <p className="parent-child-address-success">{message}</p>}

          <button
            type="button"
            className="btn-ghost"
            style={{ marginTop: 10, fontSize: 12 }}
            disabled={saving || loading}
            onClick={() => void handleSave()}
          >
            <Icon
              icon={saving ? 'ph:spinner' : 'ph:floppy-disk'}
              width={14}
              className={saving ? 'spin' : ''}
            />
            {saving ? 'Saving...' : 'Save address'}
          </button>
        </>
      ) : null}
    </div>
  )
}

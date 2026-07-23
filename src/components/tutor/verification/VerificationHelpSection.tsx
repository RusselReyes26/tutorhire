import { useState } from 'react'
import { SubmitSupportTicketModal } from '@/components/reports/SubmitSupportTicketModal'
import { VerificationHelpCard } from '@/components/tutor/verification/TutorVerificationShared'
import { SUPPORT_TICKET_SUCCESS_MESSAGE } from '@/constants/supportTickets'
import { useTutorShell } from '@/context/TutorShellContext'

const VERIFICATION_TICKET_PLACEHOLDER =
  'Describe your verification question — documents, review status, payment proof, or other application issues...'

export function VerificationHelpSection() {
  const { showToast } = useTutorShell()
  const [ticketOpen, setTicketOpen] = useState(false)

  return (
    <>
      <VerificationHelpCard onClick={() => setTicketOpen(true)} />
      <SubmitSupportTicketModal
        open={ticketOpen}
        onClose={() => setTicketOpen(false)}
        initialCategory="other"
        descriptionPlaceholder={VERIFICATION_TICKET_PLACEHOLDER}
        onSubmitted={() => showToast(SUPPORT_TICKET_SUCCESS_MESSAGE, 'ph:ticket-fill')}
      />
    </>
  )
}

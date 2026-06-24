import { defineSecret } from 'firebase-functions/params'
import { logger } from 'firebase-functions'

export const resendApiKey = defineSecret('RESEND_API_KEY')

const DEFAULT_FROM = 'TutorHire <notifications@tutorhire.ph>'

export async function sendOptionalEmail(input: {
  to: string
  subject: string
  html: string
}): Promise<boolean> {
  let apiKey: string | undefined
  try {
    apiKey = resendApiKey.value()
  } catch {
    apiKey = process.env.RESEND_API_KEY
  }

  if (!apiKey?.trim()) {
    return false
  }

  const to = input.to.trim().toLowerCase()
  if (!to) return false

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM?.trim() || DEFAULT_FROM,
        to: [to],
        subject: input.subject,
        html: input.html,
      }),
    })

    if (!response.ok) {
      const body = await response.text()
      logger.warn('Resend email failed', { status: response.status, body })
      return false
    }

    return true
  } catch (error) {
    logger.warn('Resend email error', error)
    return false
  }
}

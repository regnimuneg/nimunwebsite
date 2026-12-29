import type { NextApiRequest, NextApiResponse } from 'next'
import { EMPTY_PAYMENT_FIELDS, MAX_FILES, normalizePhone, validatePaymentFields, type PaymentFields } from '@/lib/ic27Payment'
import { IS_PREVIEW, callPaymentWebhook, isRateLimited, readPaymentStatus } from '@/lib/server/payment'

export const maxDuration = 60

const GENERIC_ERROR = 'Something went wrong while sending your confirmation. Please try again.'
// payment.tsx loads the new wave's amounts when it sees this code
const WAVE_CHANGED = { ok: false, error: 'WAVE_CHANGED' }

// Stop Google Sheets from reading an answer as a formula
const plainText = (value: string) => (/^[=+\-@\t\r]/.test(value) ? `'${value}` : value)

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' })

  const { fields: rawFields, nationalIdFile, proofFiles, wave: shownWave, amount: shownAmount, hp, date } = req.body ?? {}

  // Hidden checkbox only bots tick. Text is ignored: pages opened before it became a checkbox still
  // send a text field, which browsers autofilled for real delegates.
  if (hp === true) return res.status(400).json({ ok: false, error: GENERIC_ERROR })
  if (isRateLimited(req, 'submit', 20)) {
    return res.status(429).json({ ok: false, error: 'Too many attempts. Please wait a few minutes and try again.' })
  }

  const fields: PaymentFields = { ...EMPTY_PAYMENT_FIELDS }
  ;(Object.keys(fields) as (keyof PaymentFields)[]).forEach((key) => {
    const value = rawFields?.[key]
    if (typeof value === 'string') fields[key] = value.trim().slice(0, 200)
  })
  if (Object.keys(validatePaymentFields(fields)).length > 0) {
    return res.status(400).json({ ok: false, error: 'Some answers are missing or not valid. Please check the form.' })
  }
  const isFileId = (value: unknown) => typeof value === 'string' && value !== ''
  const hasProofs = Array.isArray(proofFiles) && proofFiles.length > 0 && proofFiles.length <= MAX_FILES.proof
  if (!isFileId(nationalIdFile) || !hasProofs || !proofFiles.every(isFileId)) {
    return res.status(400).json({ ok: false, error: 'Please upload your National ID and proof of payment.' })
  }

  try {
    if (IS_PREVIEW) {
      const status = await readPaymentStatus(date)
      if (status.state !== 'open' || status.wave.name !== shownWave) return res.status(409).json(WAVE_CHANGED)
      return res.status(200).json({ ok: true })
    }

    // The script only saves it if this is still the current wave and its price
    const data = await callPaymentWebhook({
      action: 'submit',
      wave: String(shownWave ?? ''),
      nationalIdFile,
      // The older script only knows a single receipt
      proofFile: proofFiles.length === 1 ? proofFiles[0] : proofFiles,
      answers: {
        'First Name': plainText(fields.firstName),
        'Last Name': plainText(fields.lastName),
        'Phone Number': normalizePhone(fields.phone),
        'Email Address': plainText(fields.email.toLowerCase()),
        Council: fields.council,
        'Payment Method': fields.paymentMethod,
        'Payment Option': fields.paymentOption,
        'Amount (EGP)': Number(shownAmount) || 0,
      },
    })

    if (data.ok) return res.status(200).json({ ok: true })
    // The wave closed, its last seat was just taken or its price was changed
    if (data.error === 'WAVE_FULL') return res.status(409).json(WAVE_CHANGED)
    if (data.error === 'DUPLICATE') {
      return res.status(400).json({
        ok: false,
        error: 'A payment confirmation with this email address or phone number has already been sent.',
      })
    }
    throw new Error(data.error || 'Unknown webhook error')
  } catch (error) {
    console.error('Payment submission error:', error)
    return res.status(502).json({ ok: false, error: GENERIC_ERROR })
  }
}

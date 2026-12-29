// Server-only helpers for the IC'27 payment API routes.
import type { NextApiRequest } from 'next'
import type { PaymentStatusResponse, PaymentWave } from '@/lib/ic27Payment'
import { PAYMENTS_OPEN_ON, getPaymentStatus } from '@/lib/ic27Waves'

const WEBHOOK_URL = process.env.PAYMENT_WEBHOOK_URL

// With `npm run dev` and no webhook set, the page can be tried out without saving anything:
// open /payment?date=2027-01-05 to see it as it will look on that day.
export const IS_PREVIEW = process.env.NODE_ENV === 'development' && !WEBHOOK_URL

type WebhookResult = { ok?: boolean; error?: string; [key: string]: unknown }

export async function callPaymentWebhook(payload?: Record<string, unknown>): Promise<WebhookResult> {
  if (!WEBHOOK_URL) throw new Error('PAYMENT_WEBHOOK_URL is not configured')
  const response = payload
    ? await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    : await fetch(`${WEBHOOK_URL}?t=${Date.now()}`, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Payment webhook returned status ${response.status}`)
  return response.json()
}

const isWave = (value: unknown): value is PaymentWave => {
  const wave = value as Partial<PaymentWave> | null | undefined
  return (
    typeof wave?.name === 'string' &&
    typeof wave.fullPayment === 'number' &&
    typeof wave.deposit === 'number' &&
    typeof wave.deadline === 'string' &&
    Array.isArray(wave.refunds) &&
    Array.isArray(wave.policyImages)
  )
}

const previewStatus = (previewDate: unknown): PaymentStatusResponse => {
  const date = typeof previewDate === 'string' ? new Date(`${previewDate}T12:00:00+02:00`) : new Date()
  const status = getPaymentStatus(0, Number.isNaN(date.getTime()) ? new Date() : date)
  if (status.state === 'soon') return { state: 'soon', opensOn: PAYMENTS_OPEN_ON }
  if (status.state === 'closed') return { state: status.reason }
  const { name, fullPayment, deposit, deadline, refunds, policyImage } = status.wave
  return {
    state: 'open',
    wave: { name, fullPayment, deposit, deadline, refunds, policyImages: [policyImage] },
    termsImages: [],
  }
}

/**
 * The current wave, as worked out by the payments script from its spreadsheet. Throws when the
 * script can't be reached or has a mistake in its settings: guessing could show a wrong price.
 */
export async function readPaymentStatus(previewDate?: unknown): Promise<PaymentStatusResponse> {
  if (IS_PREVIEW) return previewStatus(previewDate)

  const data = await callPaymentWebhook()
  if (!data.ok) throw new Error(data.error || 'Payment webhook sent no status')
  if (data.state === 'full' || data.state === 'ended') return { state: data.state }
  if (data.state === 'soon' && typeof data.opensOn === 'string') return { state: 'soon', opensOn: data.opensOn }
  if (data.state === 'open' && isWave(data.wave)) {
    return { state: 'open', wave: data.wave, termsImages: Array.isArray(data.termsImages) ? data.termsImages : [] }
  }
  throw new Error('The payments script is an older version. Deploy the one in GOOGLE_SHEETS_PAYMENTS_SETUP.md')
}

// Best-effort limit: serverless instances don't share memory. Kept loose because many
// delegates can share one address on university Wi-Fi or mobile data.
const WINDOW_MS = 10 * 60 * 1000
const hits = new Map<string, number[]>()

export function isRateLimited(req: NextApiRequest, bucket: string, max: number): boolean {
  const forwarded = req.headers['x-forwarded-for']
  const ip = String(forwarded ?? '').split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown'
  const key = `${bucket}:${ip}`
  const now = Date.now()
  if (hits.size > 5000) hits.clear()
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS)
  if (recent.length < max) recent.push(now)
  else {
    hits.set(key, recent)
    return true
  }
  hits.set(key, recent)
  return false
}

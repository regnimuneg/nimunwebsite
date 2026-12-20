// Server-only helpers for the IC'27 payment API routes.
import type { NextApiRequest } from 'next'
import { getPaymentStatus, type PaymentStatus } from '@/lib/ic27Waves'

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

/**
 * Current wave from today's date and the seats recorded in the sheet. Throws when the sheet
 * can't be read: guessing could show delegates the price of a wave that is already full.
 */
export async function readPaymentStatus(previewDate?: unknown): Promise<PaymentStatus> {
  if (IS_PREVIEW) {
    const date = typeof previewDate === 'string' ? new Date(`${previewDate}T12:00:00+02:00`) : new Date()
    return getPaymentStatus({}, Number.isNaN(date.getTime()) ? new Date() : date)
  }

  // No need to ask the sheet before opening day or after the last deadline
  const byDate = getPaymentStatus({})
  if (byDate.state !== 'open') return byDate

  const data = await callPaymentWebhook()
  if (!data.ok || !data.seatsTaken || typeof data.seatsTaken !== 'object') {
    throw new Error(data.error || 'Payment webhook sent no seat counts')
  }
  return getPaymentStatus(data.seatsTaken as Record<string, number>)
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

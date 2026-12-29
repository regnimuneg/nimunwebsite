import type { NextApiRequest, NextApiResponse } from 'next'
import { APPLICATIONS_CLOSED, APPLICATIONS_CLOSED_REASON, getSeatLimit } from '@/lib/ic27Waves'
import { getAlwaysRequiredAnswerKeys, getApplyAnswerKeys, getUnavailableCouncils } from '@/components/apply/ic27ApplyForm'

// Server-only secret. NEXT_PUBLIC_APPLY_WEBHOOK is the old name, still read as a fallback.
const WEBHOOK_URL = process.env.APPLY_WEBHOOK_URL || process.env.NEXT_PUBLIC_APPLY_WEBHOOK

export const maxDuration = 60

const ALLOWED_KEYS = new Set(getApplyAnswerKeys())
const REQUIRED_KEYS = getAlwaysRequiredAnswerKeys()
const MAX_VALUE_LENGTH = 2000
// Anyone faster than this filled the form with a script
const MIN_FILL_MS = 4000

const GENERIC_ERROR = 'Something went wrong while submitting your application. Please try again.'

// Best-effort rate limit. Serverless instances don't share memory, so this only
// slows down bursts that hit the same instance.
const RATE_LIMIT_MAX = 5
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000
const submissionsByIp = new Map<string, number[]>()

function clientIp(req: NextApiRequest): string {
  const forwarded = req.headers['x-forwarded-for']
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim()
  return first || req.socket?.remoteAddress || 'unknown'
}

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (submissionsByIp.get(ip) ?? []).filter((time) => now - time < RATE_LIMIT_WINDOW_MS)
  if (recent.length >= RATE_LIMIT_MAX) {
    submissionsByIp.set(ip, recent)
    return true
  }
  recent.push(now)
  submissionsByIp.set(ip, recent)

  // Keep the map from growing forever
  if (submissionsByIp.size > 5000) {
    submissionsByIp.forEach((times, key) => {
      if (!times.some((time) => now - time < RATE_LIMIT_WINDOW_MS)) submissionsByIp.delete(key)
    })
  }
  return false
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype
}

// Stop Google Sheets from reading an answer as a formula. Phone numbers like
// "+20 100 123 4567" are left alone.
function neutralizeFormula(value: string): string {
  if (/^\+[\d\s]+$/.test(value)) return value
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
}

function cleanValue(value: unknown): string {
  const text = Array.isArray(value) ? value.map((item) => String(item ?? '')).join(', ') : String(value ?? '')
  return neutralizeFormula(text.slice(0, MAX_VALUE_LENGTH))
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  if (APPLICATIONS_CLOSED) {
    return res.status(403).json({ ok: false, error: APPLICATIONS_CLOSED_REASON })
  }

  if (!WEBHOOK_URL) {
    console.error('Apply webhook URL not configured')
    return res.status(500).json({ ok: false, error: GENERIC_ERROR })
  }

  const body: unknown = req.body
  if (!isPlainObject(body)) {
    return res.status(400).json({ ok: false, error: 'Invalid submission' })
  }

  const { source, answers, sessionWave, hp, elapsedMs } = body

  // Bots: a filled hidden field or an impossibly fast form get a fake success
  if (typeof hp === 'string' && hp.trim() !== '') {
    return res.status(200).json({ ok: true })
  }
  if (typeof elapsedMs !== 'number' || !Number.isFinite(elapsedMs) || elapsedMs < MIN_FILL_MS) {
    return res.status(200).json({ ok: true })
  }

  if (isRateLimited(clientIp(req))) {
    return res.status(429).json({
      ok: false,
      error: 'You have sent several applications in a short time. Please wait a few minutes and try again.',
    })
  }

  if (source !== undefined && typeof source !== 'string') {
    return res.status(400).json({ ok: false, error: 'Invalid submission' })
  }
  if (sessionWave !== undefined && sessionWave !== null && typeof sessionWave !== 'string') {
    return res.status(400).json({ ok: false, error: 'Invalid submission' })
  }
  if (!isPlainObject(answers)) {
    return res.status(400).json({ ok: false, error: 'Invalid submission' })
  }

  const unknownKeys = Object.keys(answers).filter((key) => !ALLOWED_KEYS.has(key))
  if (unknownKeys.length > 0) {
    console.warn('Apply submission with unknown keys:', unknownKeys.slice(0, 10))
    return res.status(400).json({ ok: false, error: 'Invalid submission' })
  }

  const cleanAnswers: Record<string, string> = {}
  Object.entries(answers).forEach(([key, value]) => {
    cleanAnswers[key] = cleanValue(value)
  })

  const missing = REQUIRED_KEYS.filter((key) => !cleanAnswers[key]?.trim())
  if (missing.length > 0) {
    return res.status(400).json({ ok: false, error: `Please fill in: ${missing.join(', ')}` })
  }

  // Also catches applicants who opened the form before a council was closed
  if (getUnavailableCouncils(cleanAnswers).length > 0) {
    return res.status(400).json({
      ok: false,
      error: 'A council you chose is closed for applications. Please reload the form and choose another council.',
    })
  }

  try {
    // Check current count before submitting to enforce the seat limit
    try {
      const statusResponse = await fetch(`${WEBHOOK_URL}?t=${Date.now()}`, {
        method: 'GET',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      })
      if (statusResponse.ok) {
        const data = await statusResponse.json()
        if (data && typeof data.totalCount === 'number' && data.totalCount >= getSeatLimit()) {
          return res.status(400).json({
            ok: false,
            error: 'Applications have closed as we have reached the maximum limit of responses. Thank you for your interest!'
          })
        }
      }
    } catch (err) {
      console.error('Error pre-checking submission count limit:', err)
    }

    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        source: 'website',
        answers: cleanAnswers,
        sessionWave: typeof sessionWave === 'string' ? sessionWave.slice(0, 100) : sessionWave,
      }),
    })

    const data = await response.json().catch(() => ({} as any))
    const webhookError = typeof data?.error === 'string' ? data.error : ''

    if (!response.ok || data?.ok === false) {
      console.error('Apply webhook error:', response.status, webhookError || 'no error text')

      // Messages the applicant needs to see as they are
      if (webhookError.toLowerCase().includes('already been submitted')) {
        return res.status(400).json({ ok: false, error: webhookError })
      }
      // apply.tsx reloads the form with the new prices when it sees this code
      const waveErrorText = [webhookError, data?.message, data?.data?.message]
        .filter((value): value is string => typeof value === 'string')
        .join(' ')
      const waveFromMessage = waveErrorText.match(
        /(?:currently\s+in|(?:we are|we're)\s+in|current(?:ly)?\s+wave(?:\s+is)?|active\s+wave(?:\s+is)?)\s*[:=-]?\s*(wave\s*\d+|waitlist)/i
      )?.[1]
      const expectedWave = [
        data?.expectedWave,
        data?.currentWave,
        data?.activeWave,
        data?.data?.expectedWave,
        data?.data?.currentWave,
        data?.data?.activeWave,
        waveFromMessage,
      ].find((value) => typeof value === 'string' && value.trim())
      const waveMismatch =
        webhookError.trim().toUpperCase() === 'WAVE_MISMATCH' ||
        (typeof sessionWave === 'string' &&
          typeof expectedWave === 'string' &&
          sessionWave.trim().replace(/\s+/g, '').toLowerCase() !== expectedWave.trim().replace(/\s+/g, '').toLowerCase()) ||
        (/\bwave\b/i.test(waveErrorText) && /\b(over|closed|ended|mismatch|full)\b/i.test(waveErrorText))
      if (waveMismatch) {
        return res.status(400).json({
          ok: false,
          error: 'WAVE_MISMATCH',
          data: { expectedWave },
        })
      }
      return res.status(response.ok ? 400 : 502).json({ ok: false, error: GENERIC_ERROR })
    }

    return res.status(200).json({ ok: true })
  } catch (error) {
    console.error('Webhook submission error:', error)
    return res.status(500).json({ ok: false, error: GENERIC_ERROR })
  }
}

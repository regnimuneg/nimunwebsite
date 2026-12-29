import type { NextApiRequest, NextApiResponse } from 'next'
import {
  APPLICATIONS_CLOSED,
  APPLICATIONS_CLOSED_REASON,
  getActiveWave,
  getSeatLimit,
  getWaveByName,
  waveStatusFields,
} from '@/lib/ic27Waves'

// Server-only secret. NEXT_PUBLIC_APPLY_WEBHOOK is the old name, still read as a fallback.
const WEBHOOK_URL = process.env.APPLY_WEBHOOK_URL || process.env.NEXT_PUBLIC_APPLY_WEBHOOK

export const maxDuration = 60

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  // Set Cache-Control headers to prevent Next.js, Vercel, and browsers from caching this response
  res.setHeader(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0'
  )
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('Expires', '0')

  if (APPLICATIONS_CLOSED) {
    return res.status(200).json({
      ok: true,
      isOpen: false,
      activeWave: 'Closed',
      reason: APPLICATIONS_CLOSED_REASON,
    })
  }

  // IC'27 waves: pricing and policy image come from src/lib/ic27Waves.ts
  const wave = getActiveWave()
  if (!wave) {
    return res.status(200).json({
      ok: true,
      isOpen: false,
      activeWave: 'Closed',
      reason: APPLICATIONS_CLOSED_REASON,
    })
  }
  const waveFields = waveStatusFields(wave)

  // If webhook URL is missing, use the current wave without a seat count
  if (!WEBHOOK_URL) {
    const defaultIsOpen = process.env.NEXT_PUBLIC_FORM_IS_OPEN !== 'false'
    return res.status(200).json({
      ok: true,
      isOpen: defaultIsOpen,
      ...waveFields,
      limit: 250,
      totalCount: 0,
      source: 'env-fallback'
    })
  }

  try {
    // Append a unique timestamp to bypass any Google Apps Script proxy caching
    const response = await fetch(`${WEBHOOK_URL}?t=${Date.now()}`, {
      method: 'GET',
      headers: {
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    })

    if (!response.ok) {
      throw new Error(`Google Webhook returned status ${response.status}`)
    }

    const data = await response.json()

    if (data && data.ok) {
      const totalCount = typeof data.totalCount === 'number' ? data.totalCount : 0
      const isLimitReached = totalCount >= getSeatLimit()
      const webhookWave = typeof data.activeWave === 'string' ? getWaveByName(data.activeWave) : undefined
      const activeWaveFields = webhookWave ? waveStatusFields(webhookWave) : waveFields
      const isOpen = data.isOpen !== false && !isLimitReached && process.env.NEXT_PUBLIC_FORM_IS_OPEN !== 'false'

      return res.status(200).json({
        ok: true,
        isOpen,
        ...activeWaveFields,
        limit: getSeatLimit(),
        totalCount,
        reason: isLimitReached ? 'Applications have closed as we have reached the maximum limit of responses. Thank you for your interest!' : undefined
      })
    } else {
      throw new Error(data.error || 'Invalid response from Google Webhook')
    }
  } catch (error) {
    console.error('Error fetching form status from webhook:', error)

    // Fall back to the current wave without a seat count in case of downtime
    const defaultIsOpen = process.env.NEXT_PUBLIC_FORM_IS_OPEN !== 'false'
    return res.status(200).json({
      ok: false,
      isOpen: defaultIsOpen,
      ...waveFields,
      limit: getSeatLimit(),
      totalCount: 0,
      source: 'local-fallback',
    })
  }
}

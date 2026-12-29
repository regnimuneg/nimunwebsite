import type { NextApiRequest, NextApiResponse } from 'next'
import type { PaymentStatusResponse } from '@/lib/ic27Payment'
import { readPaymentStatus } from '@/lib/server/payment'

export const maxDuration = 60

export default async function handler(req: NextApiRequest, res: NextApiResponse<PaymentStatusResponse | { error: string }>) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  res.setHeader('Cache-Control', 'no-store, max-age=0')

  try {
    const status = await readPaymentStatus(req.query.date)
    if (status.state === 'soon') return res.status(200).json({ state: 'soon' })
    if (status.state === 'closed') return res.status(200).json({ state: status.reason })
    const { name, fullPayment, deposit, deadline } = status.wave
    return res.status(200).json({ state: 'open', wave: { name, fullPayment, deposit, deadline } })
  } catch (error) {
    console.error('Error reading payment status:', error)
    return res.status(200).json({ state: 'unavailable' })
  }
}

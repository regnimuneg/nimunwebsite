import type { NextApiRequest, NextApiResponse } from 'next'
import { MAX_PDF_MB } from '@/lib/ic27Payment'
import { getPaymentStatus } from '@/lib/ic27Waves'
import { IS_PREVIEW, callPaymentWebhook, isRateLimited } from '@/lib/server/payment'

// Saves one file (National ID or proof of payment) to the private payments folder and answers
// with its Drive id. The file's link is never sent to the browser.

export const maxDuration = 60
export const config = { api: { bodyParser: { sizeLimit: '4.5mb' } } }

const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'application/pdf': 'pdf' }
// First bytes of a JPEG and of "%PDF", in base64
const SIGNATURES: Record<string, string> = { 'image/jpeg': '/9j/', 'application/pdf': 'JVBER' }
const LABELS: Record<string, string> = { nationalId: 'National ID', proof: 'Payment proof' }

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' })
  if (!IS_PREVIEW && getPaymentStatus({}).state !== 'open') {
    return res.status(403).json({ ok: false, error: 'Payments are not open right now.' })
  }
  if (isRateLimited(req, 'upload', 40)) {
    return res.status(429).json({ ok: false, error: 'Too many uploads. Please wait a few minutes and try again.' })
  }

  const { kind, name, fileType, fileContent } = req.body ?? {}
  const label = typeof kind === 'string' && Object.hasOwn(LABELS, kind) ? LABELS[kind] : undefined
  const extension = typeof fileType === 'string' && Object.hasOwn(EXTENSIONS, fileType) ? EXTENSIONS[fileType] : undefined
  if (!label || !extension || typeof name !== 'string' || typeof fileContent !== 'string') {
    return res.status(400).json({ ok: false, error: 'Invalid file' })
  }
  if (!fileContent.startsWith(SIGNATURES[fileType]!)) {
    return res.status(400).json({ ok: false, error: 'Only images or PDF files are allowed' })
  }
  if ((fileContent.length * 3) / 4 > MAX_PDF_MB * 1024 * 1024 + 2) {
    return res.status(413).json({ ok: false, error: `File is too large (max ${MAX_PDF_MB} MB)` })
  }

  if (IS_PREVIEW) return res.status(200).json({ ok: true, fileId: `preview-${kind}` })

  const person = name.replace(/[\\/:*?"<>|\x00-\x1f]/g, '').trim().slice(0, 80) || 'Delegate'
  try {
    const data = await callPaymentWebhook({
      action: 'upload',
      fileName: `${person} - ${label}.${extension}`,
      fileType,
      fileContent,
    })
    if (!data.ok || typeof data.fileId !== 'string') throw new Error(data.error || 'No file id')
    return res.status(200).json({ ok: true, fileId: data.fileId })
  } catch (error) {
    console.error('Payment upload error:', error)
    return res.status(502).json({ ok: false, error: 'Upload failed. Please try again.' })
  }
}

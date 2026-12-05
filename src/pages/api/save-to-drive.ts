import type { NextApiRequest, NextApiResponse } from 'next'

// This API route sends the file URL to Apps Script which handles the Drive upload
// The actual Drive upload is handled in Apps Script for simplicity and security
// Server-only secret. NEXT_PUBLIC_DRIVE_WEBHOOK_URL is the old name, still read as a fallback.
const DRIVE_WEBHOOK_URL = process.env.DRIVE_WEBHOOK_URL || process.env.NEXT_PUBLIC_DRIVE_WEBHOOK_URL

// Only the merch store uploads files now (payment proofs). The IC'27 apply form has no uploads.
const ALLOWED_FOLDER_KEYS = ['merch_instapay_proofs', 'merch_telda_proofs']
const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
// Vercel caps request bodies at 4.5 MB, so keep the file itself under 4 MB
const MAX_FILE_BYTES = 4 * 1024 * 1024

export const maxDuration = 60

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '4.5mb',
    },
  },
}

// Keep a plain file name: no folders, no odd characters
function sanitizeFileName(name: string): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, '')
    .replace(/\.{2,}/g, '.')
    .trim()
    .slice(0, 120)
  return cleaned || `upload_${Date.now()}`
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (process.env.MERCH_STORE_OPEN !== 'true') {
    return res.status(403).json({ ok: false, error: 'The merch store is closed.' })
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  if (!DRIVE_WEBHOOK_URL) {
    console.error('Drive webhook URL not configured')
    return res.status(500).json({ ok: false, error: 'Upload is not available right now' })
  }

  try {
    const { fileContent, fileName, fileType, folderKey, fieldTitle } = req.body ?? {}

    if (typeof fileContent !== 'string' || typeof fileName !== 'string' || typeof folderKey !== 'string' || !fileContent || !fileName) {
      return res.status(400).json({ ok: false, error: 'Missing fileContent, fileName, or folderKey' })
    }

    if (!ALLOWED_FOLDER_KEYS.includes(folderKey)) {
      return res.status(400).json({ ok: false, error: 'Invalid upload folder' })
    }

    if (typeof fileType !== 'string' || !ALLOWED_FILE_TYPES.includes(fileType)) {
      return res.status(400).json({ ok: false, error: 'Only JPEG, PNG, WebP or PDF files are allowed' })
    }

    // fileContent may be a data URL; size the base64 part only
    const base64Part = fileContent.includes(',') ? fileContent.slice(fileContent.indexOf(',') + 1) : fileContent
    const approxBytes = Math.floor((base64Part.length * 3) / 4)
    if (approxBytes > MAX_FILE_BYTES) {
      return res.status(413).json({ ok: false, error: 'File is too large (max 4 MB)' })
    }

    const safeFileName = sanitizeFileName(fileName)
    console.log('Attempting to save to Drive:', { fileName: safeFileName, fileType })

    // Send file info and base64 content to Apps Script webhook which will save directly to Drive
    const response = await fetch(DRIVE_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fileContent,
        fileName: safeFileName,
        fileType,
        folderKey,
        fieldTitle: typeof fieldTitle === 'string' ? fieldTitle.slice(0, 120) : undefined,
      }),
    })

    const responseText = await response.text()
    console.log('Drive webhook response status:', response.status)

    if (!response.ok) {
      console.error('Drive webhook error:', response.status, responseText.substring(0, 500))
      return res.status(502).json({ ok: false, error: 'Drive save failed' })
    }

    let responseData
    try {
      responseData = JSON.parse(responseText)
    } catch {
      responseData = { ok: true, message: responseText }
    }

    if (responseData?.ok === false) {
      console.error('Drive webhook returned an error:', responseData.error)
      return res.status(400).json({ ok: false, error: 'Drive save failed' })
    }

    return res.status(200).json(responseData)
  } catch (error) {
    console.error('Drive webhook error:', error)
    return res.status(500).json({ ok: false, error: 'Upload failed. Please try again.' })
  }
}

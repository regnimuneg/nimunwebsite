// IC'27 payment confirmation form: choices and checks shared by the page (src/pages/payment.tsx)
// and its API routes. Prices, seats, dates and policy images come from the payments spreadsheet,
// see GOOGLE_SHEETS_PAYMENTS_SETUP.md.

export const PAYMENT_COUNCILS = ['PRESS', 'UNHCR', 'ITU', 'UNSC']
export const PAYMENT_METHODS = ['Telda', 'Instapay']
export const PAYMENT_OPTIONS = ['Full Payment', 'Deposit']

export type PaymentFields = {
  firstName: string
  lastName: string
  phone: string
  email: string
  council: string
  paymentMethod: string
  paymentOption: string
}

export const EMPTY_PAYMENT_FIELDS: PaymentFields = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  council: '',
  paymentMethod: '',
  paymentOption: '',
}

export type PaymentFileKind = 'nationalId' | 'proof'

// Someone who pays the difference after a wave change uploads both receipts
export const MAX_FILES: Record<PaymentFileKind, number> = { nationalId: 1, proof: 5 }

export const MAX_FILE_MB = 10
// Photos are shrunk in the browser before upload, PDFs can't be. Vercel rejects requests over
// 4.5 MB and a file grows by a third on the way, so a PDF has to stay under this.
export const MAX_PDF_MB = 3

/** The wave people pay for now. Dates are dd/mm/yyyy, images are links. */
export type PaymentWave = {
  name: string
  fullPayment: number
  deposit: number
  deadline: string
  refunds: { percent: number; until: string }[]
  policyImages: string[]
}

/** What /api/payment-status answers. */
export type PaymentStatusResponse =
  | { state: 'soon'; opensOn: string }
  | { state: 'full' | 'ended' | 'unavailable' }
  | { state: 'open'; wave: PaymentWave; termsImages: string[] }

export const paymentAmount = (wave: PaymentWave, option: string) => (option === 'Deposit' ? wave.deposit : wave.fullPayment)

// name@domain.tld: no spaces, commas or doubled dots, and a real-looking ending such as .com or .edu.eg
export const EMAIL_PATTERN = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/

/**
 * The phone number as it is saved, or '' when it isn't a real mobile number.
 * Egyptian mobiles (010, 011, 012, 015) come out as 01XXXXXXXXX, also when typed with +20 or 0020,
 * so the repeated-number check sees one form. Numbers from abroad keep their country code: +XXXXXXXX.
 * Spaces, dashes, dots and brackets are ignored.
 */
export const normalizePhone = (raw: string) => {
  const typed = raw.trim().replace(/[\s().-]/g, '')
  const digits = typed.replace(/^(\+|00)/, '')
  const international = digits !== typed
  if (!/^\d+$/.test(digits)) return ''

  const egyptian = international ? (digits.startsWith('20') ? `0${digits.slice(2)}` : '') : digits
  if (/^01[0125]\d{8}$/.test(egyptian)) return egyptian
  if (international && !digits.startsWith('20') && /^[1-9]\d{7,14}$/.test(digits)) return `+${digits}`
  return ''
}

/** Error message per field; empty when everything is filled in correctly. */
export const validatePaymentFields = (fields: PaymentFields) => {
  const errors: Partial<Record<keyof PaymentFields, string>> = {}
  const oneOf = (key: keyof PaymentFields, choices: string[]) => {
    if (!choices.includes(fields[key])) errors[key] = 'Please choose one'
  }

  if (!fields.firstName.trim()) errors.firstName = 'This field is required'
  if (!fields.lastName.trim()) errors.lastName = 'This field is required'
  if (!normalizePhone(fields.phone)) errors.phone = 'Enter a correct mobile number, like 01012345678 (or +44 7400 123456 from abroad)'
  if (!EMAIL_PATTERN.test(fields.email.trim())) errors.email = 'Enter a correct email address, like name@example.com'
  oneOf('council', PAYMENT_COUNCILS)
  oneOf('paymentMethod', PAYMENT_METHODS)
  oneOf('paymentOption', PAYMENT_OPTIONS)
  return errors
}

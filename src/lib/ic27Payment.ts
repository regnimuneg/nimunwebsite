// IC'27 payment confirmation form: choices and checks shared by the page (src/pages/payment.tsx)
// and its API routes. Prices, seats and dates live in src/lib/ic27Waves.ts.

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

export const MAX_FILE_MB = 10
// Photos are shrunk in the browser before upload, PDFs can't be. Vercel rejects requests over
// 4.5 MB and a file grows by a third on the way, so a PDF has to stay under this.
export const MAX_PDF_MB = 3

/** What /api/payment-status answers. */
export type PaymentStatusResponse =
  | { state: 'soon' | 'full' | 'ended' | 'unavailable' }
  | { state: 'open'; wave: { name: string; fullPayment: number; deposit: number; deadline: string } }

/** Error message per field; empty when everything is filled in correctly. */
export const validatePaymentFields = (fields: PaymentFields) => {
  const errors: Partial<Record<keyof PaymentFields, string>> = {}
  const oneOf = (key: keyof PaymentFields, choices: string[]) => {
    if (!choices.includes(fields[key])) errors[key] = 'Please choose one'
  }

  if (!fields.firstName.trim()) errors.firstName = 'This field is required'
  if (!fields.lastName.trim()) errors.lastName = 'This field is required'
  if (!/^\d{11}$/.test(fields.phone.trim())) errors.phone = 'Enter a valid phone number'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) errors.email = 'Enter a valid email address'
  oneOf('council', PAYMENT_COUNCILS)
  oneOf('paymentMethod', PAYMENT_METHODS)
  oneOf('paymentOption', PAYMENT_OPTIONS)
  return errors
}

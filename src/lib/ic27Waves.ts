// IC'27 delegate payment waves, taken from the "IC'27 payment policy" Google Sheet.
// The policy images/PDFs still show older, lower prices; the numbers below are the right ones.
// Payments open 29 December 2026; the wave dates are in January 2027. A deadline day is inclusive (it closes at the end of that day, Cairo time).
// The payment page (/payment) moves to the next wave by itself when a deadline passes or a
// wave's seats are taken, see getPaymentStatus below.
// The application form (/apply) goes by date only. To force a wave there, set
// NEXT_PUBLIC_ACTIVE_WAVE to "Wave 1" ... "Wave 4" or "Waitlist".

export type RefundStep = {
  percent: number
  until: string // last day (inclusive), dd/mm/yyyy
}

export type Ic27Wave = {
  name: string
  fullPayment: number
  deposit: number
  seats: number
  deadline: string // dd/mm/yyyy
  refunds: RefundStep[]
  noRefundsFrom: string // dd/mm/yyyy
  policyImage: string
}

const DOCS = '/image/png/IC27-form-docs'

export const APPLICATIONS_CLOSED = true
export const APPLICATIONS_CLOSED_REASON = "IC'27 delegate registration has closed. Thank you for your interest!"

export const IC27_TERMS_IMAGE = `${DOCS}/Terms%20and%20Conditions.png`

export const IC27_PAYMENT_METHODS = {
  telda: '@nimuneg',
  instapay: 'alykabbani5@instapay',
  instapayUrl: 'https://ipn.eg/S/alykabbani5/instapay/58GZjc',
}

export const IC27_WAVES: Ic27Wave[] = [
  {
    name: 'Wave 1',
    fullPayment: 1100,
    deposit: 550,
    seats: 15,
    deadline: '03/01/2027',
    refunds: [{ percent: 25, until: '05/01/2027' }],
    noRefundsFrom: '06/01/2027',
    policyImage: `${DOCS}/Wave%201.png`,
  },
  {
    name: 'Wave 2',
    fullPayment: 1300,
    deposit: 650,
    seats: 25,
    deadline: '08/01/2027',
    refunds: [
      { percent: 75, until: '09/01/2027' },
      { percent: 50, until: '11/01/2027' },
      { percent: 25, until: '13/01/2027' },
    ],
    noRefundsFrom: '14/01/2027',
    policyImage: `${DOCS}/Wave%202.png`,
  },
  {
    name: 'Wave 3',
    fullPayment: 1400,
    deposit: 750,
    seats: 20,
    deadline: '15/01/2027',
    refunds: [
      { percent: 75, until: '16/01/2027' },
      { percent: 50, until: '18/01/2027' },
      { percent: 25, until: '20/01/2027' },
    ],
    noRefundsFrom: '21/01/2027',
    policyImage: `${DOCS}/Wave%203.png`,
  },
  {
    name: 'Wave 4',
    fullPayment: 1600,
    deposit: 800,
    seats: 40,
    deadline: '20/01/2027',
    refunds: [{ percent: 25, until: '21/01/2027' }],
    noRefundsFrom: '22/01/2027',
    policyImage: `${DOCS}/Wave%204.png`,
  },
]

// The waitlist has no policy of its own yet, so it uses the last wave's prices.
const WAITLIST_PRICING_WAVE: Ic27Wave = IC27_WAVES[IC27_WAVES.length - 1]!

/** The first wave, used as the form's default before the status API answers. */
export const FIRST_WAVE: Ic27Wave = IC27_WAVES[0]!

/** First day the payment page accepts submissions, dd/mm/yyyy (from midnight, Cairo time). */
export const PAYMENTS_OPEN_ON = '29/12/2026'

const parseDate = (ddmmyyyy: string): [number, number, number] => {
  const [dd = 1, mm = 1, yyyy = 2027] = ddmmyyyy.split('/').map(Number)
  return [dd, mm, yyyy]
}

/** End of a dd/mm/yyyy day in Cairo (UTC+2), as a timestamp. */
const endOfDayCairo = (ddmmyyyy: string) => {
  const [dd, mm, yyyy] = parseDate(ddmmyyyy)
  return Date.UTC(yyyy, mm - 1, dd, 23, 59, 59) - 2 * 60 * 60 * 1000
}

const startOfDayCairo = (ddmmyyyy: string) => endOfDayCairo(ddmmyyyy) + 1000 - 24 * 60 * 60 * 1000

/** "03/01/2027" -> "3 January 2027" */
export const formatWaveDate = (ddmmyyyy: string) => {
  const [dd, mm, yyyy] = parseDate(ddmmyyyy)
  const month = new Date(Date.UTC(yyyy, mm - 1, 1)).toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })
  return `${dd} ${month} ${yyyy}`
}

export const getWaveByName = (name: string): Ic27Wave | undefined => {
  if (name === 'Waitlist') return { ...WAITLIST_PRICING_WAVE, name: 'Waitlist' }
  const normalize = (value: string) => value.replace(/\s+/g, '').toLowerCase()
  return IC27_WAVES.find((wave) => normalize(wave.name) === normalize(name))
}

/** The wave whose deadline hasn't passed yet, or null once every wave has closed. */
export const getWaveForDate = (now: Date = new Date()): Ic27Wave | null =>
  IC27_WAVES.find((wave) => now.getTime() <= endOfDayCairo(wave.deadline)) ?? null

/** Wave forced by NEXT_PUBLIC_ACTIVE_WAVE, otherwise the wave for today's date. */
export const getActiveWave = (now: Date = new Date()): Ic27Wave | null => {
  const forced = process.env.NEXT_PUBLIC_ACTIVE_WAVE
  if (forced) {
    const wave = getWaveByName(forced)
    if (wave) return wave
  }
  return getWaveForDate(now)
}

/** Shape the /api/apply-status response uses for the active wave. */
export const waveStatusFields = (wave: Ic27Wave) => ({
  activeWave: wave.name,
  amounts: [String(wave.deposit), String(wave.fullPayment)],
  policyImage: wave.policyImage,
})

/** Max responses before the form closes. IC'27 has no seat limit, so the form only closes
 *  on a count if APPLY_SEAT_LIMIT is set on the server. */
export const getSeatLimit = (): number => {
  const parsed = Number(process.env.APPLY_SEAT_LIMIT)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : Number.POSITIVE_INFINITY
}

export type PaymentStatus =
  | { state: 'soon' }
  | { state: 'open'; wave: Ic27Wave; seatLimit: number }
  | { state: 'closed'; reason: 'full' | 'ended' }

/**
 * The wave delegates pay for right now: the first one whose deadline hasn't passed and that
 * still has seats. A wave that sells out early hands over to the next one straight away, and
 * seats a wave didn't sell carry over to the next one. `seatsTaken` counts the payments of all
 * waves together; `seatLimit` is the total at which the current wave is full.
 */
export const getPaymentStatus = (seatsTaken: number, now: Date = new Date()): PaymentStatus => {
  if (now.getTime() < startOfDayCairo(PAYMENTS_OPEN_ON)) return { state: 'soon' }

  let seatLimit = 0
  let allEnded = true
  for (const wave of IC27_WAVES) {
    seatLimit += wave.seats
    if (now.getTime() > endOfDayCairo(wave.deadline)) continue
    allEnded = false
    if (seatsTaken < seatLimit) return { state: 'open', wave, seatLimit }
  }
  return { state: 'closed', reason: allEnded ? 'ended' : 'full' }
}

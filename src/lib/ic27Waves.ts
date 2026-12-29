// IC'27 delegate payment waves, taken from the IC'27 Payment Policy PDFs (waves 1-4).
// Dates are in January 2027 and a deadline day is inclusive (it closes at the end of that day, Cairo time).
// To force a wave (e.g. when a wave's seats fill up early), set NEXT_PUBLIC_ACTIVE_WAVE to
// "Wave 1" ... "Wave 4" or "Waitlist".

export type RefundStep = {
  percent: number
  until: string // last day (inclusive), dd/mm/yyyy
}

export type Ic27Wave = {
  name: string
  fullPayment: number
  deposit: number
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
}

export const IC27_WAVES: Ic27Wave[] = [
  {
    name: 'Wave 1',
    fullPayment: 1000,
    deposit: 500,
    deadline: '03/01/2027',
    refunds: [{ percent: 25, until: '05/01/2027' }],
    noRefundsFrom: '06/01/2027',
    policyImage: `${DOCS}/Wave%201.png`,
  },
  {
    name: 'Wave 2',
    fullPayment: 1200,
    deposit: 600,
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
    fullPayment: 1300,
    deposit: 700,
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
    fullPayment: 1500,
    deposit: 800,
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

const parseDate = (ddmmyyyy: string): [number, number, number] => {
  const [dd = 1, mm = 1, yyyy = 2027] = ddmmyyyy.split('/').map(Number)
  return [dd, mm, yyyy]
}

/** End of a dd/mm/yyyy day in Cairo (UTC+2), as a timestamp. */
const endOfDayCairo = (ddmmyyyy: string) => {
  const [dd, mm, yyyy] = parseDate(ddmmyyyy)
  return Date.UTC(yyyy, mm - 1, dd, 23, 59, 59) - 2 * 60 * 60 * 1000
}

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

// IC'27 page content (src/pages/IC27.tsx).
//
// Anything set to TBA is a PLACEHOLDER: the real information hasn't been
// provided yet. Replace the value here and the page updates everywhere it is used.
// Search this file for "PLACEHOLDER" to find everything still missing.

import { IC27_WAVES, formatWaveDate } from '@/lib/ic27Waves'

export const TBA = 'TO BE ANNOUNCED'

export interface IC27Detail {
  label: string
  value: string
}

const lastWave = IC27_WAVES[IC27_WAVES.length - 1]

export const ic27Details: IC27Detail[] = [
  { label: 'DATES', value: TBA }, // PLACEHOLDER: e.g. '12 – 15 FEBRUARY 2027'
  { label: 'VENUE', value: TBA }, // PLACEHOLDER: venue name
  { label: 'CITY', value: TBA }, // PLACEHOLDER: e.g. 'CAIRO, EGYPT'
  {
    label: 'REGISTRATION CLOSES',
    // Last payment wave deadline, from src/lib/ic27Waves.ts
    value: lastWave ? formatWaveDate(lastWave.deadline).toUpperCase() : TBA,
  },
]

export interface IC27Council {
  number: string
  /** Short mark shown large on the card */
  mark: string
  /** Name as shown in the card heading */
  name: string
  /** Word of the name shown in blue */
  highlight?: string
  fullName: string
  /** Council emblem in brand blue, shown on the card instead of the outlined mark */
  logo?: string
  topic: string
  chairs: string
  studyGuideUrl?: string
}

export const ic27Councils: IC27Council[] = [
  {
    number: '01',
    mark: 'PRESS',
    name: 'PRESS',
    fullName: 'Press Corps',
    logo: "/image/png/IC'27/councils/press.png",
    topic: TBA, // PLACEHOLDER
    chairs: TBA, // PLACEHOLDER
  },
  {
    number: '02',
    mark: 'UNHCR',
    name: 'UNHCR',
    fullName: 'United Nations High Commissioner for Refugees',
    logo: "/image/png/IC'27/councils/unhcr.png",
    topic: TBA, // PLACEHOLDER
    chairs: TBA, // PLACEHOLDER
  },
  {
    number: '03',
    mark: 'ITU',
    name: 'ITU',
    fullName: 'International Telecommunication Union',
    logo: "/image/png/IC'27/councils/itu.png",
    topic: TBA, // PLACEHOLDER
    chairs: TBA, // PLACEHOLDER
  },
  {
    number: '04',
    mark: 'SC',
    name: 'SECURITY COUNCIL',
    highlight: 'COUNCIL',
    fullName: 'United Nations Security Council',
    logo: "/image/png/IC'27/councils/security-council.png",
    topic: TBA, // PLACEHOLDER
    chairs: TBA, // PLACEHOLDER
  },
]

// International delegate packages (prices in USD)
export interface IC27PackageCard {
  room: string
  price: string
  note: string
  perDelegate?: string
  benefits: string[]
}

const GOLD_BENEFITS = ['Accommodation', 'Conference', 'Transportation', 'Outings']
const SILVER_BENEFITS = ['Accommodation', 'Conference', 'Transportation']

export const ic27Packages: { tab: string; cards: IC27PackageCard[] }[] = [
  {
    tab: 'SILVER',
    cards: [
      { room: 'SINGLE ROOM', price: '$450', note: 'PER DELEGATE', benefits: SILVER_BENEFITS },
      { room: 'DOUBLE ROOM', price: '$760', perDelegate: '$380 PER DELEGATE', note: 'PER ROOM', benefits: SILVER_BENEFITS },
      { room: 'TRIPLE ROOM', price: '$1,199', perDelegate: '$399.67 PER DELEGATE', note: 'PER ROOM', benefits: SILVER_BENEFITS },
    ],
  },
  {
    tab: 'GOLD',
    cards: [
      { room: 'SINGLE ROOM', price: '$565', note: 'PER DELEGATE', benefits: GOLD_BENEFITS },
      { room: 'DOUBLE ROOM', price: '$999', perDelegate: '$499.50 PER DELEGATE', note: 'PER ROOM', benefits: GOLD_BENEFITS },
      { room: 'TRIPLE ROOM', price: '$1,499', perDelegate: '$499.67 PER DELEGATE', note: 'PER ROOM', benefits: GOLD_BENEFITS },
    ],
  },
  {
    tab: 'GROUP OF 4',
    cards: [{ room: 'GROUP OF 4', price: '$1,899', perDelegate: '$474.75 PER DELEGATE', note: 'PER GROUP', benefits: GOLD_BENEFITS }],
  },
  {
    tab: 'GROUP OF 8',
    cards: [{ room: 'GROUP OF 8', price: '$3,699', perDelegate: '$462.38 PER DELEGATE', note: 'PER GROUP', benefits: GOLD_BENEFITS }],
  },
  {
    tab: 'GROUP OF 8 + SUPERVISOR',
    cards: [
      { room: 'GROUP OF 8 + SUPERVISOR', price: '$4,099', perDelegate: '$512.38 PER DELEGATE', note: 'PER GROUP', benefits: GOLD_BENEFITS },
    ],
  },
]

const FAQ_PENDING =
  'Details coming soon. In the meantime, email nimun.nu@gmail.com and our team will help.'

export interface IC27Faq {
  question: string
  answer: string
}

export const ic27Faqs: IC27Faq[] = [
  { question: 'Who can apply?', answer: FAQ_PENDING }, // PLACEHOLDER
  { question: 'Do you provide visa invitation letters?', answer: FAQ_PENDING }, // PLACEHOLDER
  { question: 'Is airport pickup included?', answer: FAQ_PENDING }, // PLACEHOLDER
  { question: 'What do the "Outings" in the Gold and group packages include?', answer: FAQ_PENDING }, // PLACEHOLDER
  {
    question: 'How do I pay, and what is the refund policy?',
    answer:
      'Local delegates pay by Instapay or Telda in one of four waves. Each wave has its own price, deposit and refund schedule, and the application form shows the one that is open. Payment details for international delegates are coming soon.',
  }, // PLACEHOLDER: add international payment details
  { question: 'How are council and country assignments made?', answer: FAQ_PENDING }, // PLACEHOLDER
]

export const ic27Contact = {
  email: 'nimun.nu@gmail.com',
  phone: '+20 12 26243491',
  phoneHref: 'tel:+201226243491',
  address: '26th of July Axis, Juhayna Square, Nile University',
  instagram: 'https://www.instagram.com/nimuneg/',
  linkedin: 'https://www.linkedin.com/company/nile-international-model-united-nations/',
  facebook: 'https://www.facebook.com/NIMUNeg/',
}

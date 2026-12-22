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

export interface IC27Chair {
  name: string
  /** e.g. 'CHAIR' or 'CO-CHAIR' */
  role: string
  /** Portrait under public/, e.g. "/image/png/IC'27/councils/chairs/name.jpg" */
  photo?: string
}

export interface IC27Photo {
  src: string
  alt: string
}

/**
 * One council: its card on the IC'27 page and its own page at /IC27/<slug>.
 * An empty topics, chairs or photos list hides that section on the live site.
 * In `npm run dev` the page shows a dashed box there instead, as a reminder.
 */
export interface IC27Council {
  slug: string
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
  /** Same text as the /apply form */
  description: string
  /** Three words shown under the description */
  keywords: string[]
  /** e.g. 'BEGINNER', 'INTERMEDIATE' or 'ADVANCED' */
  level?: string
  topics: string[]
  chairs: IC27Chair[]
  photos: IC27Photo[]
  studyGuideUrl?: string
}

export const ic27Councils: IC27Council[] = [
  {
    slug: 'press',
    number: '01',
    mark: 'PRESS',
    name: 'PRESS',
    fullName: 'Press Corps',
    logo: "/image/png/IC'27/councils/press.png",
    description:
      'The Press Committee serves as the voice and lens of NIMUN. It holds the responsibility of documenting and covering every session, debate, and crisis through timely reporting on social media platforms and creative storytelling. Members of Press act as journalists, covering the conference from multiple perspectives while ensuring accuracy and professionalism through interviews, social media posts and more. Press is the committee that highlights the importance of diplomacy and captures the atmosphere of NIMUN for all delegates.',
    keywords: ['REPORT', 'CAPTURE', 'WRITE'],
    level: undefined, // PLACEHOLDER
    topics: [], // PLACEHOLDER
    chairs: [], // PLACEHOLDER
    photos: [], // PLACEHOLDER
    studyGuideUrl: undefined, // PLACEHOLDER
  },
  {
    slug: 'unhcr',
    number: '02',
    mark: 'UNHCR',
    name: 'UNHCR',
    fullName: 'United Nations High Commissioner for Refugees',
    logo: "/image/png/IC'27/councils/unhcr.png",
    description:
      'UNHCR protects and supports people forced to flee conflict, persecution, or disaster. Delegates work on life-saving aid and long-term solutions such as safe return, resettlement, and integration.',
    keywords: ['AID', 'SHELTER', 'DIGNITY'],
    level: undefined, // PLACEHOLDER
    topics: [], // PLACEHOLDER
    chairs: [], // PLACEHOLDER
    photos: [], // PLACEHOLDER
    studyGuideUrl: undefined, // PLACEHOLDER
  },
  {
    slug: 'itu',
    number: '03',
    mark: 'ITU',
    name: 'ITU',
    fullName: 'International Telecommunication Union',
    logo: "/image/png/IC'27/councils/itu.png",
    description:
      'The ITU is the UN agency for information and communication technologies. Delegates debate how the world connects: digital access, cybersecurity, emerging technologies, and the global rules that govern them.',
    keywords: ['ACCESS', 'CYBERSECURITY', 'TECHNOLOGY'],
    level: undefined, // PLACEHOLDER
    topics: [], // PLACEHOLDER
    chairs: [], // PLACEHOLDER
    photos: [], // PLACEHOLDER
    studyGuideUrl: undefined, // PLACEHOLDER
  },
  {
    slug: 'security-council',
    number: '04',
    mark: 'SC',
    name: 'SECURITY COUNCIL',
    highlight: 'COUNCIL',
    fullName: 'United Nations Security Council',
    logo: "/image/png/IC'27/councils/security-council.png",
    description:
      'The Security Council holds primary responsibility for maintaining international peace and security. Delegates respond to conflicts and threats with decisive measures such as sanctions, peacekeeping operations, and binding resolutions.',
    keywords: ['PEACE', 'SECURITY', 'GLOBAL'],
    level: undefined, // PLACEHOLDER
    topics: [], // PLACEHOLDER
    chairs: [], // PLACEHOLDER
    photos: [], // PLACEHOLDER
    studyGuideUrl: undefined, // PLACEHOLDER
  },
]

// International delegates apply through this Google Form ("IC8 International Delegates", reg.nimun.eg)
export const IC27_INTERNATIONAL_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSeLLLEC_GZcV7e_N2BbJDcDvSSy_cQ3PcM-aoIOpUEi-cRlCg/viewform'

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

export interface IC27Faq {
  question: string
  answer: string
}

export const ic27Faqs: IC27Faq[] = [
  {
    question: 'Who can apply?',
    answer:
      "IC'27 is open to university students, from Egypt and abroad. No previous MUN experience is needed. Apply through the form on our Apply page, then you'll be invited to a short interview.",
  },
  {
    question: 'Do you provide visa invitation letters?',
    answer:
      'Yes. Once your package is confirmed, we send an official invitation letter to support your visa application.',
  },
  {
    question: 'Is airport pickup included?',
    answer:
      'Yes. All international packages include transportation, including pickup from and drop off at Cairo International Airport.',
  },
  {
    question: 'Do I need MUN experience?',
    answer: 'No, first-timers are welcome, and we run 3 training sessions before the conference.',
  },
  {
    question: 'Do I get a certificate?',
    answer: 'Yes, every delegate receives a participation certificate, and awards are given in each council.',
  },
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

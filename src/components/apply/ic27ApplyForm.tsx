// IC'27 application form content: the questions, branching between sections,
// and the helpers that walk them. The page UI lives in src/pages/apply.tsx.
import { IC27_PAYMENT_METHODS, IC27_TERMS_IMAGE, FIRST_WAVE } from '@/lib/ic27Waves'

export type QuestionType =
  | 'TEXT'
  | 'PARAGRAPH_TEXT'
  | 'DATE'
  | 'MULTIPLE_CHOICE'
  | 'FILE_UPLOAD'
  | 'GRID'
  | 'IMAGE'

export type Option = {
  text: string
  branchesTo?: string
}

export type Question = {
  title: string
  type: QuestionType
  isRequired: boolean
  options?: Option[]
  rows?: string[]
  columns?: string[]
  imageSrc?: string
  imageAlt?: string
  driveFolderKey?: string
  allowOther?: boolean
}

export type Section = {
  sectionTitle: string
  sectionDescription: React.ReactNode
  nextAction: 'CONTINUE' | 'SUBMIT'
  branchesTo?: string
  questions: Question[]
}

export type FileUploadState = {
  file: File | null
  url: string
  uploading: boolean
  progress?: number
}

export const FORM_TITLE = "IC'27 Delegate Application"

export const FORM_DESCRIPTION = `Hello Everybody!
IC'27 is almost Here!

Apply now as a delegate!
In this form, you'll find all the information needed for the Conference Councils.
Please select your preferences (1st and 2nd) according to the council you feel will suit you best.

NIMUN Delegate Package Includes:
- 4 days of intensive training sessions
- Opening Ceremony and Performance Day
- 3 full days of conference sessions
- Entry to the Closing Ceremony
- Dinners throughout the event
- Breakfast provided on all conference days
- Giveaways!`

export const SECTIONS: Section[] = [
  {
    sectionTitle: 'Start / Section 1',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [
      { title: 'First Name', type: 'TEXT', isRequired: true },
      { title: 'Last Name', type: 'TEXT', isRequired: true },
      {
        title: 'Gender',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: 'Male', branchesTo: 'Next Section' },
          { text: 'Female', branchesTo: 'Next Section' },
        ],
      },
      { title: 'Date of Birth', type: 'DATE', isRequired: false },
      { title: 'Phone Number', type: 'TEXT', isRequired: true },
      { title: 'Email Address', type: 'TEXT', isRequired: true },
      {
        title: "Please Upload your National ID\n(If you don't have one, please upload your Birth Certificate)",
        type: 'FILE_UPLOAD',
        isRequired: true,
        driveFolderKey: 'delegate_national_id',
      },
      { title: 'Guardian personal Name ', type: 'TEXT', isRequired: true },
      {
        title: "Guardian's Relation ",
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: 'Mother', branchesTo: 'Next Section' },
          { text: 'Father', branchesTo: 'Next Section' },
        ],
        allowOther: true,
      },
      { title: 'Guardian Phone Number', type: 'TEXT', isRequired: true },
      { title: "Guardian's National ID", type: 'FILE_UPLOAD', isRequired: true, driveFolderKey: 'guardian_national_id' },
      { title: 'School Name', type: 'TEXT', isRequired: true },
      {
        title: 'Education Type',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: 'IGCSE', branchesTo: 'Next Section' },
          { text: 'American', branchesTo: 'Next Section' },
          { text: 'IB', branchesTo: 'Next Section' },
          { text: 'National', branchesTo: 'Next Section' },
        ],
        allowOther: true,
      },
      {
        title: 'Grade Year',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: '8', branchesTo: 'Next Section' },
          { text: '9', branchesTo: 'Next Section' },
          { text: '10', branchesTo: 'Next Section' },
          { text: '11', branchesTo: 'Next Section' },
          { text: '12', branchesTo: 'Next Section' },
        ],
      },
      {
        title: 'Your Age',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: '13', branchesTo: 'Next Section' },
          { text: '14', branchesTo: 'Next Section' },
          { text: '15', branchesTo: 'Next Section' },
          { text: '+16', branchesTo: 'Next Section' },
        ],
      },
    ],
  },
  {
    sectionTitle: 'MUN Experience',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [
      {
        title: 'Do you have past MUN experience?',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: 'Yes', branchesTo: 'GO_TO_PAGE: Has MUN Experience' },
          { text: 'No', branchesTo: 'GO_TO_PAGE: Conference Timeline' },
        ],
      },
    ],
  },
  {
    sectionTitle: 'Has MUN Experience',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [{ title: 'Briefly State your experience', type: 'PARAGRAPH_TEXT', isRequired: true }],
  },
  {
    sectionTitle: 'Conference Timeline',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [
      { title: '', type: 'IMAGE', isRequired: false, imageSrc: "/image/png/JNIMUN%2726/Form%20Docs/JNIMUN%2726%20Timeline_page-0001.jpg", imageAlt: 'Timeline Page 1' },
      { title: '', type: 'IMAGE', isRequired: false, imageSrc: "/image/png/JNIMUN%2726/Form%20Docs/JNIMUN%2726%20Timeline_page-0002.jpg", imageAlt: 'Timeline Page 2' },
      { title: '', type: 'IMAGE', isRequired: false, imageSrc: "/image/png/JNIMUN%2726/Form%20Docs/JNIMUN%2726%20Timeline_page-0003.jpg", imageAlt: 'Timeline Page 3' },
    ],
  },
  {
    sectionTitle: 'Councils',
    sectionDescription:
      'Councils description:\n\nAdvanced:\n\n- United Nations Security Council (UNSC): The UNSC focuses on maintaining international peace and security, addressing urgent global conflicts and threats through decisive measures like economic sanctions and peacekeeping operations.\n\n- Crisis Committee: This specialized, fast-paced committee simulates a rapidly evolving emergency in real time, where delegates must respond to live updates, shifting alliances, and unexpected intelligence by issuing directives that take immediate effect.\n\nIntermediate:\n\n- United Nations Office on Drugs and Crime (UNODC): UNODC tackles global challenges related to illicit drug trafficking, transnational organized crime, corruption, and terrorism through international legal cooperation and policy framework development.\n\n- International Maritime Organization (IMO): The IMO regulates global shipping by establishing international standards for ship safety, security, and environmental protection to prevent marine pollution and ensure sustainable maritime transport.\n\nBeginner:\n\n- United Nations High Commissioner for Refugees (UNHCR): UNHCR focuses on protecting and supporting people forced to flee conflict, persecution, or disaster, working to provide life-saving aid and secure long-term solutions like resettlement and integration.',
    nextAction: 'CONTINUE',
    questions: [
      {
        title: 'Council Preferences',
        type: 'GRID',
        isRequired: true,
        rows: ['1st Preference', '2nd Preference'],
        columns: [
          'Crisis Committee (Advanced)',
          'International Maritime Organization (IMO) (Intermediate)',
          'United Nations High Commissioner for Refugees (UNHCR) (Beginner)',
        ],
      },
    ],
  },
  {
    sectionTitle: 'Health conditions or allergies',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [
      {
        title: 'Do you have any Allergies/Health Conditions we should be aware of?',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: 'Yes', branchesTo: 'GO_TO_PAGE: Health & Allergies' },
          { text: 'No', branchesTo: 'GO_TO_PAGE: Transportation' },
        ],
      },
    ],
  },
  {
    sectionTitle: 'Health & Allergies',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [{ title: 'Please state them', type: 'TEXT', isRequired: true }],
  },
  {
    sectionTitle: 'Transportation',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [
      {
        title: 'Do you need transportation?',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: 'Yes', branchesTo: 'GO_TO_PAGE: Transportation Routes' },
          { text: 'No', branchesTo: 'GO_TO_PAGE: Fees policy' },
        ],
      },
    ],
  },
  {
    sectionTitle: 'Transportation Routes',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [
      {
        title: "What's your nearest Pickup location?",
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: '6th of October', branchesTo: 'Next Section' },
          { text: 'Sheikh Zayed', branchesTo: 'Next Section' },
          { text: 'Feisal', branchesTo: 'Next Section' },
          { text: 'Maadi', branchesTo: 'Next Section' },
          { text: '5th Settlement', branchesTo: 'Next Section' },
        ],
      },
    ],
  },
  {
    sectionTitle: 'Fees policy',
    sectionDescription: 'Kindly follow our payment policy and choose the payment method that suits you best. ',
    nextAction: 'CONTINUE',
    questions: [
      { title: '', type: 'IMAGE', isRequired: false, imageSrc: FIRST_WAVE.policyImage, imageAlt: 'Fees policy' },
      { title: 'Terms and Conditions', type: 'IMAGE', isRequired: false, imageSrc: IC27_TERMS_IMAGE, imageAlt: 'Terms and Conditions' },
      {
        title: 'Amount Paid',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: String(FIRST_WAVE.deposit), branchesTo: 'Next Section' },
          { text: String(FIRST_WAVE.fullPayment), branchesTo: 'Next Section' },
        ],
      },
      {
        title: 'Choose your Payment Method',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: 'Telda', branchesTo: 'GO_TO_PAGE: Telda' },
          { text: 'Instapay', branchesTo: 'GO_TO_PAGE: Instapay' },
        ],
      },
    ],
  },
  {
    sectionTitle: 'Telda',
    sectionDescription: `Please send the payment to the Telda account: ${IC27_PAYMENT_METHODS.telda}`,
    nextAction: 'SUBMIT',
    questions: [
      { title: 'Please upload proof of Payment', type: 'FILE_UPLOAD', isRequired: true, driveFolderKey: 'telda_payment_proofs' },
    ],
  },
  {
    sectionTitle: 'Instapay',
    sectionDescription: (
      <>
        Please send the payment via InstaPay to:
        <br />
        <strong>{IC27_PAYMENT_METHODS.instapay}</strong>
      </>
    ),
    nextAction: 'SUBMIT',
    questions: [
      { title: 'Please upload proof of Payment ', type: 'FILE_UPLOAD', isRequired: true, driveFolderKey: 'instapay_payment_proofs' },
    ],
  },
]

export const allImagesToPreload: string[] = []
SECTIONS.forEach((section) => {
  section.questions.forEach((question) => {
    if (question.type === 'IMAGE' && question.imageSrc) {
      allImagesToPreload.push(question.imageSrc)
    }
  })
})

const sectionIndexByTitle = SECTIONS.reduce<Record<string, number>>((acc, section, index) => {
  acc[section.sectionTitle] = index
  return acc
}, {})

// Titles shown to applicants. The section titles above stay as they are because
// they're used for branching and answer keys.
const STEP_LABELS: Record<string, string> = {
  'Start / Section 1': 'Your details',
  'MUN Experience': 'MUN experience',
  'Has MUN Experience': 'Your MUN experience',
  'Conference Timeline': 'Conference timeline',
  Councils: 'Council preferences',
  'Health conditions or allergies': 'Health & allergies',
  'Health & Allergies': 'Health & allergies',
  Transportation: 'Transportation',
  'Transportation Routes': 'Pickup location',
  'Fees policy': 'Fees & payment',
  Telda: 'Pay with Telda',
  Instapay: 'Pay with InstaPay',
}

export const stepLabel = (sectionTitle: string) => STEP_LABELS[sectionTitle] ?? sectionTitle

// Short answers that sit side by side on wide screens
export const isShortField = (question: Question) =>
  question.type === 'DATE' || (question.type === 'TEXT' && question.title.trim().length <= 40)

export const fieldKey = (sectionTitle: string, questionTitle: string, row?: string) =>
  [sectionTitle, questionTitle || 'Image', row].filter(Boolean).join('::')

export const getPlainKey = (questionTitle: string, row?: string) =>
  row ? `${questionTitle.trim()} [${row}]` : questionTitle.trim() || 'Image'

export const getNextSectionIndex = (currentIndex: number, answers: Record<string, string | Record<string, string>>) => {
  const section = SECTIONS[currentIndex]
  if (!section) return currentIndex + 1

  for (const question of section.questions) {
    if (question.type === 'MULTIPLE_CHOICE') {
      const selectedAnswer = answers[fieldKey(section.sectionTitle, question.title)]
      const selectedOption = question.options?.find((option) => option.text === selectedAnswer)

      if (selectedOption?.branchesTo?.startsWith('GO_TO_PAGE:')) {
        const targetTitle = selectedOption.branchesTo.replace('GO_TO_PAGE:', '').trim()
        return sectionIndexByTitle[targetTitle] ?? currentIndex + 1
      }
    }
  }

  if (section.branchesTo?.startsWith('GO_TO_PAGE:')) {
    const targetTitle = section.branchesTo.replace('GO_TO_PAGE:', '').trim()
    return sectionIndexByTitle[targetTitle] ?? currentIndex + 1
  }

  return currentIndex + 1
}

/** Steps left (including the current one) if the applicant keeps today's answers. */
export const countRemainingSteps = (startIndex: number, answers: Record<string, string | Record<string, string>>) => {
  let index = startIndex
  let steps = 0
  while (index < SECTIONS.length && steps <= SECTIONS.length) {
    steps += 1
    if (SECTIONS[index]?.nextAction === 'SUBMIT') break
    index = getNextSectionIndex(index, answers)
  }
  return steps
}

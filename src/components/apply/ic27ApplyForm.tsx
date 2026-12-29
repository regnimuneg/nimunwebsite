// IC'27 application form content: the questions, branching between sections,
// and the helpers that walk them. The page UI lives in src/pages/apply.tsx.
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
  /** Shown greyed out with a "Closed" tag, can't be selected */
  closed?: boolean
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
  /** Answer must match this, e.g. 11-digit phone numbers */
  pattern?: { regex: RegExp; message: string }
  /** Column name sent to the Google Sheet when it differs from the title */
  sheetColumn?: string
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

// Copied from the IC'27 Delegate Recruitment Google Form (reg.nimun.eg), with the
// date, conference number and councils updated to match the IC'27 page.
export const FORM_DESCRIPTION = `Hello Everyone!
NIMUN 8th International Conference is right around the corner!
We're excited to open delegate applications for this year's councils.
In this form, you'll find all the information you need about each council.
Please select your 1st and 2nd preferences based on where you believe you'll perform best.
Our conference will take place in January 2027.`

export type ApplyCouncil = {
  /** Answer sent to the Google Sheet */
  key: string
  icon: string
  name: string
  description: string
  /** Still listed, but applicants can't choose it */
  closed?: boolean
}

// Councils listed in the form intro. Set or remove `closed` to close or reopen one.
export const APPLY_COUNCILS: ApplyCouncil[] = [
  {
    key: 'PRESS',
    icon: '📰',
    name: 'Press',
    description:
      'The Press Committee serves as the voice and lens of NIMUN. It holds the responsibility of documenting and covering every session, debate, and crisis through timely reporting on social media platforms and creative storytelling. Members of Press act as journalists, covering the conference from multiple perspectives while ensuring accuracy and professionalism through interviews, social media posts and more. Press is the committee that highlights the importance of diplomacy and captures the atmosphere of NIMUN for all delegates.',
    closed: true,
  },
  {
    key: 'UNHCR',
    icon: '🤝',
    name: 'United Nations High Commissioner for Refugees (UNHCR)',
    description:
      'UNHCR protects and supports people forced to flee conflict, persecution, or disaster. Delegates work on life-saving aid and long-term solutions such as safe return, resettlement, and integration.',
  },
  {
    key: 'ITU',
    icon: '📡',
    name: 'International Telecommunication Union (ITU)',
    description:
      'The ITU is the UN agency for information and communication technologies. Delegates debate how the world connects: digital access, cybersecurity, emerging technologies, and the global rules that govern them.',
  },
  {
    key: 'SECURITY COUNCIL',
    icon: '🛡️',
    name: 'United Nations Security Council (SC)',
    description:
      'The Security Council holds primary responsibility for maintaining international peace and security. Delegates respond to conflicts and threats with decisive measures such as sanctions, peacekeeping operations, and binding resolutions.',
    closed: true,
  },
]

export const SUCCESS_MESSAGE = `Thank you for applying to join NIMUN's 8th International Conference!
We're excited to read your application and truly hope to see you with us this year.
Please stay tuned, we will contact you soon with the interview details.
Best of luck, and we can't wait to meet you at the conference! 🌟`

const PHONE_RULE = { regex: /^\d{11}$/, message: 'Enter a valid phone number' }
const EMAIL_RULE = { regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' }

const OPEN_COUNCILS = APPLY_COUNCILS.filter((council) => !council.closed).map((council) => council.key)
const FIRST_PREFERENCE_TITLE = 'Please select your 1st Preference'
const SECOND_PREFERENCE_TITLE = 'Please select your 2nd Preference'

const secondPreferenceSection = (firstChoice: string): Section => ({
  sectionTitle: `${firstChoice} 2nd Preference`,
  sectionDescription: '',
  nextAction: 'CONTINUE',
  branchesTo: 'GO_TO_PAGE: Allergies or Health Problems',
  questions: [
    {
      title: SECOND_PREFERENCE_TITLE,
      type: 'MULTIPLE_CHOICE',
      isRequired: true,
      options: APPLY_COUNCILS.filter((council) => council.key !== firstChoice).map(({ key, closed }) => ({ text: key, closed })),
    },
  ],
})

// Section titles are used for branching and answer keys. Question titles are the
// column names sent to the Google Sheet, so they match the Google Form exactly
// (sheetColumn overrides that where the website asks something different).
export const SECTIONS: Section[] = [
  {
    sectionTitle: 'Start / Section 1',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [
      { title: 'First Name', type: 'TEXT', isRequired: true },
      { title: 'Last Name', type: 'TEXT', isRequired: true },
      { title: 'Phone Number', type: 'TEXT', isRequired: true, pattern: PHONE_RULE },
      {
        title: 'Gender',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [{ text: 'Male' }, { text: 'Female' }],
      },
      { title: 'Date of Birth', type: 'DATE', isRequired: true },
      { title: 'E-mail', type: 'TEXT', isRequired: true, pattern: EMAIL_RULE },
      { title: 'Emergency Contact Name ', type: 'TEXT', isRequired: true },
      { title: 'How is the emergency contact related to you?', type: 'TEXT', isRequired: true },
      { title: 'Emergency Contact Number', type: 'TEXT', isRequired: true, pattern: PHONE_RULE },
      {
        title: 'Nile University student?',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: 'Yes', branchesTo: 'GO_TO_PAGE: Nile University Students' },
          { text: 'No', branchesTo: 'GO_TO_PAGE: Non-NU Student' },
        ],
      },
    ],
  },
  {
    sectionTitle: 'Nile University Students',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    branchesTo: 'GO_TO_PAGE: MUN Experience',
    questions: [
      { title: 'NU ID', type: 'TEXT', isRequired: true, pattern: { regex: /^\d{9}$/, message: 'Enter a valid ID' } },
      { title: 'NU E-mail', type: 'TEXT', isRequired: true, pattern: EMAIL_RULE },
    ],
  },
  {
    sectionTitle: 'Non-NU Student',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    branchesTo: 'GO_TO_PAGE: MUN Experience',
    questions: [
      { title: 'What University are you in?', type: 'TEXT', isRequired: true },
      { title: 'National ID / Passport Number', type: 'TEXT', isRequired: true },
    ],
  },
  {
    sectionTitle: 'MUN Experience',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [
      {
        title: 'Do have any previous experience with MUN',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: 'Yes', branchesTo: 'GO_TO_PAGE: Experience' },
          { text: 'No', branchesTo: 'GO_TO_PAGE: Councils' },
        ],
      },
    ],
  },
  {
    sectionTitle: 'Experience',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [{ title: 'Briefly State your experience', type: 'PARAGRAPH_TEXT', isRequired: true }],
  },
  {
    sectionTitle: 'Councils',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [
      {
        title: FIRST_PREFERENCE_TITLE,
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: APPLY_COUNCILS.map(({ key, closed }) => ({
          text: key,
          closed,
          branchesTo: `GO_TO_PAGE: ${key} 2nd Preference`,
        })),
      },
    ],
  },
  ...OPEN_COUNCILS.map(secondPreferenceSection),
  {
    sectionTitle: 'Allergies or Health Problems',
    sectionDescription: '',
    nextAction: 'CONTINUE',
    questions: [
      {
        title: 'Do you have any Allergies/Health Conditions we should be aware of?',
        type: 'MULTIPLE_CHOICE',
        isRequired: true,
        options: [
          { text: 'Yes', branchesTo: 'GO_TO_PAGE: Has Allergies / health condition' },
          { text: 'No', branchesTo: 'SUBMIT' },
        ],
      },
    ],
  },
  {
    sectionTitle: 'Has Allergies / health condition',
    sectionDescription: '',
    nextAction: 'SUBMIT',
    questions: [{ title: 'Please state them', type: 'PARAGRAPH_TEXT', isRequired: true }],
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
  'Nile University Students': 'Nile University',
  'Non-NU Student': 'Your university',
  'MUN Experience': 'MUN experience',
  Experience: 'Your MUN experience',
  Councils: '1st council preference',
  ...Object.fromEntries(OPEN_COUNCILS.map((council) => [`${council} 2nd Preference`, '2nd council preference'])),
  'Allergies or Health Problems': 'Health & allergies',
  'Has Allergies / health condition': 'Health & allergies',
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

/** True when the applicant's answers on this section end the form (submit instead of continue). */
export const isSubmitStep = (index: number, answers: Record<string, string | Record<string, string>>) => {
  const section = SECTIONS[index]
  if (!section) return false
  if (section.nextAction === 'SUBMIT') return true
  return section.questions.some((question) => {
    if (question.type !== 'MULTIPLE_CHOICE') return false
    const selected = answers[fieldKey(section.sectionTitle, question.title)]
    return question.options?.find((option) => option.text === selected)?.branchesTo === 'SUBMIT'
  })
}

/** Steps left (including the current one) if the applicant keeps today's answers. */
export const countRemainingSteps = (startIndex: number, answers: Record<string, string | Record<string, string>>) => {
  let index = startIndex
  let steps = 0
  while (index < SECTIONS.length && steps <= SECTIONS.length) {
    steps += 1
    if (isSubmitStep(index, answers)) break
    index = getNextSectionIndex(index, answers)
  }
  return steps
}

/** Every answer key the form can send (question titles as buildPayload in apply.tsx writes them). */
export const getApplyAnswerKeys = (): string[] => {
  const keys = new Set<string>()
  SECTIONS.forEach((section) => {
    section.questions.forEach((question) => {
      if (question.type === 'IMAGE') return
      if (question.type === 'GRID') {
        question.rows?.forEach((row) => keys.add(getPlainKey(question.title, row)))
        return
      }
      keys.add(getPlainKey(question.sheetColumn ?? question.title))
    })
  })
  return Array.from(keys)
}

/** Required answers on the first page, which every applicant sees whatever they pick later. */
export const getAlwaysRequiredAnswerKeys = (): string[] =>
  (SECTIONS[0]?.questions ?? [])
    .filter((question) => question.isRequired && question.type !== 'IMAGE' && question.type !== 'GRID')
    .map((question) => getPlainKey(question.sheetColumn ?? question.title))

/** Council preferences that aren't open for applications (a closed council, or not a council at all). */
export const getUnavailableCouncils = (answers: Record<string, string>): string[] =>
  [FIRST_PREFERENCE_TITLE, SECOND_PREFERENCE_TITLE]
    .map((title) => answers[getPlainKey(title)]?.trim() ?? '')
    .filter((choice) => choice !== '' && !OPEN_COUNCILS.includes(choice))

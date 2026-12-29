import Head from 'next/head'
import { useEffect, useRef, useState } from 'react'
import ApplyFormHeader from '@/components/apply/ApplyFormHeader'
import { ic27Contact } from '@/data/ic27'
import { IC27_PAYMENT_METHODS, IC27_TERMS_IMAGE, formatWaveDate } from '@/lib/ic27Waves'
import {
  EMPTY_PAYMENT_FIELDS,
  MAX_FILES,
  MAX_FILE_MB,
  MAX_PDF_MB,
  PAYMENT_COUNCILS,
  PAYMENT_METHODS,
  PAYMENT_OPTIONS,
  paymentAmount,
  validatePaymentFields,
  type PaymentFields,
  type PaymentFileKind,
  type PaymentStatusResponse,
  type PaymentWave,
} from '@/lib/ic27Payment'
import styles from '@/styles/apply/ApplyIC27.module.scss'

// IC'27 payment confirmation form, the website version of the "NIMUN IC'27 Payment
// Confirmation" Google Form. Amounts, dates and policy images follow the
// current wave in the payments spreadsheet (GOOGLE_SHEETS_PAYMENTS_SETUP.md).

type ErrorKey = keyof PaymentFields | PaymentFileKind
type Errors = Partial<Record<ErrorKey, string>>

// Same order as on the page, so the first error is the one highest up
const FIELD_ORDER: ErrorKey[] = [
  'firstName',
  'lastName',
  'phone',
  'email',
  'council',
  'nationalId',
  'paymentMethod',
  'paymentOption',
  'proof',
]

const CLOSED_SCREENS = {
  full: {
    title: ['Seats', 'Filled'],
    text: "All IC'27 delegate seats have been taken. Thank you for your interest!",
  },
  ended: {
    title: ['Payments', 'Closed'],
    text: "The deadline for IC'27 payments has passed. Thank you for your interest!",
  },
  unavailable: {
    title: ['Please', 'Try Again'],
    text: `We couldn't load the payment form. Please reload the page in a few minutes, and don't pay until you can see the current amounts here.`,
  },
}

/** ?date=2027-01-05 previews that day. It only works with `npm run dev`. */
const previewDate = () => new URLSearchParams(window.location.search).get('date') ?? undefined

// How often an open page checks for a new wave
const REFRESH_MS = 60 * 1000

const fetchStatus = async (): Promise<PaymentStatusResponse> => {
  try {
    const date = previewDate()
    const response = await fetch(`/api/payment-status/${date ? `?date=${encodeURIComponent(date)}` : ''}`)
    if (!response.ok) throw new Error(`Status ${response.status}`)
    return await response.json()
  } catch (error) {
    console.error('Error loading payment status:', error)
    return { state: 'unavailable' }
  }
}

const readAsBase64 = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(new Error("We couldn't read this file. Please choose it again."))
    reader.readAsDataURL(file)
  })

/** Photos become a JPEG of at most 1800px, so they are quick to send and stay readable. */
const shrinkImage = async (file: File) => {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    await new Promise((resolve, reject) => {
      image.onload = resolve
      image.onerror = () => reject(new Error("We couldn't open this image. Please upload a JPG, PNG or PDF instead."))
      image.src = url
    })
    const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error("We couldn't open this image. Please upload a PDF instead.")
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.82).split(',')[1] ?? ''
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** What someone who already paid for the old wave still owes, or '' if the price didn't go up. */
const differenceText = (oldWave: PaymentWave, wave: PaymentWave) =>
  PAYMENT_OPTIONS.map((option) => ({ option, amount: paymentAmount(wave, option) - paymentAmount(oldWave, option) }))
    .filter(({ amount }) => amount > 0)
    .map(({ option, amount }) => `${amount} EGP for the ${option.toLowerCase()}`)
    .join(', or ')

const NO_FILES: Record<PaymentFileKind, File[]> = { nationalId: [], proof: [] }

const isPdf = (file: File) => file.type === 'application/pdf'

const fileProblem = (file: File) => {
  if (!isPdf(file) && !file.type.startsWith('image/')) return 'Please upload an image or a PDF'
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `File size must be less than ${MAX_FILE_MB} MB`
  if (isPdf(file) && file.size > MAX_PDF_MB * 1024 * 1024) {
    return `PDFs must be less than ${MAX_PDF_MB} MB. You can upload a photo or screenshot instead.`
  }
  return ''
}

async function postJson(url: string, body: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok || !result.ok) {
    throw new Error(result.error || 'Something went wrong. Please check your connection and try again.')
  }
  return result
}

export default function Payment() {
  const [status, setStatus] = useState<PaymentStatusResponse | null>(null)
  const [fields, setFields] = useState<PaymentFields>(EMPTY_PAYMENT_FIELDS)
  const [files, setFiles] = useState(NO_FILES)
  const [errors, setErrors] = useState<Errors>({})
  const [submitError, setSubmitError] = useState('')
  // The wave the person was filling the form for, if it has changed since
  const [oldWave, setOldWave] = useState<PaymentWave | null>(null)
  // Receipts that were already added when the price went up: they need one for the difference too
  const [oldProofs, setOldProofs] = useState<File[]>([])
  const [popup, setPopup] = useState<'wave' | 'error' | null>(null)
  const [progress, setProgress] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [dragOver, setDragOver] = useState<PaymentFileKind | null>(null)
  const [honeypot, setHoneypot] = useState(false)
  // Files already saved to Drive, so trying again doesn't upload them twice
  const savedFiles = useRef(new Map<File, string>())

  const shownStatus = useRef<PaymentStatusResponse | null>(null)
  const shownProofs = useRef<File[]>([])
  const isSending = useRef(false)

  useEffect(() => {
    shownProofs.current = files.proof
  }, [files.proof])

  useEffect(() => {
    if (!popup) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPopup(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [popup])

  const showError = (message: string) => {
    setSubmitError(message)
    setPopup('error')
  }

  /** Shows a new status. Answers whether the wave or its amounts changed. */
  const showStatus = (next: PaymentStatusResponse) => {
    const previous = shownStatus.current
    const wasOpen = previous?.state === 'open'
    // A failed check must not take the form away from someone filling it in
    if (wasOpen && next.state === 'unavailable') return false

    shownStatus.current = next
    setStatus(next)
    if (!wasOpen) return false
    const changed =
      next.state !== 'open' ||
      next.wave.name !== previous.wave.name ||
      next.wave.fullPayment !== previous.wave.fullPayment ||
      next.wave.deposit !== previous.wave.deposit
    if (!changed) return false

    setOldWave(previous.wave)
    setFields((current) => ({ ...current, paymentOption: '' }))
    setOldProofs(next.state === 'open' && differenceText(previous.wave, next.wave) ? shownProofs.current : [])
    setPopup('wave')
    setSubmitError('')
    document.getElementById('payment-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    return true
  }

  useEffect(() => {
    if (submitted) return
    const refresh = async () => {
      if (document.hidden || isSending.current) return
      const next = await fetchStatus()
      if (!isSending.current) showStatus(next)
    }
    if (!shownStatus.current) fetchStatus().then(showStatus)
    const timer = window.setInterval(refresh, REFRESH_MS)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [submitted])

  const isDirty = Object.values(fields).some(Boolean) || files.nationalId.length + files.proof.length > 0
  useEffect(() => {
    if (!isDirty || submitted) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty, submitted])

  const clearError = (key: ErrorKey) =>
    setErrors((previous) => {
      const next = { ...previous }
      delete next[key]
      return next
    })

  const setField = (key: keyof PaymentFields, value: string) => {
    setFields((previous) => ({ ...previous, [key]: value }))
    clearError(key)
  }

  // Check a typed answer as soon as the person leaves the field, not only on submit
  const checkField = (key: keyof PaymentFields) => {
    if (!fields[key].trim()) return
    const problem = validatePaymentFields(fields)[key]
    if (problem) setErrors((previous) => ({ ...previous, [key]: problem }))
  }

  const chooseFiles = (kind: PaymentFileKind, chosen: File[]) => {
    if (chosen.length === 0) return
    const room = MAX_FILES[kind] - files[kind].length
    const problem = chosen.map(fileProblem).find(Boolean) || (chosen.length > room ? `You can upload up to ${MAX_FILES[kind]} files here` : '')
    if (problem) {
      setErrors((previous) => ({ ...previous, [kind]: problem }))
      return
    }
    setFiles((previous) => ({ ...previous, [kind]: [...previous[kind], ...chosen] }))
    clearError(kind)
  }

  const removeFile = (kind: PaymentFileKind, file: File) =>
    setFiles((previous) => ({ ...previous, [kind]: previous[kind].filter((other) => other !== file) }))

  const validate = () => {
    const next: Errors = validatePaymentFields(fields)
    if (files.nationalId.length === 0) next.nationalId = 'This upload is required'
    if (files.proof.length === 0) next.proof = 'This upload is required'
    else if (files.proof.every((file) => oldProofs.includes(file))) {
      next.proof = 'The price has changed. Please also add the receipt for the difference.'
    }
    setErrors(next)

    const first = FIELD_ORDER.find((key) => next[key])
    if (first) {
      const element = document.getElementById(`${first}-field`)
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      element?.querySelector<HTMLElement>('input, select')?.focus({ preventScroll: true })
    }
    return !first
  }

  const saveFile = async (kind: PaymentFileKind, file: File) => {
    const saved = savedFiles.current.get(file)
    if (saved) return saved
    const { fileId } = await postJson('/api/payment-upload/', {
      kind,
      name: `${fields.firstName.trim()} ${fields.lastName.trim()}`,
      fileType: isPdf(file) ? 'application/pdf' : 'image/jpeg',
      fileContent: isPdf(file) ? await readAsBase64(file) : await shrinkImage(file),
    })
    savedFiles.current.set(file, fileId)
    return fileId as string
  }

  const submit = async () => {
    if (status?.state !== 'open' || progress) return
    setSubmitError('')
    const [nationalId] = files.nationalId
    if (!validate() || !nationalId) return

    isSending.current = true
    try {
      // Shown while the files upload too; submit-payment makes the actual seat check
      setProgress('Checking seat availability...')
      const nationalIdFile = await saveFile('nationalId', nationalId)
      const proofFiles: string[] = []
      for (const file of files.proof) {
        proofFiles.push(await saveFile('proof', file))
      }
      await postJson('/api/submit-payment/', {
        fields,
        nationalIdFile,
        proofFiles,
        wave: status.wave.name,
        amount: paymentAmount(status.wave, fields.paymentOption),
        hp: honeypot,
        date: previewDate(),
      })
      setSubmitted(true)
      window.scrollTo({ top: 0 })
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      if (message === 'WAVE_CHANGED') {
        if (!showStatus(await fetchStatus())) {
          showError('The wave may have just changed, so your form was not sent. Please try again in a minute.')
        }
      } else {
        showError(message)
      }
    } finally {
      isSending.current = false
      setProgress('')
    }
  }

  const head = (title: string) => (
    <Head>
      <title key="title">{`${title} | NIMUN'27`}</title>
    </Head>
  )

  const renderMessage = (title: string[], text: string, done = false) => (
    <div className={styles.pageShell}>
      {head(title.join(' '))}
      <ApplyFormHeader />
      <div className={`${styles.container} ${styles.successContainer}`}>
        <div className={styles.card}>
          <svg className={styles.successIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d={done ? 'M5 13l4 4L19 7' : 'M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'}
            />
          </svg>
          <h1 className={styles.title}>
            {title[0]} <span className={styles.accent}>{title[1]}</span>
          </h1>
          <p className={styles.subtitle}>{text}</p>
          {oldWave && !done && (
            <p className={styles.subtitle}>
              Already paid? Email <a href={`mailto:${ic27Contact.email}`}>{ic27Contact.email}</a> with your proof of payment.
            </p>
          )}
        </div>
      </div>
    </div>
  )

  if (submitted) {
    return renderMessage(
      ['Payment', 'Submitted'],
      "Thank you! We've received your payment confirmation for NIMUN's 8th International Conference and will check it soon.",
      true
    )
  }

  if (!status) {
    return (
      <div className={styles.pageShell}>
        {head("IC'27 Payment Confirmation")}
        <ApplyFormHeader />
        <div className={`${styles.container} ${styles.successContainer}`}>
          <div className={styles.spinner} role="status" aria-label="Loading the payment form" />
        </div>
      </div>
    )
  }

  if (status.state === 'soon') {
    return renderMessage(['Payments', 'Open Soon'], `The payment form opens on ${formatWaveDate(status.opensOn)}.`)
  }

  if (status.state !== 'open') {
    const screen = CLOSED_SCREENS[status.state]
    return renderMessage(screen.title, screen.text)
  }

  const { wave } = status
  const termsImages = status.termsImages.length > 0 ? status.termsImages : [IC27_TERMS_IMAGE]
  const deadline = formatWaveDate(wave.deadline)
  const errorCount = Object.keys(errors).length

  const fieldClass = (key: ErrorKey, half = false) =>
    `${styles.field} ${half ? styles.fieldHalf : ''} ${errors[key] ? styles.fieldError : ''}`

  const renderError = (key: ErrorKey) =>
    errors[key] && (
      <small className={styles.errorText} id={`${key}-error`}>
        {errors[key]}
      </small>
    )

  const renderText = (
    key: 'firstName' | 'lastName' | 'phone' | 'email',
    label: string,
    input: React.InputHTMLAttributes<HTMLInputElement>
  ) => (
    <label className={fieldClass(key, true)} id={`${key}-field`}>
      <span>{label} *</span>
      <input
        type="text"
        maxLength={200}
        {...input}
        value={fields[key]}
        onChange={(event) => setField(key, event.target.value)}
        onBlur={() => checkField(key)}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `${key}-error` : undefined}
      />
      {renderError(key)}
    </label>
  )

  const renderChoices = (
    key: 'council' | 'paymentMethod' | 'paymentOption',
    label: string,
    choices: string[],
    text = (choice: string) => choice
  ) => (
    <div className={fieldClass(key)} id={`${key}-field`} role="radiogroup" aria-label={label}>
      <span>{label} *</span>
      <div className={styles.choiceGroup}>
        {choices.map((choice) => (
          <label className={styles.choice} key={choice}>
            <input
              type="radio"
              name={key}
              value={choice}
              checked={fields[key] === choice}
              onChange={() => setField(key, choice)}
            />
            <span>{text(choice)}</span>
          </label>
        ))}
      </div>
      {renderError(key)}
    </div>
  )

  const renderFile = (kind: PaymentFileKind, label: string) => {
    const added = files[kind]
    const hasRoom = added.length < MAX_FILES[kind]
    return (
      <div className={fieldClass(kind)} id={`${kind}-field`}>
        <span>{label} *</span>
        <div
          className={`${styles.fileUploadArea} ${hasRoom ? '' : styles.uploaded} ${errors[kind] ? styles.fieldError : ''} ${
            dragOver === kind ? styles.dragOver : ''
          }`}
          onDragOver={(event) => {
            event.preventDefault()
            if (hasRoom) setDragOver(kind)
          }}
          onDragLeave={() => setDragOver(null)}
          onDrop={(event) => {
            event.preventDefault()
            setDragOver(null)
            if (hasRoom) chooseFiles(kind, Array.from(event.dataTransfer.files))
          }}
        >
          {added.map((file, index) => (
            <div className={styles.uploadStatus} key={`${index}-${file.name}`}>
              <svg className={styles.checkmark} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
              <span>File added</span>
              <p className={styles.fileName}>{file.name}</p>
              <button
                type="button"
                className={styles.removeFileBtn}
                onClick={() => removeFile(kind, file)}
                disabled={!!progress}
                aria-label={`Remove ${file.name}`}
              >
                Remove
              </button>
            </div>
          ))}
          {hasRoom && (
            <>
              <label htmlFor={kind} className={styles.uploadPrompt}>
                <svg className={styles.uploadIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p>{added.length > 0 ? 'Add another file' : 'Click or drop a file here'}</p>
                <p className={styles.fileTypes}>
                  Image (max {MAX_FILE_MB} MB) or PDF (max {MAX_PDF_MB} MB)
                </p>
              </label>
              <input
                id={kind}
                className={styles.hiddenFileInput}
                type="file"
                multiple={MAX_FILES[kind] > 1}
                disabled={!!progress}
                accept="image/*,.pdf"
                aria-label={label}
                onChange={(event) => {
                  chooseFiles(kind, Array.from(event.target.files ?? []))
                  event.target.value = ''
                }}
              />
            </>
          )}
        </div>
        {renderError(kind)}
      </div>
    )
  }

  const changeTitle = (old: PaymentWave) =>
    old.name === wave.name ? `${wave.name} prices have changed` : `${old.name} has closed`

  const changeText = (old: PaymentWave) => {
    const difference = differenceText(old, wave)
    return `Your form was not sent yet. ${wave.name} is open now: ${wave.fullPayment} EGP for the full payment, or ${wave.deposit} EGP for the deposit. ${
      difference
        ? `If you already paid the ${old.name === wave.name ? 'old' : old.name} price, pay only the difference (${difference}), then upload both receipts.`
        : "If you already paid, you don't need to pay again."
    } Your answers are still here: choose your payment option again, then submit.`
  }

  const popupContent =
    popup === 'wave' && oldWave
      ? { title: changeTitle(oldWave), text: changeText(oldWave) }
      : popup === 'error' && submitError
        ? { title: 'Form not sent', text: submitError }
        : null

  return (
    <div className={styles.pageShell}>
      {head("IC'27 Payment Confirmation")}
      <ApplyFormHeader />
      {popupContent && (
        <div className={styles.modalOverlay}>
          <div
            className={styles.modalContent}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="popup-title"
            aria-describedby="popup-text"
          >
            <h2 id="popup-title">{popupContent.title}</h2>
            <p id="popup-text">{popupContent.text}</p>
            <button type="button" className={styles.modalBtn} onClick={() => setPopup(null)} autoFocus>
              OK
            </button>
          </div>
        </div>
      )}
      <div className={styles.container}>
        <div className={styles.card}>
          <span className={styles.cardStar} aria-hidden="true" />
          <span className={`${styles.cardArc} ${styles.cardArcSmall}`} aria-hidden="true" />
          <div className={styles.formHeader}>
            <p className={styles.kicker}>
              Payment
              <b>Form</b>
              <span className={styles.kickerLine} aria-hidden="true" />
              <span className={styles.kickerStar} aria-hidden="true" />
            </p>
            <h1 className={styles.title}>
              <span className={styles.accent}>IC&apos;27</span>
              <span>Payment Confirmation</span>
            </h1>
            <p className={styles.description}>
              {`Please fill out this form after completing your payment for NIMUN's 8th International Conference to confirm your registration. Make sure all the information you enter is correct and upload clear proof of payment.

The deadline to submit this form is ${deadline}. Late submissions may affect the confirmation of your seat.`}
            </p>
          </div>

          <form
            className={styles.form}
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              submit()
            }}
          >
            <div className={styles.hpField} aria-hidden="true">
              {/* A checkbox, because browsers autofill hidden text fields and that blocked real people */}
              <label htmlFor="leave_unticked">Leave this box unticked</label>
              <input
                id="leave_unticked"
                type="checkbox"
                tabIndex={-1}
                autoComplete="off"
                checked={honeypot}
                onChange={(event) => setHoneypot(event.target.checked)}
              />
            </div>

            <section className={`${styles.section} ${styles.scrollTarget}`} id="payment-details">
              <h2 className={styles.sectionTitle}>
                <small>01</small>
                How to pay
              </h2>
              {oldWave && (
                <div className={styles.errorSummary}>
                  <strong>{changeTitle(oldWave)}</strong>
                  <br />
                  {changeText(oldWave)}
                </div>
              )}
              <div className={styles.waveSummary}>
                <p className={styles.waveName}>{wave.name} payment</p>
                <dl>
                  <div>
                    <dt>Full payment</dt>
                    <dd>{wave.fullPayment} EGP</dd>
                  </div>
                  <div>
                    <dt>Deposit</dt>
                    <dd>{wave.deposit} EGP</dd>
                  </div>
                  <div>
                    <dt>Deadline</dt>
                    <dd>{deadline}, 11:59 PM, or until the seats are filled</dd>
                  </div>
                  <div>
                    <dt>Refunds</dt>
                    {wave.refunds.map((step) => (
                      <dd key={step.percent}>
                        {step.percent}% until {formatWaveDate(step.until)}
                      </dd>
                    ))}
                    <dd>{wave.refunds.length > 0 ? 'No refunds after that' : 'No refunds'}</dd>
                  </div>
                </dl>
              </div>
              <div className={styles.waveSummary}>
                <p className={styles.waveName}>Payment methods</p>
                <dl>
                  <div>
                    <dt>Telda</dt>
                    <dd>{IC27_PAYMENT_METHODS.telda}</dd>
                  </div>
                  <div>
                    <dt>Instapay</dt>
                    <dd>
                      <a href={IC27_PAYMENT_METHODS.instapayUrl} target="_blank" rel="noopener noreferrer">
                        {IC27_PAYMENT_METHODS.instapay}
                      </a>
                    </dd>
                  </div>
                </dl>
              </div>
              <div className={styles.waveSummary}>
                <p className={styles.waveName}>Payment policy</p>
                <div className={styles.policyImages}>
                  {[
                    ...wave.policyImages.map((src) => ({ src, label: `${wave.name} payment policy` })),
                    ...termsImages.map((src) => ({ src, label: 'Terms & Conditions' })),
                  ].map(({ src, label }) => (
                    <a key={src} href={src} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={label} referrerPolicy="no-referrer" />
                      <span>{label}</span>
                    </a>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className={`${styles.submitBtn} ${styles.payNowBtn}`}
                onClick={() => document.getElementById('your-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              >
                Pay now
              </button>
            </section>

            <section className={`${styles.section} ${styles.scrollTarget}`} id="your-details">
              <h2 className={styles.sectionTitle}>
                <small>02</small>
                Your details
              </h2>
              <p className={styles.councilNote}>
                <span aria-hidden="true">⚠️ </span>
                Make sure to enter the same email and phone number that you applied with in the recruitment form.
              </p>
              <div className={styles.fields}>
                {renderText('firstName', 'First Name', { autoComplete: 'given-name' })}
                {renderText('lastName', 'Last Name', { autoComplete: 'family-name' })}
                {renderText('phone', 'Phone Number', { type: 'tel', autoComplete: 'tel', placeholder: '01X XXXX XXXX' })}
                {renderText('email', 'Email Address', {
                  type: 'email',
                  autoComplete: 'email',
                  placeholder: 'name@example.com',
                })}
                {renderChoices('council', 'Pick your accepted council', PAYMENT_COUNCILS)}
                {renderFile('nationalId', 'Kindly upload your National ID')}
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <small>03</small>
                Your payment
              </h2>
              <div className={styles.fields}>
                {renderChoices('paymentMethod', 'Payment Method', PAYMENT_METHODS)}
                {fields.paymentMethod === 'Telda' && (
                  <div className={`${styles.waveSummary} ${styles.methodDetails}`}>
                    <p className={styles.waveName}>Pay with Telda</p>
                    <p>
                      Send the amount to <strong>{IC27_PAYMENT_METHODS.telda}</strong>, then upload a screenshot of the
                      transfer below.
                    </p>
                  </div>
                )}
                {fields.paymentMethod === 'Instapay' && (
                  <div className={`${styles.waveSummary} ${styles.methodDetails}`}>
                    <p className={styles.waveName}>Pay with Instapay</p>
                    <p>
                      Send the amount to{' '}
                      <a href={IC27_PAYMENT_METHODS.instapayUrl} target="_blank" rel="noopener noreferrer">
                        <strong>{IC27_PAYMENT_METHODS.instapay}</strong>
                      </a>{' '}
                      or scan the code with the InstaPay app, then upload a screenshot of the transfer below.
                    </p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className={styles.instapayQr}
                      src="/image/ic27/instapay-qr.png"
                      alt={`InstaPay QR code for ${IC27_PAYMENT_METHODS.instapay}`}
                      width={288}
                      height={288}
                    />
                  </div>
                )}
                {renderChoices(
                  'paymentOption',
                  'Payment Option',
                  PAYMENT_OPTIONS,
                  (choice) => `${choice} (${paymentAmount(wave, choice)} EGP)`
                )}
                {renderFile('proof', 'Kindly upload proof of payment (you can add more than one)')}
              </div>
            </section>

            {errorCount > 0 && (
              <p className={styles.errorSummary} role="alert">
                {errorCount === 1
                  ? '1 answer needs your attention. It is highlighted above.'
                  : `${errorCount} answers need your attention. They are highlighted above.`}
              </p>
            )}
            {submitError && (
              <p className={styles.errorSummary} role="alert">
                {submitError}
              </p>
            )}

            <div className={styles.actions}>
              <span aria-hidden="true" />
              <button type="submit" className={styles.submitBtn} disabled={!!progress}>
                {progress || 'Submit Payment'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

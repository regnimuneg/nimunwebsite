import Head from 'next/head'
import { useEffect, useRef, useState } from 'react'
import ApplyFormHeader from '@/components/apply/ApplyFormHeader'
import { ic27Contact } from '@/data/ic27'
import { IC27_PAYMENT_METHODS, IC27_WAVES, PAYMENTS_OPEN_ON, formatWaveDate } from '@/lib/ic27Waves'
import {
  EMPTY_PAYMENT_FIELDS,
  MAX_FILE_MB,
  MAX_PDF_MB,
  PAYMENT_COUNCILS,
  PAYMENT_METHODS,
  PAYMENT_OPTIONS,
  validatePaymentFields,
  type PaymentFields,
  type PaymentFileKind,
  type PaymentStatusResponse,
} from '@/lib/ic27Payment'
import styles from '@/styles/apply/ApplyIC27.module.scss'

/** "03/01/2027" -> "3 Jan" */
const shortDate = (ddmmyyyy: string) => formatWaveDate(ddmmyyyy).replace(/ (\w{3})\w* \d{4}$/, ' $1')

/** The day after a dd/mm/yyyy date, in the same format */
const nextDay = (ddmmyyyy: string) => {
  const [dd = 1, mm = 1, yyyy = 2027] = ddmmyyyy.split('/').map(Number)
  const date = new Date(Date.UTC(yyyy, mm - 1, dd + 1))
  return `${date.getUTCDate()}/${date.getUTCMonth() + 1}/${date.getUTCFullYear()}`
}

/** Each wave with the day it starts, if the waves before it don't sell out early */
const WAVE_POLICY = IC27_WAVES.map((wave, index) => ({
  ...wave,
  startsOn: index === 0 ? PAYMENTS_OPEN_ON : nextDay(IC27_WAVES[index - 1]?.deadline ?? PAYMENTS_OPEN_ON),
}))

// IC'27 payment confirmation form, the website version of the "NIMUN IC'27 Payment
// Confirmation" Google Form. Amounts and deadline follow the current wave (src/lib/ic27Waves.ts).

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
  soon: {
    title: ['Payments', 'Open Soon'],
    text: `The payment form opens on ${formatWaveDate(PAYMENTS_OPEN_ON)}.`,
  },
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
  const [files, setFiles] = useState<Partial<Record<PaymentFileKind, File>>>({})
  const [errors, setErrors] = useState<Errors>({})
  const [submitError, setSubmitError] = useState('')
  const [closedWave, setClosedWave] = useState('')
  const [progress, setProgress] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [dragOver, setDragOver] = useState<PaymentFileKind | null>(null)
  const [honeypot, setHoneypot] = useState('')
  // Files already saved to Drive, so trying again doesn't upload them twice
  const savedFiles = useRef(new Map<File, string>())

  useEffect(() => {
    fetchStatus().then(setStatus)
  }, [])

  const isDirty = Object.values(fields).some(Boolean) || Object.keys(files).length > 0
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

  const chooseFile = (kind: PaymentFileKind, file: File | undefined) => {
    if (!file) return
    const problem = fileProblem(file)
    if (problem) {
      setErrors((previous) => ({ ...previous, [kind]: problem }))
      return
    }
    setFiles((previous) => ({ ...previous, [kind]: file }))
    clearError(kind)
  }

  const removeFile = (kind: PaymentFileKind) =>
    setFiles((previous) => {
      const next = { ...previous }
      delete next[kind]
      return next
    })

  const validate = () => {
    const next: Errors = validatePaymentFields(fields)
    if (!files.nationalId) next.nationalId = 'This upload is required'
    if (!files.proof) next.proof = 'This upload is required'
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
    if (!validate() || !files.nationalId || !files.proof) return

    try {
      setProgress('Uploading 1 of 2...')
      const nationalIdFile = await saveFile('nationalId', files.nationalId)
      setProgress('Uploading 2 of 2...')
      const proofFile = await saveFile('proof', files.proof)
      setProgress('Submitting...')
      await postJson('/api/submit-payment/', {
        fields,
        nationalIdFile,
        proofFile,
        wave: status.wave.name,
        hp: honeypot,
        date: previewDate(),
      })
      setSubmitted(true)
      window.scrollTo({ top: 0 })
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      if (message === 'WAVE_CHANGED') {
        setClosedWave(status.wave.name)
        setStatus(await fetchStatus())
        document.getElementById('payment-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        setSubmitError(message)
      }
    } finally {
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
          {closedWave && !done && (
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

  if (status.state !== 'open') {
    const screen = CLOSED_SCREENS[status.state]
    return renderMessage(screen.title, screen.text)
  }

  const { wave } = status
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
    const file = files[kind]
    return (
      <div className={fieldClass(kind)} id={`${kind}-field`}>
        <span>{label} *</span>
        <div
          className={`${styles.fileUploadArea} ${file ? styles.uploaded : ''} ${errors[kind] ? styles.fieldError : ''} ${
            dragOver === kind ? styles.dragOver : ''
          }`}
          onDragOver={(event) => {
            event.preventDefault()
            if (!file) setDragOver(kind)
          }}
          onDragLeave={() => setDragOver(null)}
          onDrop={(event) => {
            event.preventDefault()
            setDragOver(null)
            if (!file) chooseFile(kind, event.dataTransfer.files[0])
          }}
        >
          {file ? (
            <div className={styles.uploadStatus}>
              <svg className={styles.checkmark} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
              <span>File added</span>
              <p className={styles.fileName}>{file.name}</p>
              <button
                type="button"
                className={styles.removeFileBtn}
                onClick={() => removeFile(kind)}
                disabled={!!progress}
                aria-label={`Remove ${file.name}`}
              >
                Remove
              </button>
            </div>
          ) : (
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
                <p>Click or drop a file here</p>
                <p className={styles.fileTypes}>
                  Image (max {MAX_FILE_MB} MB) or PDF (max {MAX_PDF_MB} MB)
                </p>
              </label>
              <input
                id={kind}
                className={styles.hiddenFileInput}
                type="file"
                accept="image/*,.pdf"
                aria-label={label}
                onChange={(event) => {
                  chooseFile(kind, event.target.files?.[0])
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

  return (
    <div className={styles.pageShell}>
      {head("IC'27 Payment Confirmation")}
      <ApplyFormHeader />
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
              <label htmlFor="company_website">Company website</label>
              <input
                id="company_website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
              />
            </div>

            <section className={`${styles.section} ${styles.scrollTarget}`} id="payment-details">
              <h2 className={styles.sectionTitle}>
                <small>01</small>
                How to pay
              </h2>
              {closedWave && closedWave !== wave.name && (
                <p className={styles.errorSummary} role="alert">
                  {closedWave} has just closed, so your form was not sent. The amounts below are for {wave.name}. If you
                  already paid the {closedWave} amount, don&apos;t pay again: email{' '}
                  <a href={`mailto:${ic27Contact.email}`}>{ic27Contact.email}</a> with your proof of payment.
                </p>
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
              <div className={`${styles.waveSummary} ${styles.wavePolicy}`}>
                <p className={styles.waveName}>Wave policy</p>
                <div className={styles.policyTableWrap}>
                  <table className={styles.policyTable}>
                    <thead>
                      <tr>
                        <th scope="col">Wave</th>
                        <th scope="col">Dates</th>
                        <th scope="col">Full payment</th>
                        <th scope="col">Deposit</th>
                        <th scope="col">Seats</th>
                        <th scope="col">Refunds</th>
                      </tr>
                    </thead>
                    <tbody>
                      {WAVE_POLICY.map((policy) => (
                        <tr key={policy.name} className={policy.name === wave.name ? styles.currentWave : undefined}>
                          <th scope="row">
                            {policy.name}
                            {policy.name === wave.name && <small> (now)</small>}
                          </th>
                          <td data-label="Dates">
                            {shortDate(policy.startsOn)} to {shortDate(policy.deadline)}
                          </td>
                          <td data-label="Full payment">{policy.fullPayment} EGP</td>
                          <td data-label="Deposit">{policy.deposit} EGP</td>
                          <td data-label="Seats">{policy.seats}</td>
                          <td data-label="Refunds">
                            <span>
                              {policy.refunds.map((step) => (
                                <span key={step.until} className={styles.refundStep}>
                                  {step.percent}% until {shortDate(step.until).replace(' ', '\u00a0')}
                                </span>
                              ))}
                              <span className={styles.refundStep}>No refunds from {shortDate(policy.noRefundsFrom).replace(' ', '\u00a0')}</span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p>
                  Each wave ends at 11:59 PM Cairo time on its last day, or earlier if its seats are filled. When a
                  wave fills up, the next wave&apos;s price starts right away. Seats a wave doesn&apos;t sell move on
                  to the next wave.
                </p>
              </div>
            </section>

            <section className={styles.section}>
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
                {renderChoices('council', 'Council', PAYMENT_COUNCILS)}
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
                  (choice) => `${choice} (${choice === 'Deposit' ? wave.deposit : wave.fullPayment} EGP)`
                )}
                {renderFile('proof', 'Kindly upload proof of payment')}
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

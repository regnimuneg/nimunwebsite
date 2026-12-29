import Head from 'next/head'
import { useMemo, useState, useEffect, useRef } from 'react'
import styles from '@/styles/apply/ApplyIC27.module.scss'
import ApplyFormHeader from '@/components/apply/ApplyFormHeader'
import {
  APPLY_COUNCILS,
  FORM_DESCRIPTION,
  FORM_TITLE,
  SECTIONS,
  SUCCESS_MESSAGE,
  allImagesToPreload,
  countRemainingSteps,
  fieldKey,
  getNextSectionIndex,
  getPlainKey,
  isShortField,
  isSubmitStep,
  stepLabel,
  type FileUploadState,
  type Option,
  type Question,
  type Section,
} from '@/components/apply/ic27ApplyForm'
import {
  APPLICATIONS_CLOSED,
  APPLICATIONS_CLOSED_REASON,
  FIRST_WAVE,
  formatWaveDate,
  getWaveByName,
} from '@/lib/ic27Waves'


export default function Apply() {
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0)
  const [sectionHistory, setSectionHistory] = useState<number[]>([])
  const [answers, setAnswers] = useState<Record<string, string | Record<string, string>>>({})
  const [uploads, setUploads] = useState<Record<string, FileUploadState>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const [isFormOpen, setIsFormOpen] = useState<boolean | null>(
    !APPLICATIONS_CLOSED && process.env.NEXT_PUBLIC_FORM_IS_OPEN !== 'false'
  )
  const [dynamicAmounts, setDynamicAmounts] = useState<string[]>([String(FIRST_WAVE.deposit), String(FIRST_WAVE.fullPayment)])
  const [dynamicPolicyImage, setDynamicPolicyImage] = useState<string>(FIRST_WAVE.policyImage)
  const [activeWaveName, setActiveWaveName] = useState<string>(FIRST_WAVE.name)
  const [formCloseReason, setFormCloseReason] = useState<string>(
    APPLICATIONS_CLOSED ? APPLICATIONS_CLOSED_REASON : ''
  )
  const [showClosedModal, setShowClosedModal] = useState(false)
  const [closedModalReason, setClosedModalReason] = useState('')
  const [dragOverKey, setDragOverKey] = useState<string | null>(null)
  // Set before the page reloads itself so the "leave page?" warning stays quiet
  const allowLeaveRef = useRef(false)
  // Spam checks: a hidden field people never fill, and when the form appeared
  const [honeypot, setHoneypot] = useState('')
  const formStartedAtRef = useRef(Date.now())

  useEffect(() => {
    formStartedAtRef.current = Date.now()
  }, [])

  useEffect(() => {
    async function checkFormStatus() {
      try {
        const response = await fetch(`/api/apply-status?t=${Date.now()}`, {
          headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
          }
        })
        const data = await response.json()

        if (data && typeof data.isOpen === 'boolean') {
          setIsFormOpen(data.isOpen)
          if (data.reason) {
            setFormCloseReason(data.reason)
          }
          if (data.amounts && Array.isArray(data.amounts) && data.amounts.length > 0) {
            setDynamicAmounts(data.amounts)
          }
          if (data.policyImage) {
            setDynamicPolicyImage(data.policyImage)
          }
          if (data.activeWave) {
            setActiveWaveName(data.activeWave)
          }
        } else {
          setIsFormOpen(!APPLICATIONS_CLOSED && process.env.NEXT_PUBLIC_FORM_IS_OPEN !== 'false')
        }
      } catch (error) {
        console.error('Error fetching form status:', error)
        setIsFormOpen(!APPLICATIONS_CLOSED && process.env.NEXT_PUBLIC_FORM_IS_OPEN !== 'false')
      }
    }

    checkFormStatus()
  }, [])

  const reloadPage = () => {
    allowLeaveRef.current = true
    window.location.reload()
  }

  // Warn before leaving the page with a half-filled form
  useEffect(() => {
    if (submitted || Object.keys(answers).length === 0) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowLeaveRef.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [answers, submitted])

  useEffect(() => {
    if (errors.submit) {
      const reloadTimer = setTimeout(() => {
        reloadPage()
      }, 10000)
      return () => clearTimeout(reloadTimer)
    }
  }, [errors.submit])

  const currentSection = useMemo(() => {
    const section = { ...(SECTIONS[currentSectionIndex] || SECTIONS[0]) } as Section
    if (section.sectionTitle === 'Fees policy') {
      const wave = getWaveByName(activeWaveName)
      if (wave) {
        return {
          ...section,
          sectionDescription: (
            <>
              <div className={styles.waveSummary}>
                <p className={styles.waveName}>{wave.name === 'Waitlist' ? 'Waitlist fees' : `${wave.name} fees`}</p>
                <dl>
                  <div>
                    <dt>Full payment</dt>
                    <dd>{wave.fullPayment} EGP</dd>
                  </div>
                  <div>
                    <dt>Deposit</dt>
                    <dd>{wave.deposit} EGP</dd>
                  </div>
                  {wave.name !== 'Waitlist' && (
                    <div>
                      <dt>Deadline</dt>
                      <dd>{formatWaveDate(wave.deadline)} or until the wave&apos;s seats are taken</dd>
                    </div>
                  )}
                </dl>
                <p>
                  If you pay the deposit, the rest ({wave.fullPayment - wave.deposit} EGP) is paid on the first day of sessions.
                </p>
                <p>
                  <strong>Refunds:</strong>{' '}
                  {wave.refunds.map((step) => `${step.percent}% until ${formatWaveDate(step.until)}`).join(', ')}.
                  {' '}No refunds from {formatWaveDate(wave.noRefundsFrom)}.
                </p>
              </div>
              {section.sectionDescription}
            </>
          ),
        }
      }
    }
    return section
  }, [currentSectionIndex, activeWaveName])
  const stepNumber = sectionHistory.length + 1
  const totalSteps = useMemo(
    () => sectionHistory.length + countRemainingSteps(currentSectionIndex, answers),
    [sectionHistory.length, currentSectionIndex, answers]
  )
  const progress = Math.round(((stepNumber - 1) / Math.max(totalSteps, 1)) * 100)

  const setAnswer = (key: string, value: string | Record<string, string>) => {
    setAnswers((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => {
      const next = { ...previous }
      delete next[key]
      return next
    })
  }

  const validateSection = () => {
    const nextErrors: Record<string, string> = {}

    currentSection.questions.forEach((question) => {
      if (!question.isRequired) return

      const key = fieldKey(currentSection.sectionTitle, question.title)

      if (question.type === 'FILE_UPLOAD') {
        if (!uploads[key]?.url) nextErrors[key] = 'This upload is required'
        return
      }

      if (question.type === 'GRID') {
        const gridAnswer = answers[key] as Record<string, string> | undefined
        const missingRows = question.rows?.filter((row) => !gridAnswer?.[row]) || []
        if (missingRows.length) nextErrors[key] = 'Please answer every required row'
        if (gridAnswer) {
          const selectedValues = Object.values(gridAnswer).filter(Boolean)
          if (new Set(selectedValues).size !== selectedValues.length) {
            nextErrors[key] = 'Please choose two different councils'
          }
        }
        return
      }

      if (!String(answers[key] || '').trim()) {
        nextErrors[key] = 'This field is required'
      } else if (question.pattern && !question.pattern.regex.test(String(answers[key]).trim())) {
        nextErrors[key] = question.pattern.message
      }

      if (question.allowOther && answers[key] === 'Other') {
        const otherKey = fieldKey(currentSection.sectionTitle, question.title, 'Other')
        if (!String(answers[otherKey] || '').trim()) {
          nextErrors[otherKey] = 'Please specify'
        }
      }
    })

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      setTimeout(() => {
        const firstErrorKey = Object.keys(nextErrors)[0]
        const element = document.getElementById(`${firstErrorKey}-container`)
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' })
          const input = element.querySelector('input, textarea, select') as HTMLElement
          if (input) input.focus()
        }
      }, 50)
      return false
    }

    return true
  }

  const uploadFile = async (key: string, file: File, question: Question) => {
    if (file.size > 10 * 1024 * 1024) {
      setErrors((previous) => ({ ...previous, [key]: 'File size must be less than 10MB' }))
      return
    }

    setUploads((previous) => ({ ...previous, [key]: { file, url: '', uploading: true } }))

    try {
      if (!question.driveFolderKey) {
        throw new Error('Upload configuration missing for this field.')
      }

      let base64Data = ''

      if (file.type.startsWith('image/')) {
        base64Data = await new Promise<string>((resolve, reject) => {
          const img = new Image()
          img.onload = () => {
            const canvas = document.createElement('canvas')
            let width = img.width
            let height = img.height
            const maxDim = 1200

            if (width > height && width > maxDim) {
              height = Math.round(height * (maxDim / width))
              width = maxDim
            } else if (height > maxDim) {
              width = Math.round(width * (maxDim / height))
              height = maxDim
            }

            canvas.width = width
            canvas.height = height

            const ctx = canvas.getContext('2d')
            if (!ctx) return reject(new Error('Canvas not supported'))

            ctx.drawImage(img, 0, 0, width, height)
            resolve(canvas.toDataURL('image/jpeg', 0.6).split(',')[1] || '')
          }
          img.onerror = () => reject(new Error('Failed to process image'))

          const reader = new FileReader()
          reader.onload = (e) => {
            img.src = e.target?.result as string
          }
          reader.readAsDataURL(file)
        })
      } else {
        base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.readAsDataURL(file)
          reader.onload = () => resolve((reader.result as string).split(',')[1] || '')
          reader.onerror = (error) => reject(error)
        })
      }

      const isImage = file.type.startsWith('image/')
      const finalFileName = isImage ? file.name.replace(/\.[^/.]+$/, "") + '.jpg' : file.name
      const finalFileType = isImage ? 'image/jpeg' : (file.type || 'application/octet-stream')

      const driveResult = await new Promise<any>((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', '/api/save-to-drive', true)
        xhr.setRequestHeader('Content-Type', 'application/json')

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 95) // Cap at 95% while waiting for Google Drive processing
            setUploads((previous) => ({
              ...previous,
              [key]: { file, url: '', uploading: true, progress: percentComplete },
            }))
          }
        }

        xhr.onload = () => {
          try {
            const result = JSON.parse(xhr.responseText)
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(result)
            } else {
              reject(new Error(result?.error || result?.message || 'Failed to save file to Drive'))
            }
          } catch (e) {
            reject(new Error('Invalid response from server'))
          }
        }

        xhr.onerror = () => {
          reject(new Error('Network error during upload'))
        }

        xhr.send(JSON.stringify({
          fileContent: base64Data,
          fileName: finalFileName,
          fileType: finalFileType,
          folderKey: question.driveFolderKey,
          fieldTitle: question.title,
        }))
      })

      const finalFileUrl = driveResult?.data?.fileUrl || driveResult?.data?.data?.fileUrl

      if (driveResult?.ok === false || !finalFileUrl) {
        throw new Error(driveResult?.error || driveResult?.message || 'Failed to save file to Drive')
      }

      setUploads((previous) => ({ ...previous, [key]: { file, url: finalFileUrl, uploading: false } }))
      setAnswer(key, finalFileUrl)
    } catch (error) {
      console.error('Upload error:', error)
      setUploads((previous) => ({ ...previous, [key]: { file: null, url: '', uploading: false } }))
      setErrors((previous) => ({ ...previous, [key]: error instanceof Error ? error.message : 'Failed to upload file. Please try again.' }))
    }
  }

  const removeFile = (key: string) => {
    setUploads((previous) => ({ ...previous, [key]: { file: null, url: '', uploading: false } }))
    setAnswer(key, '')
  }

  const goNext = async () => {
    if (!validateSection()) return

    if (isSubmitStep(currentSectionIndex, answers)) {
      await submitApplication()
      return
    }

    const nextIndex = getNextSectionIndex(currentSectionIndex, answers)

    if (nextIndex >= SECTIONS.length) {
      await submitApplication()
      return
    }

    setSectionHistory((previous) => [...previous, currentSectionIndex])
    setCurrentSectionIndex(nextIndex)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goBack = () => {
    const previousIndex = sectionHistory[sectionHistory.length - 1]
    if (previousIndex === undefined) return

    setCurrentSectionIndex(previousIndex)
    setSectionHistory((previous) => previous.slice(0, -1))
    setErrors({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const buildPayload = () => {
    const flatAnswers: Record<string, string> = {}

    SECTIONS.forEach((section) => {
      section.questions.forEach((question) => {
        const key = fieldKey(section.sectionTitle, question.title)

        if (question.type === 'GRID') {
          const gridAnswer = answers[key] as Record<string, string> | undefined
          question.rows?.forEach((row) => {
            flatAnswers[getPlainKey(question.title, row)] = gridAnswer?.[row] || ''
          })
          return
        }

        if (question.type === 'IMAGE') return

        const value = String(answers[key] || '')
        const otherKey = fieldKey(section.sectionTitle, question.title, 'Other')
        const otherValue = String(answers[otherKey] || '').trim()
        const finalValue = value === 'Other' && otherValue ? otherValue : value

        const plainKey = getPlainKey(question.sheetColumn ?? question.title)
        if (finalValue !== '' || !flatAnswers[plainKey]) {
          flatAnswers[plainKey] = finalValue
        }
      })
    })

    return {
      source: 'website',
      answers: flatAnswers,
      sessionWave: activeWaveName,
      hp: honeypot,
      elapsedMs: Date.now() - formStartedAtRef.current,
    }
  }

  const submitApplication = async () => {
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/submit-apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload()),
      })
      const result = await response.json()

      if (!response.ok) {
        // Handle wave mismatch — force reload to get fresh wave details
        if (result.error === 'WAVE_MISMATCH') {
          let currentWave = result.data?.expectedWave
          if (!currentWave) {
            try {
              const statusResponse = await fetch(`/api/apply-status?t=${Date.now()}`, {
                headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
              })
              const status = await statusResponse.json()
              if (typeof status.activeWave === 'string') currentWave = status.activeWave
            } catch (error) {
              console.error('Error fetching the current wave after a wave mismatch:', error)
            }
          }
          alert(
            `${activeWaveName} is over. We are currently in ${currentWave || 'the current wave'}. Please pay the difference and include both payments in one PDF.`
          )
          reloadPage()
          return
        }
        setErrors({ submit: result.error || 'Submission failed' })
        return
      }

      setSubmitted(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      console.error('Application submission error:', error)
      setErrors({ submit: error instanceof Error ? error.message : 'Failed to submit application. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Pair up neighbouring short answers so they sit side by side (never leave one alone on a row)
  const halfWidthIndexes = new Set<number>()
  for (let index = 0; index < currentSection.questions.length - 1; index += 1) {
    const question = currentSection.questions[index]
    const next = currentSection.questions[index + 1]
    if (question && next && isShortField(question) && isShortField(next)) {
      halfWidthIndexes.add(index)
      halfWidthIndexes.add(index + 1)
      index += 1
    }
  }

  const renderQuestion = (question: Question, index: number) => {
    const baseKey = fieldKey(currentSection.sectionTitle, question.title)
    const key = `${baseKey}::${index}`
    const answer = answers[baseKey]

    if (question.type === 'IMAGE') {
      const isFeesPolicy = question.imageAlt === 'Fees policy'
      const imageSrc = isFeesPolicy ? dynamicPolicyImage : question.imageSrc

      return (
        <div className={styles.imageQuestion} key={key} id={`${baseKey}-container`}>
          {question.title && <h3>{question.title}</h3>}
          {imageSrc ? (
            <img src={imageSrc} alt={question.imageAlt || question.title} />
          ) : (
            <div className={styles.imagePlaceholder}>{question.imageAlt || question.title || 'Form image'}</div>
          )}
        </div>
      )
    }

    if (question.type === 'GRID') {
      const gridAnswer = (answer as Record<string, string>) || {}

      return (
        <div className={`${styles.field} ${errors[baseKey] ? styles.fieldError : ''}`} key={key} id={`${baseKey}-container`}>
          <span>
            {question.title}
            {question.isRequired && ' *'}
          </span>
          <div className={styles.preferenceGrid}>
            {question.rows?.map((row) => (
              <label key={row} className={styles.preferenceRow}>
                <span>{row}</span>
                <select
                  value={gridAnswer[row] || ''}
                  onChange={(event) => {
                    const nextGridAnswer = { ...gridAnswer, [row]: event.target.value }
                    Object.keys(nextGridAnswer).forEach((otherRow) => {
                      if (otherRow !== row && nextGridAnswer[otherRow] === event.target.value) {
                        nextGridAnswer[otherRow] = ''
                      }
                    })
                    setAnswer(baseKey, nextGridAnswer)
                  }}
                  required={question.isRequired}
                >
                  <option value="">Choose council</option>
                  {question.columns
                    ?.filter((column) => {
                      const selectedInAnotherRow = Object.entries(gridAnswer).some(
                        ([selectedRow, selectedCouncil]) => selectedRow !== row && selectedCouncil === column
                      )
                      return !selectedInAnotherRow || gridAnswer[row] === column
                    })
                    .map((column) => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                </select>
              </label>
            ))}
          </div>
          {errors[baseKey] && <small className={styles.errorText}>{errors[baseKey]}</small>}
        </div>
      )
    }

    if (question.type === 'MULTIPLE_CHOICE') {
      const otherKey = fieldKey(currentSection.sectionTitle, question.title, 'Other')

      let optionsList = question.options || []
      if (question.title === 'Amount Paid' && dynamicAmounts.length > 0) {
        optionsList = dynamicAmounts.map(amount => ({
          text: amount,
          branchesTo: 'Next Section'
        }))
      }

      return (
        <div className={`${styles.field} ${errors[baseKey] ? styles.fieldError : ''}`} key={key} id={`${baseKey}-container`}>
          <span>
            {question.title}
            {question.isRequired && ' *'}
          </span>
          <div className={styles.choiceGroup}>
            {[...optionsList, ...(question.allowOther ? [{ text: 'Other' } as Option] : [])].map((option) => (
              <label className={`${styles.choice} ${option.closed ? styles.choiceClosed : ''}`} key={option.text}>
                <input
                  type="radio"
                  name={baseKey}
                  value={option.text}
                  checked={answer === option.text}
                  onChange={(event) => {
                    setAnswer(baseKey, event.target.value)
                    if (event.target.value !== 'Other') setAnswer(otherKey, '')
                  }}
                  required={question.isRequired}
                  disabled={option.closed}
                />
                <span>{option.text}</span>
                {option.closed && <em className={styles.closedTag}>Closed</em>}
              </label>
            ))}
          </div>
          {errors[baseKey] && <small className={styles.errorText}>{errors[baseKey]}</small>}
          {question.allowOther && answer === 'Other' && (
            <label className={`${styles.otherField} ${errors[otherKey] ? styles.fieldError : ''}`}>
              <span>Please specify</span>
              <input
                type="text"
                value={String(answers[otherKey] || '')}
                onChange={(event) => setAnswer(otherKey, event.target.value)}
                required
              />
              {errors[otherKey] && <small className={styles.errorText}>{errors[otherKey]}</small>}
            </label>
          )}
        </div>
      )
    }

    if (question.type === 'FILE_UPLOAD') {
      const upload = uploads[baseKey]

      return (
        <div className={`${styles.field} ${errors[baseKey] ? styles.fieldError : ''}`} key={key} id={`${baseKey}-container`}>
          <span>
            {question.title}
            {question.isRequired && ' *'}
          </span>
          <div
            className={`${styles.fileUploadArea} ${upload?.uploading ? styles.uploading : ''} ${upload?.url ? styles.uploaded : ''
              } ${errors[baseKey] ? styles.fieldError : ''} ${dragOverKey === baseKey ? styles.dragOver : ''}`}
            onDragOver={(event) => {
              if (upload?.uploading || upload?.url) return
              event.preventDefault()
              setDragOverKey(baseKey)
            }}
            onDragLeave={() => setDragOverKey((current) => (current === baseKey ? null : current))}
            onDrop={(event) => {
              event.preventDefault()
              setDragOverKey(null)
              if (upload?.uploading || upload?.url) return
              const file = event.dataTransfer.files?.[0]
              if (file) uploadFile(baseKey, file, question)
            }}
          >
            {!upload?.file && !upload?.uploading && (
              <label htmlFor={baseKey} className={styles.uploadPrompt}>
                <svg className={styles.uploadIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p>Click or drop a file here</p>
                <p className={styles.fileTypes}>Images or PDF, max 10MB</p>
              </label>
            )}

            {upload?.uploading && (
              <div className={styles.uploadStatus}>
                <div className={styles.spinner}></div>
                <span>Uploading... {upload.progress ? `${upload.progress}%` : ''}</span>
              </div>
            )}

            {upload?.url && !upload.uploading && (
              <div className={styles.uploadStatus}>
                <svg className={styles.checkmark} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
                <span>Upload complete</span>
                <p className={styles.fileName}>{upload.file?.name}</p>
                <button type="button" onClick={() => removeFile(baseKey)} className={styles.removeFileBtn}>
                  Remove
                </button>
              </div>
            )}

            <input
              id={baseKey}
              className={styles.fileInput}
              type="file"
              accept="image/*,.pdf"
              disabled={upload?.uploading || !!upload?.url}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) uploadFile(baseKey, file, question)
              }}
            />
          </div>
          {errors[baseKey] && <small className={styles.errorText}>{errors[baseKey]}</small>}
        </div>
      )
    }

    const lowerTitle = question.title.toLowerCase()
    const isEmail = lowerTitle.includes('email') || lowerTitle.includes('e-mail')
    const isPhone = lowerTitle.includes('phone') || lowerTitle.includes('contact number')
    const inputType = question.type === 'DATE' ? 'date' : isEmail ? 'email' : isPhone ? 'tel' : 'text'
    const autoComplete =
      question.title === 'First Name' ? 'given-name'
        : question.title === 'Last Name' ? 'family-name'
          : isEmail ? 'email'
            : question.title === 'Phone Number' ? 'tel'
              : question.type === 'DATE' ? 'bday'
                : 'off'

    return (
      <label
        className={`${styles.field} ${halfWidthIndexes.has(index) ? styles.fieldHalf : ''} ${errors[baseKey] ? styles.fieldError : ''}`}
        key={key}
        id={`${baseKey}-container`}
      >
        <span>
          {question.title}
          {question.isRequired && ' *'}
        </span>
        {question.type === 'PARAGRAPH_TEXT' ? (
          <textarea
            value={String(answer || '')}
            onChange={(event) => setAnswer(baseKey, event.target.value)}
            rows={5}
            required={question.isRequired}
          />
        ) : (
          <input
            type={inputType}
            value={String(answer || '')}
            onChange={(event) => setAnswer(baseKey, event.target.value)}
            required={question.isRequired}
            autoComplete={autoComplete}
            inputMode={isPhone ? 'tel' : isEmail ? 'email' : undefined}
            placeholder={isPhone ? '01X XXXX XXXX' : isEmail ? 'name@example.com' : undefined}
            aria-invalid={!!errors[baseKey]}
          />
        )}
        {errors[baseKey] && <small className={styles.errorText}>{errors[baseKey]}</small>}
      </label>
    )
  }

  const isWaitlist = activeWaveName === 'Waitlist'
  const fieldErrorCount = Object.keys(errors).filter((key) => key !== 'submit').length

  const pageTitle = (
    <>
      <span className={styles.accent}>IC&apos;27</span>
      <span>{isWaitlist ? 'Delegate Waitlist' : 'Delegate Application'}</span>
    </>
  )

  const formDescription = isWaitlist ? (
    `Hello Everybody!
IC'27 is almost Here!

We have reached our initial capacity, but you can still join our waitlist!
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
  ) : FORM_DESCRIPTION

  if (!isFormOpen) {
    const isClosed = formCloseReason.toLowerCase().includes('closed')
    return (
      <div className={styles.pageShell}>
        <ApplyFormHeader />
        <Head>
          <title>{isClosed ? 'Applications Closed' : 'Applications Paused'} | NIMUN&apos;27</title>
        </Head>
        <div className={`${styles.container} ${styles.successContainer}`}>
          <div className={styles.card}>
            <svg className={styles.successIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h1 className={styles.title}>
              Applications <span className={styles.accent}>{isClosed ? 'Closed' : 'Paused'}</span>
            </h1>
            <p className={styles.subtitle}>
              {formCloseReason || 'Applications are temporarily paused as the current wave has reached its seat limit. Please check back soon!'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className={styles.pageShell}>
        <ApplyFormHeader />
        <Head>
          <title>{isWaitlist ? 'Waitlist Joined' : 'Application Submitted'} | NIMUN&apos;27</title>
        </Head>
        <div className={`${styles.container} ${styles.successContainer}`}>
          <div className={styles.card}>
            <svg className={styles.successIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <h1 className={styles.title}>
              {isWaitlist ? (
                <>
                  Waitlist <span className={styles.accent}>Joined</span>
                </>
              ) : (
                <>
                  Application <span className={styles.accent}>Submitted</span>
                </>
              )}
            </h1>
            <p className={styles.subtitle} style={{ whiteSpace: 'pre-line' }}>
              {isWaitlist
                ? "Thank you for joining the IC'27 Waitlist. We've received your request and will notify you if a spot becomes available."
                : SUCCESS_MESSAGE
              }
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.pageShell}>
      <ApplyFormHeader />
      <Head>
        <title>{isWaitlist ? "IC'27 Delegate Waitlist" : FORM_TITLE} | NIMUN&apos;27</title>
        {allImagesToPreload.map((src) => (
          <link key={src} rel="preload" href={src} as="image" />
        ))}
      </Head>
      <div className={styles.container}>
        <div className={styles.card}>
          <span className={styles.cardStar} aria-hidden="true" />
          <span className={styles.cardArc} aria-hidden="true" />
          <div className={styles.formHeader}>
            <p className={styles.kicker}>
              {isWaitlist ? 'Waitlist' : 'Application'}
              <b>Form</b>
              <span className={styles.kickerLine} aria-hidden="true" />
              <span className={styles.kickerStar} aria-hidden="true" />
            </p>
            <h1 className={styles.title}>{pageTitle}</h1>
            {currentSectionIndex === 0 && (
              <a href="#apply-form" className={styles.jumpToForm}>
                Skip to the form
              </a>
            )}
            {currentSectionIndex === 0 && <p className={styles.description} style={{ fontWeight: 700 }}>{formDescription}</p>}
            {currentSectionIndex === 0 && !isWaitlist && (
              <div className={styles.councilList}>
                {APPLY_COUNCILS.map((council) => (
                  <section key={council.key} className={council.closed ? styles.councilClosed : undefined}>
                    <h2>
                      <span aria-hidden="true">{council.icon}</span>
                      <span className={styles.councilName}>{council.name}</span>
                      {council.closed && <em className={styles.closedTag}>Applications closed</em>}
                    </h2>
                    <p>{council.description}</p>
                  </section>
                ))}
              </div>
            )}
          </div>

          {isWaitlist && (
            <div className={styles.waitlistBanner}>
              <svg className={styles.waitlistIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24" width="22" height="22">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>
                <strong>Waitlist Form:</strong> You are filling out the waitlist. The initial delegate seats are fully booked.
              </span>
            </div>
          )}

          <div
            id="apply-form"
            className={styles.progressWrap}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-label={`Step ${stepNumber} of ${totalSteps}`}
          >
            <div className={styles.progressMeta}>
              <span>
                Step {stepNumber} of {totalSteps}
              </span>
              <span>{progress}%</span>
            </div>
            <div className={styles.progressTrack}>
              <div className={styles.progressBar} style={{ width: `${progress}%` }} />
            </div>
          </div>

          <form
            className={styles.form}
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              goNext()
            }}
          >
            <div className={styles.hpField} aria-hidden="true">
              <label htmlFor="company_website">Company website</label>
              <input
                id="company_website"
                type="text"
                name="company_website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
              />
            </div>
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <small>{String(stepNumber).padStart(2, '0')}</small>
                {stepLabel(currentSection.sectionTitle)}
              </h2>
              {currentSection.sectionDescription && (
                <div className={styles.sectionDescription}>{currentSection.sectionDescription}</div>
              )}

              <div className={styles.fields}>
                {currentSection.questions.length ? (
                  currentSection.questions.map(renderQuestion)
                ) : (
                  <p className={styles.note}>Please continue to the next section.</p>
                )}
              </div>
            </section>

            {fieldErrorCount > 0 && (
              <p className={styles.errorSummary} role="alert">
                {fieldErrorCount === 1
                  ? '1 answer needs your attention. It is highlighted above.'
                  : `${fieldErrorCount} answers need your attention. They are highlighted above.`}
              </p>
            )}

            {errors.submit && (
              <div className={styles.toastPopup}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                {errors.submit}
              </div>
            )}

            <div className={styles.actions}>
              {sectionHistory.length > 0 ? (
                <button type="button" className={styles.secondaryBtn} onClick={goBack} disabled={isSubmitting}>
                  Back
                </button>
              ) : (
                <span aria-hidden="true" />
              )}
              <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
                {isSubmitting
                  ? (isSubmitStep(currentSectionIndex, answers) ? 'Submitting...' : 'Continuing...')
                  : isSubmitStep(currentSectionIndex, answers)
                    ? (isWaitlist ? 'Join Waitlist' : 'Submit Application')
                    : 'Continue'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {showClosedModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <svg className={styles.modalIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24" width="60" height="60">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h2>Registration Limit Reached</h2>
            <p>{closedModalReason}</p>
            <button
              onClick={() => {
                reloadPage()
              }}
              className={styles.modalBtn}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

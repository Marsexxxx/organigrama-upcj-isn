import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CalendarOff, Loader2, MessageCircle, RefreshCw } from 'lucide-react'
import { useParams, useSearchParams } from 'react-router-dom'
import BrandFooter from '../components/BrandFooter'
import BrandHeader from '../components/BrandHeader'
import BasicInfoStep from '../components/vacancy/BasicInfoStep'
import ResultStep from '../components/vacancy/ResultStep'
import ScreeningStep from '../components/vacancy/ScreeningStep'
import StepProgress from '../components/vacancy/StepProgress'
import VacancyHero from '../components/vacancy/VacancyHero'
import { getVacancyBySlug, submitApplication } from '../services/recruitmentService'
import {
  CORPORATE_CONTACTS,
  isValidAge,
  isValidPhone,
  normalizeChannel,
  sanitizePhone,
  validateBasicInfo,
} from '../utils/formHelpers'
import { evaluateCandidate } from '../utils/screeningEngine'

const INITIAL_BASIC_INFO = {
  nombreCompleto: '',
  telefono: '',
  municipio: '',
  edad: '',
}

const STEP_VARIANTS = {
  enter: (direction) => ({
    x: direction > 0 ? 32 : -32,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction) => ({
    x: direction > 0 ? -32 : 32,
    opacity: 0,
  }),
}

const EASE_OUT = [0.22, 1, 0.36, 1]

export default function VacancyForm() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const canal = normalizeChannel(searchParams.get('src'))

  const [vacancy, setVacancy] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [stepState, setStepState] = useState({ step: 1, direction: 1 })
  const [basicInfo, setBasicInfo] = useState(INITIAL_BASIC_INFO)
  const [basicErrors, setBasicErrors] = useState({})
  const [answers, setAnswers] = useState({})
  const [showScreeningValidation, setShowScreeningValidation] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submissionResult, setSubmissionResult] = useState(null)

  const submitLockRef = useRef(false)
  const { step, direction } = stepState

  useEffect(() => {
    let isCancelled = false

    async function loadVacancy() {
      try {
        const record = await getVacancyBySlug(slug)
        if (isCancelled) return
        setVacancy(record)
        setLoadError('')
      } catch {
        if (isCancelled) return
        setLoadError('No pudimos cargar la información de esta convocatoria.')
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadVacancy()

    return () => {
      isCancelled = true
    }
  }, [slug, reloadKey])

  useEffect(() => {
    if (vacancy?.active !== false && vacancy?.title) {
      document.title = `${vacancy.title} — UPCJ | ASR Group`
      return
    }
    document.title = 'UPCJ | ASR Group — Reclutamiento'
  }, [vacancy])

  function handleRetryLoad() {
    setIsLoading(true)
    setLoadError('')
    setReloadKey((current) => current + 1)
  }

  function handleBasicInfoChange(field, value) {
    setBasicInfo((current) => ({ ...current, [field]: value }))
    setBasicErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function handleNextFromBasicInfo() {
    const { errors, isValid } = validateBasicInfo(basicInfo)
    if (!isValid) {
      setBasicErrors(errors)
      const firstErrorField = Object.keys(errors)[0]
      if (firstErrorField) {
        const element = document.getElementById(firstErrorField)
        element?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        element?.focus({ preventScroll: true })
      }
      return
    }

    setBasicErrors({})
    setStepState({ step: 2, direction: 1 })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSelectAnswer(questionId, optionValue) {
    setAnswers((current) => ({ ...current, [questionId]: optionValue }))
    if (submitError) {
      setSubmitError('')
    }
  }

  function handleBackToBasicInfo() {
    if (isSubmitting) return
    setStepState({ step: 1, direction: -1 })
    setShowScreeningValidation(false)
    setSubmitError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmitApplication() {
    if (!vacancy || submitLockRef.current) return

    const questions = Array.isArray(vacancy.questions) ? vacancy.questions : []
    const firstMissing = questions.find((question) => {
      const value = answers[question.id]
      return value === undefined || value === null || value === ''
    })

    if (firstMissing) {
      setShowScreeningValidation(true)
      const target = document.getElementById(`question-${firstMissing.id}`)
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    submitLockRef.current = true
    setIsSubmitting(true)
    setSubmitError('')

    try {
      const evaluation = evaluateCandidate(vacancy, answers)
      const applicationData = {
        vacancyId: vacancy.id,
        vacancySlug: vacancy.slug,
        vacancyTitle: vacancy.title,
        company: 'UPCJ',
        canal,
        nombreCompleto: basicInfo.nombreCompleto.trim(),
        telefono: sanitizePhone(basicInfo.telefono),
        municipio: basicInfo.municipio.trim(),
        edad: Number(basicInfo.edad),
        respuestas: answers,
        detailedAnswers: evaluation.detailedAnswers,
        resultado: evaluation.resultado,
        motivosFiltro: evaluation.motivosFiltro,
      }

      await submitApplication(applicationData)
      setSubmissionResult(evaluation)
      setStepState({ step: 3, direction: 1 })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setSubmitError(
        error?.message ||
          'No se pudo guardar tu postulación. Verifica tu conexión e inténtalo nuevamente.'
      )
    } finally {
      submitLockRef.current = false
      setIsSubmitting(false)
    }
  }

  const questions = Array.isArray(vacancy?.questions) ? vacancy.questions : []
  const isUnavailable = !vacancy || vacancy.active === false
  const heroVariant = isLoading
    ? 'loading'
    : loadError
      ? 'error'
      : isUnavailable
        ? 'unavailable'
        : 'active'

  const completedBasicFields = [
    String(basicInfo.nombreCompleto ?? '').trim().length >= 3,
    isValidPhone(basicInfo.telefono),
    String(basicInfo.municipio ?? '').trim().length >= 2,
    isValidAge(basicInfo.edad),
  ].filter(Boolean).length

  const answeredQuestionsCount = questions.filter((question) => {
    const value = answers[question.id]
    return value !== undefined && value !== null && value !== ''
  }).length

  const totalUnits = 4 + questions.length
  const completedUnits = completedBasicFields + answeredQuestionsCount
  const liveProgressPercent =
    step === 3
      ? 100
      : Math.min(
          questions.length === 0 ? 80 : 95,
          Math.max(step === 2 ? 40 : 12, Math.round((completedUnits / totalUnits) * 100))
        )

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6F7] text-black">
      <BrandHeader maxWidthClass="max-w-4xl" subtitle="POSTULACIÓN DIRECTA" />

      <VacancyHero vacancy={vacancy} variant={heroVariant} />

      <main className="relative z-20 mx-auto w-full max-w-2xl flex-1 px-4 pb-12 sm:pb-16">
        {isLoading ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="-mt-10 flex flex-col items-center justify-center rounded-2xl border border-[#A7A9AC]/25 bg-white px-6 py-16 text-center shadow-[0_16px_42px_-16px_rgba(0,58,112,0.18)] sm:-mt-12"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D9EA9A]/50 text-[#008F4C]">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
            <p className="mt-4 text-sm font-semibold text-[#003A70]">
              Preparando tu formulario de postulación...
            </p>
            <p className="mt-1 text-xs text-[#636466]">Solo tomará un momento.</p>
          </motion.div>
        ) : loadError ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="-mt-10 rounded-2xl border border-[#DB6B30]/35 bg-white p-6 text-center shadow-[0_16px_42px_-16px_rgba(0,58,112,0.18)] sm:-mt-12 sm:p-9"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DB6B30]/10 text-[#DB6B30]">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-[#003A70] sm:text-xl">
              Error al cargar
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#636466]">{loadError}</p>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.985 }}
              onClick={handleRetryLoad}
              className="mt-6 inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#719949]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Reintentar</span>
            </motion.button>
          </motion.div>
        ) : isUnavailable ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            className="-mt-10 overflow-hidden rounded-2xl border border-[#A7A9AC]/25 bg-white shadow-[0_16px_42px_-16px_rgba(0,58,112,0.18)] sm:-mt-12"
          >
            <div className="h-1 w-full bg-gradient-to-r from-[#003A70] via-[#A4DBE8] to-[#7EC34A]" />
            <div className="p-6 text-center sm:p-10">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#003A70]/8 text-[#003A70]">
                <CalendarOff className="h-8 w-8" strokeWidth={1.9} />
              </div>
              <h2 className="mt-4 text-lg font-extrabold leading-snug text-[#003A70] sm:text-xl">
                Esta convocatoria no se encuentra activa actualmente
              </h2>
              <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#636466]">
                Es posible que el proceso haya concluido o esté en pausa temporal. Si deseas
                conocer las vacantes vigentes en UPCJ (ASR Group), comunícate con nuestro equipo de
                reclutamiento.
              </p>
              <motion.a
                href={`${CORPORATE_CONTACTS.whatsappUrl}?text=${encodeURIComponent(
                  'Hola, equipo de Reclutamiento UPCJ (ASR Group). Quisiera consultar información sobre convocatorias vigentes.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.985 }}
                className="mt-6 inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-5 py-3 text-sm font-bold text-white shadow-[0_10px_24px_-10px_rgba(0,143,76,0.55)] transition-colors hover:bg-[#719949] sm:w-auto"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>Consultar vacantes por WhatsApp ({CORPORATE_CONTACTS.whatsappDisplay})</span>
              </motion.a>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44, delay: 0.1, ease: EASE_OUT }}
            className="-mt-10 overflow-hidden rounded-2xl border border-[#A7A9AC]/25 bg-white shadow-[0_18px_46px_-18px_rgba(0,58,112,0.2)] sm:-mt-12"
          >
            <StepProgress
              currentStep={step}
              progressPercent={liveProgressPercent}
              canNavigateBack={!isSubmitting && step === 2}
              onSelectStep={(targetStep) => {
                if (targetStep === 1 && step === 2) {
                  handleBackToBasicInfo()
                } else if (targetStep === 2 && step === 1) {
                  handleNextFromBasicInfo()
                }
              }}
            />

            <div className="overflow-x-hidden">
              <AnimatePresence mode="wait" custom={direction} initial={false}>
                {step === 1 && (
                  <motion.div
                    key="step-1"
                    custom={direction}
                    variants={STEP_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.24, ease: EASE_OUT }}
                  >
                    <BasicInfoStep
                      values={basicInfo}
                      errors={basicErrors}
                      onChange={handleBasicInfoChange}
                      onNext={handleNextFromBasicInfo}
                    />
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step-2"
                    custom={direction}
                    variants={STEP_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.24, ease: EASE_OUT }}
                  >
                    <ScreeningStep
                      questions={questions}
                      answers={answers}
                      showValidation={showScreeningValidation}
                      submitError={submitError}
                      isSubmitting={isSubmitting}
                      onSelectAnswer={handleSelectAnswer}
                      onBack={handleBackToBasicInfo}
                      onSubmit={handleSubmitApplication}
                    />
                  </motion.div>
                )}

                {step === 3 && submissionResult && (
                  <motion.div
                    key="step-3"
                    custom={direction}
                    variants={STEP_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                  >
                    <ResultStep
                      vacancy={vacancy}
                      applicant={basicInfo}
                      resultado={submissionResult.resultado}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </main>

      <BrandFooter maxWidthClass="max-w-4xl" />
    </div>
  )
}

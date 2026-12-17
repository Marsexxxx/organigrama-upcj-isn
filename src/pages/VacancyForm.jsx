import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Banknote,
  CalendarOff,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { useParams, useSearchParams } from 'react-router-dom'
import BrandFooter from '../components/BrandFooter'
import BrandHeader from '../components/BrandHeader'
import CompanyBadge from '../components/CompanyBadge'
import BasicInfoStep from '../components/vacancy/BasicInfoStep'
import ResultStep from '../components/vacancy/ResultStep'
import ScreeningStep from '../components/vacancy/ScreeningStep'
import StepProgress from '../components/vacancy/StepProgress'
import { getVacancyBySlug, submitApplication } from '../services/recruitmentService'
import {
  CORPORATE_CONTACTS,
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

export default function VacancyForm() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const canal = normalizeChannel(searchParams.get('src'))

  const [vacancy, setVacancy] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [step, setStep] = useState(1)
  const [basicInfo, setBasicInfo] = useState(INITIAL_BASIC_INFO)
  const [basicErrors, setBasicErrors] = useState({})
  const [answers, setAnswers] = useState({})
  const [showScreeningValidation, setShowScreeningValidation] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submissionResult, setSubmissionResult] = useState(null)

  const submitLockRef = useRef(false)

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
      document.title = `${vacancy.title} — ASR Group (UPCJ)`
      return
    }
    document.title = 'Convocatoria — ASR Group (UPCJ)'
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
    setStep(2)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSelectAnswer(questionId, optionValue) {
    setAnswers((current) => ({ ...current, [questionId]: optionValue }))
    if (submitError) {
      setSubmitError('')
    }
  }

  function handleBackToBasicInfo() {
    setStep(1)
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
      setStep(3)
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

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6F7] text-black">
      <BrandHeader
        maxWidthClass="max-w-2xl"
        title="ASR Group — Unión de Productores de Caña de Joachín (UPCJ)"
        subtitle="Formulario de pre-filtro y postulación"
      />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5 sm:py-7">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#A7A9AC]/40 bg-white px-6 py-14 text-center shadow-xs">
            <Loader2 className="h-8 w-8 animate-spin text-[#008F4C]" />
            <p className="mt-3 text-sm font-medium text-[#636466]">Cargando convocatoria...</p>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-[#DB6B30]/40 bg-white p-6 text-center shadow-xs sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DB6B30]/10 text-[#DB6B30]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-3 text-lg font-bold text-black">Error al cargar</h1>
            <p className="mt-1 text-sm text-[#636466]">{loadError}</p>
            <button
              type="button"
              onClick={handleRetryLoad}
              className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#719949]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Reintentar</span>
            </button>
          </div>
        ) : isUnavailable ? (
          <div className="rounded-2xl border border-[#A7A9AC]/40 bg-white p-6 text-center shadow-xs sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F6F7] text-[#636466]">
              <CalendarOff className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-lg font-bold text-black sm:text-xl">
              Esta convocatoria no se encuentra disponible actualmente
            </h1>
            <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#636466]">
              Si deseas información sobre los procesos activos de reclutamiento en UPCJ (ASR Group),
              comunícate directamente por WhatsApp con nuestro equipo.
            </p>
            <a
              href={`${CORPORATE_CONTACTS.whatsappUrl}?text=${encodeURIComponent(
                'Hola, equipo de Reclutamiento UPCJ (ASR Group). Quisiera consultar información sobre convocatorias vigentes.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#719949] sm:w-auto"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>Escribir por WhatsApp ({CORPORATE_CONTACTS.whatsappDisplay})</span>
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#A7A9AC]/40 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                <CompanyBadge label="UPCJ" />
                {vacancy.category && (
                  <span className="rounded-md bg-[#F5F6F7] px-2 py-0.5 text-[11px] font-medium text-[#636466]">
                    {vacancy.category}
                  </span>
                )}
              </div>

              <h1 className="mt-2.5 text-xl font-bold leading-snug text-black sm:text-2xl">
                {vacancy.title}
              </h1>

              <div className="mt-3 space-y-2 text-sm text-[#636466]">
                {vacancy.location && (
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#636466]" />
                    <span>{vacancy.location}</span>
                  </p>
                )}

                {vacancy.zones && (
                  <p className="flex items-start gap-2">
                    <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-[#636466]" />
                    <span>Zonas: {vacancy.zones}</span>
                  </p>
                )}

                {vacancy.showSalary === true && vacancy.salarySummary && (
                  <p className="flex items-start gap-2 font-semibold text-black">
                    <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-[#008F4C]" />
                    <span>{vacancy.salarySummary}</span>
                  </p>
                )}

                {vacancy.benefitsSummary && (
                  <p className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#719949]" />
                    <span>{vacancy.benefitsSummary}</span>
                  </p>
                )}
              </div>
            </section>

            <StepProgress currentStep={step} />

            {step === 1 && (
              <BasicInfoStep
                values={basicInfo}
                errors={basicErrors}
                onChange={handleBasicInfoChange}
                onNext={handleNextFromBasicInfo}
              />
            )}

            {step === 2 && (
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
            )}

            {step === 3 && submissionResult && (
              <ResultStep
                vacancy={vacancy}
                applicant={basicInfo}
                resultado={submissionResult.resultado}
              />
            )}
          </div>
        )}
      </main>

      <BrandFooter maxWidthClass="max-w-2xl" />
    </div>
  )
}

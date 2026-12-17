import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import { AlertCircle, Lock, ShieldCheck } from 'lucide-react'
import BrandHeader from '../components/BrandHeader'
import BrandLogo from '../components/BrandLogo'
import AdminHeader from '../components/admin/AdminHeader'
import CandidatesTab from '../components/admin/CandidatesTab'
import SheetsConfigTab from '../components/admin/SheetsConfigTab'
import VacanciesTab from '../components/admin/VacanciesTab'
import { isFirebaseConfigured } from '../lib/firebase'
import {
  deleteApplication,
  deleteVacancy,
  ensureSeedVacancies,
  getAllVacancies,
  getIntegrationsConfig,
  saveVacancy,
  subscribeToApplications,
  toggleVacancyActive,
  updateApplication,
} from '../services/recruitmentService'

const ADMIN_SESSION_KEY = 'asr_recruitment_admin_auth'

function getExpectedPin() {
  const configured = String(import.meta.env.VITE_ADMIN_PIN ?? '').trim()
  return configured || '2627'
}

function readInitialAuthState() {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true'
  } catch {
    return false
  }
}

function AuthenticatedAdmin({ onLogout }) {
  const [activeTab, setActiveTab] = useState('candidates')
  const [vacancies, setVacancies] = useState([])
  const [vacanciesLoading, setVacanciesLoading] = useState(true)
  const [vacanciesError, setVacanciesError] = useState('')
  const [applications, setApplications] = useState([])
  const [applicationsLoading, setApplicationsLoading] = useState(true)
  const [applicationsError, setApplicationsError] = useState('')
  const [appsRetryKey, setAppsRetryKey] = useState(0)
  const [webhookEnabled, setWebhookEnabled] = useState(false)

  const refreshVacancies = useCallback(async () => {
    try {
      const list = await getAllVacancies()
      setVacancies(list)
      setVacanciesError('')
    } catch (error) {
      setVacanciesError(error?.message || 'No pudimos cargar el catálogo de vacantes.')
    } finally {
      setVacanciesLoading(false)
    }
  }, [])

  useEffect(() => {
    document.title = 'UPCJ | ASR Group — Reclutamiento'
    let isCancelled = false

    async function loadInitialData() {
      try {
        await ensureSeedVacancies()
        const list = await getAllVacancies()
        if (isCancelled) return
        setVacancies(list)
        setVacanciesError('')
      } catch (error) {
        if (isCancelled) return
        setVacanciesError(error?.message || 'No pudimos cargar el catálogo de vacantes.')
      } finally {
        if (!isCancelled) {
          setVacanciesLoading(false)
        }
      }
    }

    void loadInitialData()

    getIntegrationsConfig()
      .then((config) => {
        if (!isCancelled) {
          setWebhookEnabled(Boolean(config.webhookEnabled))
        }
      })
      .catch(() => {})

    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeToApplications(
      (items) => {
        setApplications(items)
        setApplicationsError('')
        setApplicationsLoading(false)
      },
      (error) => {
        setApplicationsError(
          error?.message || 'No pudimos conectar con las postulaciones en tiempo real.'
        )
        setApplicationsLoading(false)
      }
    )

    return () => {
      unsubscribe()
    }
  }, [appsRetryKey])

  function handleRetryVacancies() {
    setVacanciesLoading(true)
    setVacanciesError('')
    void refreshVacancies()
  }

  function handleRetryApplications() {
    setApplicationsLoading(true)
    setApplicationsError('')
    setAppsRetryKey((current) => current + 1)
  }

  async function handleUpdateStage(applicationId, etapa) {
    await updateApplication(applicationId, { etapa })
  }

  async function handleUpdateNotes(applicationId, notas) {
    await updateApplication(applicationId, { notas })
  }

  async function handleDeleteApplication(applicationId) {
    await deleteApplication(applicationId)
  }

  async function handleSaveVacancy(vacancyData) {
    await saveVacancy(vacancyData)
    await refreshVacancies()
  }

  async function handleDeleteVacancy(vacancyId) {
    await deleteVacancy(vacancyId)
    setVacancies((current) => current.filter((item) => item.id !== vacancyId))
  }

  async function handleToggleVacancyActive(vacancyId, active) {
    await toggleVacancyActive(vacancyId, active)
    setVacancies((current) =>
      current.map((item) => (item.id === vacancyId ? { ...item, active } : item))
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6F7] text-black">
      <AdminHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={onLogout}
        candidatesCount={applications.length}
        vacanciesCount={vacancies.length}
        webhookEnabled={webhookEnabled}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        {!isFirebaseConfigured && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 px-4 py-3 text-xs font-semibold text-[#DB6B30] sm:text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Firebase Firestore no está configurado en las variables de entorno. Las acciones de
              guardado y la lectura en tiempo real permanecerán deshabilitadas hasta configurarlo.
            </span>
          </div>
        )}

        {activeTab === 'candidates' && (
          <CandidatesTab
            applications={applications}
            vacancies={vacancies}
            isLoading={applicationsLoading}
            error={applicationsError}
            onUpdateStage={handleUpdateStage}
            onUpdateNotes={handleUpdateNotes}
            onDeleteApplication={handleDeleteApplication}
            onRetry={handleRetryApplications}
          />
        )}

        {activeTab === 'vacancies' && (
          <VacanciesTab
            vacancies={vacancies}
            applications={applications}
            isLoading={vacanciesLoading}
            error={vacanciesError}
            onReload={handleRetryVacancies}
            onSaveVacancy={handleSaveVacancy}
            onDeleteVacancy={handleDeleteVacancy}
            onToggleActive={handleToggleVacancyActive}
          />
        )}

        {activeTab === 'sheets' && <SheetsConfigTab onStatusChange={setWebhookEnabled} />}
      </main>
    </div>
  )
}

export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(readInitialAuthState)
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const cardControls = useAnimationControls()

  useEffect(() => {
    if (!isAuthenticated) {
      document.title = 'Acceso Administrador — UPCJ | ASR Group'
    }
  }, [isAuthenticated])

  function triggerShake() {
    void cardControls.start({
      x: [0, -10, 10, -8, 8, -4, 4, 0],
      transition: { duration: 0.42, ease: 'easeInOut' },
    })
  }

  function handleLogin(event) {
    event.preventDefault()
    const enteredPin = pin.trim()

    if (!enteredPin) {
      setError('Ingresa el PIN de acceso.')
      triggerShake()
      return
    }

    if (enteredPin !== getExpectedPin()) {
      setError('PIN incorrecto. Verifica e inténtalo de nuevo.')
      triggerShake()
      return
    }

    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true')
    } catch {
      setError('')
    }

    setPin('')
    setError('')
    setIsAuthenticated(true)
  }

  function handleLogout() {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY)
    } catch {
      setError('')
    }

    setPin('')
    setError('')
    setIsAuthenticated(false)
  }

  if (isAuthenticated) {
    return <AuthenticatedAdmin onLogout={handleLogout} />
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6F7] text-black">
      <BrandHeader maxWidthClass="max-w-5xl" subtitle="SISTEMA DE PRE-FILTRO" />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            animate={cardControls}
            className="overflow-hidden rounded-2xl border border-[#A7A9AC]/30 bg-white shadow-[0_18px_44px_-18px_rgba(0,58,112,0.18)]"
          >
            <div className="h-1 w-full bg-gradient-to-r from-[#BCD853] via-[#7EC34A] to-[#008F4C]" />
            <div className="p-6 sm:p-8">
              <div className="flex flex-col items-center">
                <div className="flex items-center justify-center rounded-2xl border border-[#A7A9AC]/25 bg-[#F5F6F7]/70 px-4 py-3">
                  <BrandLogo imgClassName="h-11 w-auto object-contain" fallbackClassName="h-11 w-11" />
                </div>

                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#A4DBE8]/70 bg-[#A4DBE8]/20 px-3 py-1 text-[10px] font-bold tracking-[0.12em] text-[#003A70] uppercase">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#008F4C]" />
                  <span>Acceso privado • UPCJ</span>
                </span>
              </div>

              <div className="mt-3.5 text-center">
                <h1 className="text-xl font-extrabold tracking-tight text-[#003A70] sm:text-2xl">
                  Panel de Administración
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-[#636466]">
                  Uso exclusivo para el equipo de Reclutamiento UPCJ (ASR Group).
                </p>
              </div>

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="admin-pin" className="block text-sm font-semibold text-[#003A70]">
                    PIN de acceso
                  </label>
                  <div className="group relative mt-1.5">
                    <Lock
                      className={`pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 transition-colors ${
                        error ? 'text-[#DB6B30]' : 'text-[#636466] group-focus-within:text-[#008F4C]'
                      }`}
                    />
                    <input
                      id="admin-pin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="current-password"
                      placeholder="Ingresa tu PIN"
                      value={pin}
                      onChange={(event) => {
                        setPin(event.target.value)
                        if (error) setError('')
                      }}
                      aria-invalid={Boolean(error)}
                      className={`block min-h-[50px] w-full rounded-xl border-2 bg-white px-10 text-center text-base font-semibold tracking-[0.28em] text-[#003A70] placeholder:font-normal placeholder:tracking-normal placeholder:text-[#A7A9AC] transition-all focus:outline-none focus:ring-4 ${
                        error
                          ? 'border-[#DB6B30] focus:border-[#DB6B30] focus:ring-[#DB6B30]/15'
                          : 'border-[#A7A9AC]/45 hover:border-[#A7A9AC]/80 focus:border-[#008F4C] focus:ring-[#008F4C]/15'
                      }`}
                    />
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {error && (
                    <motion.div
                      role="alert"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="flex items-center gap-2 rounded-xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 px-3.5 py-2.5 text-xs font-semibold text-[#DB6B30]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#008F4C] px-4 py-3 text-sm font-bold text-white shadow-[0_10px_22px_-10px_rgba(0,143,76,0.55)] transition-colors hover:bg-[#719949] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-2"
                >
                  Ingresar al panel
                </motion.button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      </main>
    </div>
  )
}

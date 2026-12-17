import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Lock } from 'lucide-react'
import BrandHeader from '../components/BrandHeader'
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
    document.title = 'Administrador de Pre-Filtro y Candidatos — ASR Group (UPCJ)'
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

  useEffect(() => {
    if (!isAuthenticated) {
      document.title = 'Acceso Administrador — ASR Group (UPCJ)'
    }
  }, [isAuthenticated])

  function handleLogin(event) {
    event.preventDefault()
    const enteredPin = pin.trim()

    if (!enteredPin) {
      setError('Ingresa el PIN de acceso.')
      return
    }

    if (enteredPin !== getExpectedPin()) {
      setError('PIN incorrecto. Verifica e inténtalo de nuevo.')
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
      <BrandHeader
        maxWidthClass="max-w-5xl"
        title="ASR Group — Unión de Productores de Caña de Joachín (UPCJ)"
        subtitle="Administrador de Pre-Filtro y Candidatos"
      />

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <div className="rounded-2xl border border-[#A7A9AC]/45 bg-white p-6 shadow-xs sm:p-7">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#008F4C]/10 text-[#008F4C]">
            <Lock className="h-6 w-6" />
          </div>

          <div className="mt-4 text-center">
            <h1 className="text-xl font-bold text-black">Panel de Administración</h1>
            <p className="mt-1 text-sm text-[#636466]">
              Acceso exclusivo para el equipo de Reclutamiento UPCJ (ASR Group).
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-pin" className="block text-sm font-semibold text-black">
                PIN de acceso
              </label>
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
                className={`mt-1.5 block min-h-[48px] w-full rounded-xl border bg-white px-3.5 text-center text-base tracking-[0.25em] text-black placeholder:tracking-normal placeholder:text-[#A7A9AC] transition focus:outline-none focus:ring-2 ${
                  error
                    ? 'border-[#DB6B30] focus:border-[#DB6B30] focus:ring-[#DB6B30]/20'
                    : 'border-[#A7A9AC]/70 focus:border-[#008F4C] focus:ring-[#008F4C]/20'
                }`}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 px-3 py-2.5 text-xs font-medium text-[#DB6B30]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#008F4C] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#719949] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-2"
            >
              Ingresar al panel
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}

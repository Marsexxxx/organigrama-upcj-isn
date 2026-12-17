import { useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import {
  AlertCircle,
  Download,
  Eye,
  FilterX,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react'
import CandidateDrawer from './CandidateDrawer'
import ResultBadge from './ResultBadge'
import { exportApplicationsToCsv } from '../../utils/exportCsv'
import {
  APPLICATION_STAGES,
  CHANNEL_OPTIONS,
  RESULT_OPTIONS,
  buildCandidateWhatsAppUrl,
  formatPhoneDisplay,
  formatShortDate,
  normalizeChannel,
} from '../../utils/formHelpers'

function getStageSelectStyle(stage) {
  if (stage === 'Contratado') {
    return 'border-[#008F4C]/55 bg-[#D9EA9A]/35 text-[#008F4C]'
  }
  if (stage === 'Citado / Prueba') {
    return 'border-[#7EC34A] bg-[#D9EA9A]/20 text-black'
  }
  if (stage === 'Contactado') {
    return 'border-[#A7A9AC] bg-[#F5F6F7] text-black'
  }
  if (stage === 'Descartado') {
    return 'border-[#DB6B30]/45 bg-[#DB6B30]/5 text-[#DB6B30]'
  }
  return 'border-[#A7A9AC]/70 bg-white text-black'
}

export default function CandidatesTab({
  applications,
  vacancies,
  isLoading,
  error,
  onUpdateStage,
  onUpdateNotes,
  onDeleteApplication,
  onRetry,
}) {
  const [vacancyFilter, setVacancyFilter] = useState('ALL')
  const [resultFilter, setResultFilter] = useState('ALL')
  const [stageFilter, setStageFilter] = useState('ALL')
  const [channelFilter, setChannelFilter] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCandidateId, setSelectedCandidateId] = useState(null)
  const [updatingStageMap, setUpdatingStageMap] = useState({})
  const [actionError, setActionError] = useState('')

  const vacancyOptions = useMemo(() => {
    const map = new Map()
    for (const vacancy of vacancies) {
      const key = vacancy.id || vacancy.slug
      if (!key) continue
      map.set(key, vacancy.title || key)
    }
    for (const app of applications) {
      const key = app.vacancyId || app.vacancySlug
      if (!key || map.has(key)) continue
      map.set(key, app.vacancyTitle || key)
    }
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }))
  }, [vacancies, applications])

  const channelOptions = useMemo(() => {
    const set = new Set(CHANNEL_OPTIONS)
    for (const app of applications) {
      set.add(normalizeChannel(app.canal))
    }
    return Array.from(set)
  }, [applications])

  const scopedByVacancy = useMemo(() => {
    if (vacancyFilter === 'ALL') return applications
    return applications.filter(
      (app) => app.vacancyId === vacancyFilter || app.vacancySlug === vacancyFilter
    )
  }, [applications, vacancyFilter])

  const kpis = useMemo(() => {
    let aptos = 0
    let revisar = 0
    let noAptos = 0
    let contratados = 0
    let aptosSinContactar = 0

    for (const app of scopedByVacancy) {
      const resultado = String(app.resultado ?? '').toUpperCase()
      const etapa = APPLICATION_STAGES.includes(app.etapa) ? app.etapa : 'Nuevo'
      if (resultado === 'APTO') {
        aptos += 1
        if (etapa === 'Nuevo') aptosSinContactar += 1
      } else if (resultado === 'REVISAR') {
        revisar += 1
      } else if (resultado === 'NO APTO') {
        noAptos += 1
      }
      if (etapa === 'Contratado') {
        contratados += 1
      }
    }

    return {
      total: scopedByVacancy.length,
      aptos,
      revisar,
      noAptos,
      contratados,
      aptosSinContactar,
    }
  }, [scopedByVacancy])

  const filteredApplications = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase()
    const searchDigits = searchQuery.replace(/\D/g, '')

    return scopedByVacancy.filter((app) => {
      if (resultFilter !== 'ALL' && String(app.resultado ?? '').toUpperCase() !== resultFilter) {
        return false
      }

      const stage = APPLICATION_STAGES.includes(app.etapa) ? app.etapa : 'Nuevo'
      if (stageFilter !== 'ALL' && stage !== stageFilter) {
        return false
      }

      if (channelFilter !== 'ALL' && normalizeChannel(app.canal) !== channelFilter) {
        return false
      }

      if (normalizedSearch) {
        const name = String(app.nombreCompleto ?? '').toLowerCase()
        const municipio = String(app.municipio ?? '').toLowerCase()
        const phoneRaw = String(app.telefono ?? '').toLowerCase()
        const phoneDigits = String(app.telefono ?? '').replace(/\D/g, '')

        const matchesText =
          name.includes(normalizedSearch) ||
          municipio.includes(normalizedSearch) ||
          phoneRaw.includes(normalizedSearch)
        const matchesDigits = searchDigits.length > 0 && phoneDigits.includes(searchDigits)

        if (!matchesText && !matchesDigits) {
          return false
        }
      }

      return true
    })
  }, [scopedByVacancy, resultFilter, stageFilter, channelFilter, searchQuery])

  const selectedCandidate = useMemo(() => {
    if (!selectedCandidateId) return null
    return applications.find((app) => app.id === selectedCandidateId) || null
  }, [applications, selectedCandidateId])

  const isQuickAptosActive = resultFilter === 'APTO' && stageFilter === 'Nuevo'
  const hasActiveFilters =
    vacancyFilter !== 'ALL' ||
    resultFilter !== 'ALL' ||
    stageFilter !== 'ALL' ||
    channelFilter !== 'ALL' ||
    searchQuery.trim() !== ''

  function handleToggleQuickAptos() {
    if (isQuickAptosActive) {
      setResultFilter('ALL')
      setStageFilter('ALL')
      return
    }
    setResultFilter('APTO')
    setStageFilter('Nuevo')
  }

  function handleResetFilters() {
    setVacancyFilter('ALL')
    setResultFilter('ALL')
    setStageFilter('ALL')
    setChannelFilter('ALL')
    setSearchQuery('')
  }

  async function handleStageChange(applicationId, nextStage) {
    setActionError('')
    setUpdatingStageMap((current) => ({ ...current, [applicationId]: true }))
    try {
      await onUpdateStage(applicationId, nextStage)
    } catch (err) {
      setActionError(err?.message || 'No se pudo actualizar la etapa del candidato.')
      throw err
    } finally {
      setUpdatingStageMap((current) => {
        const next = { ...current }
        delete next[applicationId]
        return next
      })
    }
  }

  async function handleDelete(applicationId) {
    setActionError('')
    await onDeleteApplication(applicationId)
    if (selectedCandidateId === applicationId) {
      setSelectedCandidateId(null)
    }
  }

  function handleExportCsv() {
    if (filteredApplications.length === 0) return
    exportApplicationsToCsv(filteredApplications)
  }

  const kpiCards = [
    {
      label: 'Total postulados',
      value: kpis.total,
      borderClass: 'border-[#003A70]/25 hover:border-[#003A70]/50',
      barClass: 'bg-[#003A70]',
      valueClass: 'text-[#003A70]',
    },
    {
      label: 'APTOS',
      value: kpis.aptos,
      borderClass: 'border-[#008F4C]/30 hover:border-[#008F4C]/55',
      barClass: 'bg-[#008F4C]',
      valueClass: 'text-[#008F4C]',
    },
    {
      label: 'Por Revisar',
      value: kpis.revisar,
      borderClass: 'border-[#FFDD09]/85 hover:border-[#FFDD09]',
      barClass: 'bg-[#FFDD09]',
      valueClass: 'text-[#003A70]',
    },
    {
      label: 'No Aptos',
      value: kpis.noAptos,
      borderClass: 'border-[#DB6B30]/35 hover:border-[#DB6B30]/60',
      barClass: 'bg-[#DB6B30]',
      valueClass: 'text-[#DB6B30]',
    },
    {
      label: 'Contratados',
      value: kpis.contratados,
      borderClass: 'border-[#7EC34A]/55 hover:border-[#7EC34A]',
      barClass: 'bg-[#7EC34A]',
      valueClass: 'text-[#719949]',
    },
  ]

  return (
    <div className="space-y-4">
      <section aria-label="Resumen de candidatos" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className={`relative overflow-hidden rounded-2xl border bg-white px-4 py-4 shadow-[0_2px_10px_-4px_rgba(0,58,112,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-12px_rgba(0,58,112,0.2)] ${card.borderClass}`}
          >
            <span className={`absolute inset-x-0 top-0 h-1 ${card.barClass}`} />
            <p className="text-xs font-semibold text-[#636466]">{card.label}</p>
            <p className={`mt-1 text-2xl font-extrabold tabular-nums leading-tight sm:text-[1.7rem] ${card.valueClass}`}>
              {isLoading ? '—' : card.value}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-[#A7A9AC]/35 bg-white p-4 shadow-[0_2px_10px_-4px_rgba(0,58,112,0.08)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={isQuickAptosActive}
              onClick={handleToggleQuickAptos}
              className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                isQuickAptosActive
                  ? 'border-[#008F4C] bg-[#008F4C] text-white shadow-xs'
                  : 'border-[#008F4C]/45 bg-[#D9EA9A]/35 text-[#008F4C] hover:bg-[#D9EA9A]/60'
              }`}
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>Solo APTOS sin contactar</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums leading-none ${
                  isQuickAptosActive ? 'bg-white/20 text-white' : 'bg-white text-[#008F4C]'
                }`}
              >
                {kpis.aptosSinContactar}
              </span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#A7A9AC]/55 bg-white px-3 py-2 text-xs font-semibold text-[#636466] transition hover:border-black hover:text-black"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>Limpiar filtros</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredApplications.length === 0}
            className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#008F4C]/50 bg-white px-3.5 py-2 text-xs font-semibold text-[#008F4C] transition hover:bg-[#008F4C] hover:text-white disabled:cursor-not-allowed disabled:border-[#A7A9AC]/40 disabled:text-[#A7A9AC] disabled:hover:bg-white sm:text-sm"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Exportar CSV (Excel / Sheets)</span>
          </button>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label htmlFor="filter-vacancy" className="sr-only">
              Filtrar por vacante
            </label>
            <select
              id="filter-vacancy"
              value={vacancyFilter}
              onChange={(event) => setVacancyFilter(event.target.value)}
              className="block min-h-[40px] w-full rounded-xl border border-[#A7A9AC]/65 bg-white px-3 text-xs font-medium text-black transition focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20 sm:text-sm"
            >
              <option value="ALL">Todas las vacantes</option>
              {vacancyOptions.map((vacancy) => (
                <option key={vacancy.id} value={vacancy.id}>
                  {vacancy.title}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-result" className="sr-only">
              Filtrar por resultado
            </label>
            <select
              id="filter-result"
              value={resultFilter}
              onChange={(event) => setResultFilter(event.target.value)}
              className="block min-h-[40px] w-full rounded-xl border border-[#A7A9AC]/65 bg-white px-3 text-xs font-medium text-black transition focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20 sm:text-sm"
            >
              <option value="ALL">Resultado: Todos</option>
              {RESULT_OPTIONS.map((result) => (
                <option key={result} value={result}>
                  {result}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-stage" className="sr-only">
              Filtrar por etapa
            </label>
            <select
              id="filter-stage"
              value={stageFilter}
              onChange={(event) => setStageFilter(event.target.value)}
              className="block min-h-[40px] w-full rounded-xl border border-[#A7A9AC]/65 bg-white px-3 text-xs font-medium text-black transition focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20 sm:text-sm"
            >
              <option value="ALL">Etapa: Todas</option>
              {APPLICATION_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-channel" className="sr-only">
              Filtrar por canal
            </label>
            <select
              id="filter-channel"
              value={channelFilter}
              onChange={(event) => setChannelFilter(event.target.value)}
              className="block min-h-[40px] w-full rounded-xl border border-[#A7A9AC]/65 bg-white px-3 text-xs font-medium text-black transition focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20 sm:text-sm"
            >
              <option value="ALL">Canal: Todos</option>
              {channelOptions.map((channel) => (
                <option key={channel} value={channel}>
                  {channel}
                </option>
              ))}
            </select>
          </div>

          <div className="relative sm:col-span-2 lg:col-span-3">
            <label htmlFor="filter-search" className="sr-only">
              Buscar candidato
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#636466]" />
            <input
              id="filter-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Buscar nombre, teléfono o municipio..."
              className="block min-h-[40px] w-full rounded-xl border border-[#A7A9AC]/65 bg-white pr-3 pl-9 text-xs text-black placeholder:text-[#A7A9AC] transition focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20 sm:text-sm"
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-[#636466]">
          <p className="tabular-nums">
            Mostrando <span className="font-bold text-[#003A70]">{filteredApplications.length}</span> de{' '}
            <span className="font-bold text-[#003A70]">{applications.length}</span> candidatos
          </p>
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 px-4 py-3 text-xs font-medium text-[#DB6B30] sm:text-sm"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#A7A9AC]/40 bg-white px-6 py-14 text-center shadow-2xs">
          <Loader2 className="h-7 w-7 animate-spin text-[#008F4C]" />
          <p className="mt-3 text-sm font-medium text-[#636466]">
            Cargando candidatos en tiempo real...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[#DB6B30]/40 bg-white p-8 text-center shadow-2xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DB6B30]/10 text-[#DB6B30]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-[#003A70]">Error al cargar candidatos</h2>
          <p className="mt-1 text-sm text-[#636466]">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[#008F4C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#719949]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reintentar</span>
            </button>
          )}
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="rounded-2xl border border-[#A7A9AC]/40 bg-white p-8 text-center shadow-2xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F6F7] text-[#636466]">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-[#003A70]">
            {applications.length === 0
              ? 'Aún no hay postulaciones registradas'
              : 'No se encontraron candidatos con esos filtros'}
          </h2>
          <p className="mt-1 text-sm text-[#636466]">
            {applications.length === 0
              ? 'Comparte los enlaces desde la pestaña Mis Vacantes y Links para comenzar a recibir registros.'
              : 'Prueba ajustando o limpiando los filtros activos.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-[#A7A9AC] bg-white px-4 py-2 text-xs font-semibold text-black transition hover:border-[#008F4C] hover:text-[#008F4C]"
            >
              <FilterX className="h-3.5 w-3.5" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-[#A7A9AC]/35 bg-white shadow-[0_2px_12px_-4px_rgba(0,58,112,0.08)] lg:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#A7A9AC]/30 text-left text-sm">
                <thead className="bg-[#F5F6F7] text-[11px] font-bold tracking-wide text-[#003A70]/80 uppercase">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Resultado
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Candidato
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Vacante / Canal
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Fecha
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Etapa
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#A7A9AC]/25 bg-white">
                  {filteredApplications.map((app) => {
                    const currentStage = APPLICATION_STAGES.includes(app.etapa) ? app.etapa : 'Nuevo'
                    const isUpdating = Boolean(updatingStageMap[app.id])
                    const whatsappUrl = buildCandidateWhatsAppUrl(app)
                    const formattedPhone = formatPhoneDisplay(app.telefono) || app.telefono || 'Sin teléfono'

                    return (
                      <tr key={app.id} className="transition hover:bg-[#D9EA9A]/15">
                        <td className="whitespace-nowrap px-4 py-3.5 align-top">
                          <ResultBadge resultado={app.resultado} />
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <p className="font-bold text-black">{app.nombreCompleto || 'Sin nombre'}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#636466]">
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Phone className="h-3 w-3 shrink-0" />
                              {formattedPhone}
                            </span>
                            {app.municipio && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 shrink-0" />
                                {app.municipio}
                              </span>
                            )}
                            {app.edad ? <span>{app.edad} años</span> : null}
                          </div>
                        </td>

                        <td className="max-w-xs px-4 py-3.5 align-top">
                          <p className="line-clamp-2 text-xs font-bold leading-snug text-[#003A70]">
                            {app.vacancyTitle || 'Vacante'}
                          </p>
                          <span className="mt-1 inline-flex rounded-md bg-[#F5F6F7] px-2 py-0.5 text-[11px] font-medium text-[#636466]">
                            {normalizeChannel(app.canal)}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs tabular-nums text-[#636466]">
                          {formatShortDate(app.createdAt)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 align-top">
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Etapa de ${app.nombreCompleto || 'candidato'}`}
                              value={currentStage}
                              disabled={isUpdating}
                              onChange={(event) => {
                                void handleStageChange(app.id, event.target.value).catch(() => {})
                              }}
                              className={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 text-xs font-semibold transition focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20 disabled:cursor-wait disabled:opacity-60 ${getStageSelectStyle(currentStage)}`}
                            >
                              {APPLICATION_STAGES.map((stage) => (
                                <option key={stage} value={stage}>
                                  {stage}
                                </option>
                              ))}
                            </select>
                            {isUpdating && (
                              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#008F4C]" />
                            )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {whatsappUrl && (
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Contactar por WhatsApp"
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#008F4C] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#719949]"
                              >
                                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedCandidateId(app.id)}
                              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#A7A9AC]/70 bg-white px-2.5 py-1.5 text-xs font-semibold text-black transition hover:border-[#008F4C] hover:bg-[#D9EA9A]/25"
                            >
                              <Eye className="h-3.5 w-3.5 shrink-0 text-[#636466]" />
                              <span>Ver detalle</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 lg:hidden">
            {filteredApplications.map((app) => {
              const currentStage = APPLICATION_STAGES.includes(app.etapa) ? app.etapa : 'Nuevo'
              const isUpdating = Boolean(updatingStageMap[app.id])
              const whatsappUrl = buildCandidateWhatsAppUrl(app)
              const formattedPhone = formatPhoneDisplay(app.telefono) || app.telefono || 'Sin teléfono'

              return (
                <article
                  key={app.id}
                  className="rounded-2xl border border-[#A7A9AC]/40 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ResultBadge resultado={app.resultado} />
                      <span className="rounded-md bg-[#F5F6F7] px-2 py-0.5 text-[11px] font-medium text-[#636466]">
                        {normalizeChannel(app.canal)}
                      </span>
                    </div>
                    <span className="text-[11px] tabular-nums text-[#636466]">
                      {formatShortDate(app.createdAt)}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-base font-bold text-black">
                    {app.nombreCompleto || 'Sin nombre'}
                  </h3>
                  <p className="mt-0.5 text-xs font-bold text-[#003A70]">
                    {app.vacancyTitle || 'Vacante'}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#636466]">
                    <span className="inline-flex items-center gap-1 font-medium text-black tabular-nums">
                      <Phone className="h-3.5 w-3.5 text-[#008F4C]" />
                      {formattedPhone}
                    </span>
                    {app.municipio && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {app.municipio}
                      </span>
                    )}
                    {app.edad ? <span>{app.edad} años</span> : null}
                  </div>

                  <div className="mt-3.5 flex items-center gap-2 border-t border-[#A7A9AC]/25 pt-3">
                    <label htmlFor={`mobile-stage-${app.id}`} className="text-xs font-semibold text-[#636466]">
                      Etapa:
                    </label>
                    <select
                      id={`mobile-stage-${app.id}`}
                      value={currentStage}
                      disabled={isUpdating}
                      onChange={(event) => {
                        void handleStageChange(app.id, event.target.value).catch(() => {})
                      }}
                      className={`min-h-[36px] flex-1 rounded-lg border px-2.5 text-xs font-semibold transition focus:border-[#008F4C] focus:outline-none disabled:opacity-60 ${getStageSelectStyle(currentStage)}`}
                    >
                      {APPLICATION_STAGES.map((stage) => (
                        <option key={stage} value={stage}>
                          {stage}
                        </option>
                      ))}
                    </select>
                    {isUpdating && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#008F4C]" />}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {whatsappUrl ? (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#008F4C] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#719949]"
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" />
                        <span>WhatsApp</span>
                      </a>
                    ) : (
                      <span className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#F5F6F7] px-3 text-xs text-[#A7A9AC]">
                        Sin WhatsApp
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedCandidateId(app.id)}
                      className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#A7A9AC]/70 bg-white px-3 py-2 text-xs font-semibold text-black transition hover:border-[#008F4C] hover:bg-[#D9EA9A]/25"
                    >
                      <Eye className="h-4 w-4 shrink-0 text-[#636466]" />
                      <span>Ver detalle</span>
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}

      <AnimatePresence>
        {selectedCandidate && (
          <CandidateDrawer
            key={selectedCandidate.id}
            application={selectedCandidate}
            onClose={() => setSelectedCandidateId(null)}
            onUpdateStage={handleStageChange}
            onUpdateNotes={onUpdateNotes}
            onDelete={handleDelete}
            isUpdatingStage={Boolean(updatingStageMap[selectedCandidate.id])}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

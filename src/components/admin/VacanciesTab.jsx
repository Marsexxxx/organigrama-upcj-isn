import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import {
  AlertCircle,
  Briefcase,
  Check,
  Copy,
  CopyPlus,
  ExternalLink,
  HelpCircle,
  Link2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react'
import VacancyEditorModal from './VacancyEditorModal'
import { copyTextToClipboard, slugify } from '../../utils/formHelpers'

const LINK_VARIANTS = [
  { key: 'base', label: 'Link Base', query: '' },
  { key: 'facebook', label: 'Link Facebook', query: '?src=facebook' },
  { key: 'whatsapp', label: 'Link WhatsApp', query: '?src=whatsapp' },
  { key: 'referido', label: 'Link Referido', query: '?src=referido' },
]

function buildUniqueCopySlug(baseSlug, vacancies) {
  const existing = new Set(vacancies.map((item) => item.slug))
  const cleanBase = slugify(baseSlug) || 'vacante'
  let candidate = `${cleanBase}-copia`
  let counter = 2
  while (existing.has(candidate)) {
    candidate = `${cleanBase}-copia-${counter}`
    counter += 1
  }
  return candidate
}

export default function VacanciesTab({
  vacancies,
  applications,
  isLoading,
  error,
  onReload,
  onSaveVacancy,
  onDeleteVacancy,
  onToggleActive,
}) {
  const [editorState, setEditorState] = useState(null)
  const [copiedKey, setCopiedKey] = useState('')
  const [togglingMap, setTogglingMap] = useState({})
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [actionError, setActionError] = useState('')

  const copyTimerRef = useRef(null)
  const modalKeyRef = useRef(0)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  const statsByVacancy = useMemo(() => {
    const map = new Map()
    for (const vacancy of vacancies) {
      map.set(vacancy.id, { total: 0, aptos: 0 })
    }

    for (const app of applications) {
      const matched = vacancies.find(
        (vacancy) => vacancy.id === app.vacancyId || vacancy.slug === app.vacancySlug
      )
      if (!matched) continue
      const entry = map.get(matched.id)
      entry.total += 1
      if (String(app.resultado ?? '').toUpperCase() === 'APTO') {
        entry.aptos += 1
      }
    }

    return map
  }, [vacancies, applications])

  const activeCount = useMemo(
    () => vacancies.filter((vacancy) => vacancy.active !== false).length,
    [vacancies]
  )

  const nextPriority = useMemo(() => {
    const maxPriority = vacancies.reduce((max, vacancy) => {
      const value = Number(vacancy.priority)
      return Number.isFinite(value) && value < 10000 ? Math.max(max, value) : max
    }, 0)
    return maxPriority + 1
  }, [vacancies])

  function openCreateModal() {
    modalKeyRef.current += 1
    setEditorState({ key: modalKeyRef.current, mode: 'create', vacancy: null })
  }

  function openEditModal(vacancy) {
    modalKeyRef.current += 1
    setEditorState({ key: modalKeyRef.current, mode: 'edit', vacancy })
  }

  function openDuplicateModal(vacancy) {
    modalKeyRef.current += 1
    setEditorState({
      key: modalKeyRef.current,
      mode: 'duplicate',
      vacancy: {
        ...vacancy,
        title: `${vacancy.title} (Copia)`,
        slug: buildUniqueCopySlug(vacancy.slug || vacancy.title, vacancies),
      },
    })
  }

  async function handleCopyLink(vacancy, variant) {
    const path = `/v/${vacancy.slug}${variant.query}`
    const fullUrl = `${window.location.origin}${path}`
    const copied = await copyTextToClipboard(fullUrl)
    if (!copied) return

    const key = `${vacancy.id}:${variant.key}`
    setCopiedKey(key)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => {
      setCopiedKey((current) => (current === key ? '' : current))
    }, 2200)
  }

  async function handleToggle(vacancy) {
    setActionError('')
    setTogglingMap((current) => ({ ...current, [vacancy.id]: true }))
    try {
      await onToggleActive(vacancy.id, !(vacancy.active !== false))
    } catch (err) {
      setActionError(err?.message || 'No se pudo cambiar el estado de la vacante.')
    } finally {
      setTogglingMap((current) => {
        const next = { ...current }
        delete next[vacancy.id]
        return next
      })
    }
  }

  async function handleConfirmDelete(vacancyId) {
    setActionError('')
    setDeletingId(vacancyId)
    try {
      await onDeleteVacancy(vacancyId)
      setConfirmDeleteId(null)
    } catch (err) {
      setActionError(err?.message || 'No se pudo eliminar la vacante.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <section className="flex flex-col gap-3 rounded-2xl border border-[#A7A9AC]/35 bg-white p-4 shadow-[0_2px_10px_-4px_rgba(0,58,112,0.08)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight text-[#003A70] sm:text-xl">
            Mis Vacantes y Links
          </h1>
          <p className="mt-0.5 text-xs text-[#636466] sm:text-sm">
            {vacancies.length} {vacancies.length === 1 ? 'vacante configurada' : 'vacantes configuradas'}{' '}
            · <span className="font-semibold text-[#008F4C]">{activeCount} activas</span> ·{' '}
            {vacancies.length - activeCount} pausadas
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#719949]"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Nueva Vacante</span>
        </button>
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
          <p className="mt-3 text-sm font-medium text-[#636466]">Cargando vacantes...</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[#DB6B30]/40 bg-white p-8 text-center shadow-2xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DB6B30]/10 text-[#DB6B30]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-[#003A70]">Error al cargar vacantes</h2>
          <p className="mt-1 text-sm text-[#636466]">{error}</p>
          <button
            type="button"
            onClick={onReload}
            className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[#008F4C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#719949]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reintentar</span>
          </button>
        </div>
      ) : vacancies.length === 0 ? (
        <div className="rounded-2xl border border-[#A7A9AC]/40 bg-white p-8 text-center shadow-2xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F6F7] text-[#636466]">
            <Briefcase className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-[#003A70]">No hay vacantes creadas</h2>
          <p className="mt-1 text-sm text-[#636466]">
            Crea tu primera vacante de UPCJ para generar sus enlaces directos de postulación.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[#008F4C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#719949]"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva Vacante</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {vacancies.map((vacancy) => {
            const isActive = vacancy.active !== false
            const isToggling = Boolean(togglingMap[vacancy.id])
            const questionsCount = Array.isArray(vacancy.questions) ? vacancy.questions.length : 0
            const stats = statsByVacancy.get(vacancy.id) || { total: 0, aptos: 0 }
            const isConfirmingDelete = confirmDeleteId === vacancy.id
            const isDeleting = deletingId === vacancy.id
            const formPath = `/v/${vacancy.slug}`

            return (
              <article
                key={vacancy.id}
                className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-white p-5 pt-6 shadow-[0_2px_12px_-4px_rgba(0,58,112,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-14px_rgba(0,58,112,0.2)] ${
                  isActive
                    ? 'border-[#A7A9AC]/35 hover:border-[#008F4C]/40'
                    : 'border-[#A7A9AC]/35 bg-[#F5F6F7]/45 opacity-90'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-1 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#008F4C] via-[#7EC34A] to-[#BCD853]'
                      : 'bg-[#A7A9AC]'
                  }`}
                />
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isActive
                              ? 'bg-[#D9EA9A]/65 text-[#008F4C]'
                              : 'bg-[#A7A9AC]/25 text-[#636466]'
                          }`}
                        >
                          {isActive ? 'Activa' : 'Pausada'}
                        </span>
                        {vacancy.category && (
                          <span className="rounded-md bg-[#F5F6F7] px-2 py-0.5 text-[11px] font-medium text-[#636466]">
                            {vacancy.category}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-2 text-base font-extrabold leading-snug tracking-tight text-[#003A70] sm:text-lg">
                        {vacancy.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isActive}
                      aria-label={isActive ? `Pausar ${vacancy.title}` : `Activar ${vacancy.title}`}
                      disabled={isToggling}
                      onClick={() => handleToggle(vacancy)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[#A7A9AC]/50 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#636466] transition hover:border-[#008F4C] hover:text-black disabled:cursor-wait disabled:opacity-60"
                    >
                      <span
                        className={`relative inline-flex h-4 w-8 shrink-0 items-center rounded-full transition-colors ${
                          isActive ? 'bg-[#008F4C]' : 'bg-[#A7A9AC]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                            isActive ? 'translate-x-4.5' : 'translate-x-0.5'
                          }`}
                        />
                      </span>
                      <span className="hidden sm:inline">{isActive ? 'Activa' : 'Pausada'}</span>
                    </button>
                  </div>

                  {vacancy.location && (
                    <p className="mt-2.5 flex items-start gap-1.5 text-xs text-[#636466] sm:text-sm">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#636466]" />
                      <span className="leading-snug">{vacancy.location}</span>
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F6F7] px-2.5 py-1 font-semibold text-[#636466] tabular-nums">
                      <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                      {questionsCount} {questionsCount === 1 ? 'pregunta' : 'preguntas'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F6F7] px-2.5 py-1 font-semibold text-black tabular-nums">
                      <Users className="h-3.5 w-3.5 shrink-0 text-[#636466]" />
                      {stats.total} {stats.total === 1 ? 'postulado' : 'postulados'}
                    </span>
                    <span className="inline-flex items-center rounded-lg bg-[#008F4C]/10 px-2.5 py-1 font-bold text-[#008F4C] tabular-nums">
                      {stats.aptos} {stats.aptos === 1 ? 'APTO' : 'APTOS'}
                    </span>
                  </div>

                  <div className="mt-4 rounded-xl border border-[#A7A9AC]/35 bg-[#F5F6F7] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Link2 className="h-3.5 w-3.5 shrink-0 text-[#008F4C]" />
                        <span className="text-xs font-bold text-[#003A70]">Enlaces para publicar</span>
                      </div>
                      <a
                        href={formPath}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#008F4C] transition hover:text-[#719949] hover:underline"
                      >
                        <span>Probar formulario</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>

                    <p className="mt-1 truncate font-mono text-[11px] text-[#636466]">{formPath}</p>

                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      {LINK_VARIANTS.map((variant) => {
                        const key = `${vacancy.id}:${variant.key}`
                        const isCopied = copiedKey === key
                        return (
                          <button
                            key={variant.key}
                            type="button"
                            onClick={() => handleCopyLink(vacancy, variant)}
                            className={`inline-flex min-h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                              isCopied
                                ? 'border-[#008F4C] bg-[#008F4C] text-white'
                                : 'border-[#A7A9AC]/60 bg-white text-black hover:border-[#008F4C] hover:bg-[#D9EA9A]/30'
                            }`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5 shrink-0" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 shrink-0 text-[#636466]" />
                                <span className="truncate">{variant.label}</span>
                              </>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-[#A7A9AC]/25 pt-3.5">
                  {isConfirmingDelete ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#DB6B30]">
                        ¿Eliminar esta vacante?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="inline-flex min-h-[34px] cursor-pointer items-center rounded-lg border border-[#A7A9AC] bg-white px-3 text-xs font-semibold text-[#636466] hover:text-black"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleConfirmDelete(vacancy.id)}
                          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-[#DB6B30] px-3 text-xs font-semibold text-white hover:bg-[#DB6B30]/90 disabled:opacity-60"
                        >
                          {isDeleting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          <span>Confirmar</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(vacancy)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#A7A9AC]/70 bg-white px-3 py-1.5 text-xs font-semibold text-black transition hover:border-[#008F4C] hover:bg-[#D9EA9A]/25"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#636466]" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDuplicateModal(vacancy)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#A7A9AC]/70 bg-white px-3 py-1.5 text-xs font-semibold text-black transition hover:border-[#008F4C] hover:bg-[#D9EA9A]/25"
                      >
                        <CopyPlus className="h-3.5 w-3.5 text-[#636466]" />
                        <span>Duplicar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(vacancy.id)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#DB6B30]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#DB6B30] transition hover:bg-[#DB6B30]/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <AnimatePresence>
        {editorState && (
          <VacancyEditorModal
            key={editorState.key}
            mode={editorState.mode}
            initialVacancy={editorState.vacancy}
            existingVacancies={vacancies}
            nextPriority={nextPriority}
            onClose={() => setEditorState(null)}
            onSave={onSaveVacancy}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Save,
  Tag,
  Trash2,
  User,
  X,
  XCircle,
} from 'lucide-react'
import ResultBadge from './ResultBadge'
import {
  APPLICATION_STAGES,
  buildCandidateWhatsAppUrl,
  copyTextToClipboard,
  formatDateTime,
  formatPhoneDisplay,
  normalizeChannel,
} from '../../utils/formHelpers'

const OUTCOME_BADGE_MAP = {
  pass: {
    label: 'Cumple',
    className: 'bg-[#D9EA9A]/60 text-[#008F4C] border-[#7EC34A]/50',
    icon: CheckCircle2,
  },
  review: {
    label: 'Revisar',
    className: 'bg-[#FFDD09]/30 text-black border-[#FFDD09]',
    icon: AlertTriangle,
  },
  fail: {
    label: 'No cumple',
    className: 'bg-[#DB6B30]/15 text-[#DB6B30] border-[#DB6B30]/40',
    icon: XCircle,
  },
  info: {
    label: 'Info',
    className: 'bg-[#F5F6F7] text-[#636466] border-[#A7A9AC]/45',
    icon: Info,
  },
}

function getDetailedAnswers(application) {
  if (Array.isArray(application?.detailedAnswers) && application.detailedAnswers.length > 0) {
    return application.detailedAnswers
  }

  if (application?.respuestas && typeof application.respuestas === 'object') {
    return Object.entries(application.respuestas).map(([key, value]) => ({
      questionId: key,
      questionLabel: key,
      selectedLabel: String(value ?? 'Sin respuesta'),
      outcome: 'info',
      isEliminatory: false,
    }))
  }

  return []
}

export default function CandidateDrawer({
  application,
  onClose,
  onUpdateStage,
  onUpdateNotes,
  onDelete,
  isUpdatingStage,
}) {
  const [notes, setNotes] = useState(application?.notas || '')
  const [isSavingNotes, setIsSavingNotes] = useState(false)
  const [notesSaved, setNotesSaved] = useState(false)
  const [drawerError, setDrawerError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [copiedPhone, setCopiedPhone] = useState(false)

  const savedTimerRef = useRef(null)
  const copyTimerRef = useRef(null)

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isDeleting) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [onClose, isDeleting])

  if (!application) return null

  const currentStage = APPLICATION_STAGES.includes(application.etapa) ? application.etapa : 'Nuevo'
  const motivos = Array.isArray(application.motivosFiltro)
    ? application.motivosFiltro.map((item) => String(item ?? '').trim()).filter(Boolean)
    : []
  const answers = getDetailedAnswers(application)
  const whatsappUrl = buildCandidateWhatsAppUrl(application)
  const formattedPhone = formatPhoneDisplay(application.telefono) || String(application.telefono || '')
  const isNotesDirty = notes !== (application.notas || '')

  async function handleCopyPhone() {
    const copied = await copyTextToClipboard(application.telefono || formattedPhone)
    if (!copied) return
    setCopiedPhone(true)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => setCopiedPhone(false), 2000)
  }

  async function handleSaveNotes() {
    setIsSavingNotes(true)
    setDrawerError('')
    setNotesSaved(false)
    try {
      await onUpdateNotes(application.id, notes)
      setNotesSaved(true)
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
      savedTimerRef.current = setTimeout(() => setNotesSaved(false), 2500)
    } catch (error) {
      setDrawerError(error?.message || 'No se pudieron guardar las notas internas.')
    } finally {
      setIsSavingNotes(false)
    }
  }

  async function handleStageChange(event) {
    setDrawerError('')
    try {
      await onUpdateStage(application.id, event.target.value)
    } catch (error) {
      setDrawerError(error?.message || 'No se pudo actualizar la etapa.')
    }
  }

  async function handleConfirmDelete() {
    setIsDeleting(true)
    setDrawerError('')
    try {
      await onDelete(application.id)
      onClose()
    } catch (error) {
      setDrawerError(error?.message || 'No se pudo eliminar el registro.')
      setIsDeleting(false)
      setConfirmingDelete(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 1, transition: { duration: 0.28 } }}
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidate-drawer-title"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="fixed inset-0 bg-[#003A70]/35 backdrop-blur-[3px]"
        onClick={() => {
          if (!isDeleting) onClose()
        }}
      />

      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
        className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
      >
        <div className="h-[3px] w-full shrink-0 bg-gradient-to-r from-[#BCD853] via-[#7EC34A] to-[#008F4C]" />

        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#A7A9AC]/35 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <ResultBadge resultado={application.resultado} size="md" />
              <span className="rounded-full bg-[#F5F6F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#636466]">
                {normalizeChannel(application.canal)}
              </span>
            </div>
            <h2
              id="candidate-drawer-title"
              className="mt-2 truncate text-lg font-extrabold tracking-tight text-[#003A70] sm:text-xl"
            >
              {application.nombreCompleto || 'Sin nombre'}
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-[#636466]">
              {application.vacancyTitle || 'Vacante no especificada'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="Cerrar detalle del candidato"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#A7A9AC]/45 text-[#636466] transition hover:bg-[#F5F6F7] hover:text-black disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {drawerError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 px-3.5 py-2.5 text-xs font-medium text-[#DB6B30]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{drawerError}</span>
            </div>
          )}

          <section className="rounded-2xl border border-[#A7A9AC]/35 bg-[#F5F6F7]/70 p-4">
            <h3 className="text-xs font-bold tracking-wide text-[#003A70] uppercase">
              Datos del candidato
            </h3>

            <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#008F4C]" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-[#636466]">Teléfono / WhatsApp</dt>
                  <dd className="flex items-center gap-1.5 font-semibold text-black">
                    {application.telefono ? (
                      <>
                        <a
                          href={`tel:${String(application.telefono).replace(/\D/g, '')}`}
                          className="hover:text-[#008F4C] hover:underline"
                        >
                          {formattedPhone}
                        </a>
                        <button
                          type="button"
                          onClick={handleCopyPhone}
                          aria-label="Copiar teléfono"
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#636466] transition hover:bg-white hover:text-[#008F4C]"
                        >
                          {copiedPhone ? (
                            <Check className="h-3.5 w-3.5 text-[#008F4C]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </>
                    ) : (
                      'No registrado'
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#636466]" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-[#636466]">Municipio / Localidad</dt>
                  <dd className="font-semibold text-black">
                    {application.municipio || 'No registrado'}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-[#636466]" />
                <div>
                  <dt className="text-[11px] font-medium text-[#636466]">Edad</dt>
                  <dd className="font-semibold text-black">
                    {application.edad ? `${application.edad} años` : 'No registrada'}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Tag className="mt-0.5 h-4 w-4 shrink-0 text-[#636466]" />
                <div>
                  <dt className="text-[11px] font-medium text-[#636466]">Canal de origen</dt>
                  <dd className="font-semibold text-black">{normalizeChannel(application.canal)}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2 sm:col-span-2">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#636466]" />
                <div>
                  <dt className="text-[11px] font-medium text-[#636466]">Fecha de postulación</dt>
                  <dd className="font-medium text-black">{formatDateTime(application.createdAt)}</dd>
                </div>
              </div>
            </dl>

            <div className="mt-4 border-t border-[#A7A9AC]/30 pt-3">
              <label
                htmlFor="drawer-stage-select"
                className="block text-xs font-semibold text-black"
              >
                Etapa de seguimiento
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <select
                  id="drawer-stage-select"
                  value={currentStage}
                  disabled={isUpdatingStage}
                  onChange={handleStageChange}
                  className="block min-h-[40px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm font-semibold text-black transition focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20 disabled:opacity-60"
                >
                  {APPLICATION_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
                {isUpdatingStage && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#008F4C]" />}
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-xs font-bold tracking-wide text-[#003A70] uppercase">
              Motivos de filtro
            </h3>
            {motivos.length === 0 ? (
              <p className="mt-2 rounded-xl border border-[#A7A9AC]/30 bg-[#F5F6F7]/50 px-3.5 py-2.5 text-xs text-[#636466]">
                Sin motivos registrados para esta postulación.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {motivos.map((motivo, index) => (
                  <li
                    key={`${motivo}-${index}`}
                    className="flex items-start gap-2 rounded-xl border border-[#A7A9AC]/30 bg-white px-3 py-2 text-xs font-medium text-black"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#636466]" />
                    <span className="leading-snug">{motivo}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h3 className="text-xs font-bold tracking-wide text-[#003A70] uppercase">
              Desglose de respuestas ({answers.length})
            </h3>
            {answers.length === 0 ? (
              <p className="mt-2 rounded-xl border border-[#A7A9AC]/30 bg-[#F5F6F7]/50 px-3.5 py-2.5 text-xs text-[#636466]">
                No se registraron respuestas de pre-filtro.
              </p>
            ) : (
              <div className="mt-2.5 space-y-2.5">
                {answers.map((item, index) => {
                  const meta = OUTCOME_BADGE_MAP[item?.outcome] || OUTCOME_BADGE_MAP.info
                  const OutcomeIcon = meta.icon
                  return (
                    <div
                      key={`${item?.questionId || 'q'}-${index}`}
                      className="rounded-xl border border-[#A7A9AC]/35 bg-white p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold leading-snug text-black sm:text-sm">
                          <span className="mr-1 text-[#008F4C]">{index + 1}.</span>
                          {item?.questionLabel || 'Pregunta'}
                        </p>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.className}`}
                        >
                          <OutcomeIcon className="h-3 w-3 shrink-0" />
                          <span>{meta.label}</span>
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#636466] sm:text-sm">
                          {item?.selectedLabel || 'Sin respuesta'}
                        </p>
                        <span className="text-[10px] font-semibold tracking-wide text-[#636466] uppercase">
                          {item?.isEliminatory ? 'Eliminatoria' : 'Informativa'}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="candidate-internal-notes"
                className="text-xs font-bold tracking-wide text-[#003A70] uppercase"
              >
                Notas internas
              </label>
              {notesSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#008F4C]">
                  <Check className="h-3.5 w-3.5" />
                  <span>Notas guardadas</span>
                </span>
              )}
              {!notesSaved && isNotesDirty && (
                <span className="text-[11px] font-medium text-[#DB6B30]">Cambios sin guardar</span>
              )}
            </div>
            <textarea
              id="candidate-internal-notes"
              rows={4}
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value)
                if (notesSaved) setNotesSaved(false)
              }}
              placeholder="Agrega observaciones de llamada, fecha de cita, estatus de documentos..."
              className="mt-2 block w-full rounded-xl border border-[#A7A9AC]/70 bg-white p-3 text-sm text-black placeholder:text-[#A7A9AC] transition focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
            />
            <div className="mt-2.5 flex justify-end">
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={isSavingNotes || !isNotesDirty}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#008F4C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#719949] disabled:cursor-not-allowed disabled:bg-[#A7A9AC]/60"
              >
                {isSavingNotes ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>Guardar notas</span>
                  </>
                )}
              </button>
            </div>
          </section>
        </div>

        <div className="shrink-0 border-t border-[#A7A9AC]/35 bg-[#F5F6F7]/70 px-5 py-3.5">
          {confirmingDelete ? (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-semibold text-[#DB6B30]">
                ¿Eliminar este registro permanentemente?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmingDelete(false)}
                  className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center rounded-xl border border-[#A7A9AC] bg-white px-3.5 text-xs font-semibold text-[#636466] transition hover:text-black sm:flex-initial"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#DB6B30] px-3.5 text-xs font-semibold text-white transition hover:bg-[#DB6B30]/90 disabled:opacity-60 sm:flex-initial"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Eliminando...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Sí, eliminar</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#719949]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>Contactar por WhatsApp</span>
                </a>
              ) : (
                <span className="text-xs text-[#636466]">Sin teléfono válido para WhatsApp</span>
              )}

              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DB6B30]/45 bg-white px-4 py-2 text-xs font-semibold text-[#DB6B30] transition hover:bg-[#DB6B30]/10"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                <span>Eliminar registro</span>
              </button>
            </div>
          )}
        </div>
      </motion.aside>
    </motion.div>
  )
}

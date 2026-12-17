import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, Loader2, Plus, Save, Trash2, X } from 'lucide-react'
import QuestionBuilder from './QuestionBuilder'
import {
  DEFAULT_EXTRA_PHONES,
  DEFAULT_WHATSAPP_NUMBER,
  slugify,
} from '../../utils/formHelpers'

let editorUidCounter = 0

function createUid(prefix) {
  editorUidCounter += 1
  return `${prefix}_${editorUidCounter}`
}

function buildInitialState(initialVacancy, isDuplicate, nextPriority) {
  if (!initialVacancy) {
    return {
      id: '',
      title: '',
      slug: '',
      category: 'Operativa',
      active: true,
      priority: nextPriority,
      location: '',
      zones: '',
      salarySummary: '',
      showSalary: true,
      benefitsSummary: 'Prestaciones de ley',
      contactType: 'whatsapp',
      contactValue: DEFAULT_WHATSAPP_NUMBER,
      extraPhones: [...DEFAULT_EXTRA_PHONES],
      requiredDocs: [
        { _uid: createUid('doc'), text: 'INE, CURP, Constancia de Situación Fiscal y NSS' },
      ],
      questions: [
        {
          _uid: createUid('q'),
          id: '',
          label: '',
          isEliminatory: true,
          options: [
            { _uid: createUid('opt'), value: 'si', label: 'Sí', outcome: 'pass', reason: '' },
            { _uid: createUid('opt'), value: 'no', label: 'No', outcome: 'fail', reason: '' },
          ],
        },
      ],
    }
  }

  const rawDocs = Array.isArray(initialVacancy.requiredDocs) ? initialVacancy.requiredDocs : []
  const rawQuestions = Array.isArray(initialVacancy.questions) ? initialVacancy.questions : []
  const contactType = initialVacancy.contactType === 'email' ? 'email' : 'whatsapp'

  return {
    id: isDuplicate ? '' : String(initialVacancy.id || ''),
    title: String(initialVacancy.title || ''),
    slug: String(initialVacancy.slug || ''),
    category: String(initialVacancy.category || 'Operativa'),
    active: initialVacancy.active !== false,
    priority: isDuplicate
      ? nextPriority
      : Number.isFinite(Number(initialVacancy.priority))
        ? Number(initialVacancy.priority)
        : nextPriority,
    location: String(initialVacancy.location || ''),
    zones: String(initialVacancy.zones || ''),
    salarySummary: String(initialVacancy.salarySummary || ''),
    showSalary: Boolean(initialVacancy.showSalary),
    benefitsSummary: String(initialVacancy.benefitsSummary || ''),
    contactType,
    contactValue: String(
      initialVacancy.contactValue || (contactType === 'whatsapp' ? DEFAULT_WHATSAPP_NUMBER : '')
    ),
    extraPhones: Array.isArray(initialVacancy.extraPhones)
      ? [...initialVacancy.extraPhones]
      : [...DEFAULT_EXTRA_PHONES],
    requiredDocs: rawDocs.map((text) => ({ _uid: createUid('doc'), text: String(text ?? '') })),
    questions: rawQuestions.map((question) => ({
      _uid: createUid('q'),
      id: isDuplicate ? '' : String(question?.id || ''),
      label: String(question?.label || ''),
      isEliminatory: Boolean(question?.isEliminatory),
      options: (Array.isArray(question?.options) ? question.options : []).map((option) => ({
        _uid: createUid('opt'),
        value: isDuplicate ? '' : String(option?.value || ''),
        label: String(option?.label || ''),
        outcome: String(option?.outcome || 'info'),
        reason: String(option?.reason || ''),
      })),
    })),
  }
}

export default function VacancyEditorModal({
  initialVacancy = null,
  mode = 'create',
  existingVacancies = [],
  nextPriority = 1,
  onClose,
  onSave,
}) {
  const isEditing = mode === 'edit'
  const isDuplicate = mode === 'duplicate'

  const [form, setForm] = useState(() =>
    buildInitialState(initialVacancy, isDuplicate, nextPriority)
  )
  const [isSlugManual, setIsSlugManual] = useState(isEditing || isDuplicate)
  const [errorMessage, setErrorMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const bodyRef = useRef(null)

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSaving) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose, isSaving])

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    if (errorMessage) setErrorMessage('')
  }

  function handleTitleChange(value) {
    setForm((current) => ({
      ...current,
      title: value,
      slug: isSlugManual ? current.slug : slugify(value),
    }))
    if (errorMessage) setErrorMessage('')
  }

  function handleSlugChange(value) {
    setIsSlugManual(true)
    const draft = String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-{2,}/g, '-')
    updateField('slug', draft)
  }

  function handleSlugBlur() {
    updateField('slug', slugify(form.slug))
  }

  function handleContactTypeChange(nextType) {
    setForm((current) => {
      if (nextType === current.contactType) return current
      const nextValue =
        nextType === 'whatsapp'
          ? current.contactValue.includes('@') || !current.contactValue.trim()
            ? DEFAULT_WHATSAPP_NUMBER
            : current.contactValue
          : current.contactValue.includes('@')
            ? current.contactValue
            : ''
      return {
        ...current,
        contactType: nextType,
        contactValue: nextValue,
      }
    })
    if (errorMessage) setErrorMessage('')
  }

  function handleAddDoc() {
    setForm((current) => ({
      ...current,
      requiredDocs: [...current.requiredDocs, { _uid: createUid('doc'), text: '' }],
    }))
  }

  function handleUpdateDoc(uid, text) {
    setForm((current) => ({
      ...current,
      requiredDocs: current.requiredDocs.map((item) =>
        item._uid === uid ? { ...item, text } : item
      ),
    }))
  }

  function handleRemoveDoc(uid) {
    setForm((current) => ({
      ...current,
      requiredDocs: current.requiredDocs.filter((item) => item._uid !== uid),
    }))
  }

  function handleAddQuestion() {
    setForm((current) => ({
      ...current,
      questions: [
        ...current.questions,
        {
          _uid: createUid('q'),
          id: '',
          label: '',
          isEliminatory: true,
          options: [
            { _uid: createUid('opt'), value: 'si', label: 'Sí', outcome: 'pass', reason: '' },
            { _uid: createUid('opt'), value: 'no', label: 'No', outcome: 'fail', reason: '' },
          ],
        },
      ],
    }))
    if (errorMessage) setErrorMessage('')
  }

  function handleUpdateQuestion(uid, patch) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question._uid === uid ? { ...question, ...patch } : question
      ),
    }))
    if (errorMessage) setErrorMessage('')
  }

  function handleMoveQuestion(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= form.questions.length) return
    setForm((current) => {
      const next = [...current.questions]
      const [moved] = next.splice(fromIndex, 1)
      next.splice(toIndex, 0, moved)
      return { ...current, questions: next }
    })
  }

  function handleRemoveQuestion(uid) {
    setForm((current) => ({
      ...current,
      questions: current.questions.filter((question) => question._uid !== uid),
    }))
    if (errorMessage) setErrorMessage('')
  }

  function handleAddOption(questionUid) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question) => {
        if (question._uid !== questionUid) return question
        return {
          ...question,
          options: [
            ...question.options,
            {
              _uid: createUid('opt'),
              value: '',
              label: '',
              outcome: question.isEliminatory ? 'pass' : 'info',
              reason: '',
            },
          ],
        }
      }),
    }))
  }

  function handleUpdateOption(questionUid, optionUid, patch) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question) => {
        if (question._uid !== questionUid) return question
        return {
          ...question,
          options: question.options.map((option) =>
            option._uid === optionUid ? { ...option, ...patch } : option
          ),
        }
      }),
    }))
    if (errorMessage) setErrorMessage('')
  }

  function handleRemoveOption(questionUid, optionUid) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question) => {
        if (question._uid !== questionUid || question.options.length <= 1) return question
        return {
          ...question,
          options: question.options.filter((option) => option._uid !== optionUid),
        }
      }),
    }))
  }

  function validateForm() {
    if (!form.title.trim()) {
      return 'Ingresa el título de la vacante.'
    }

    const cleanSlug = slugify(form.slug || form.title)
    if (!cleanSlug) {
      return 'Ingresa un slug válido para la URL de la vacante.'
    }

    const slugCollision = existingVacancies.some(
      (vacancy) => vacancy.slug === cleanSlug && vacancy.id !== form.id
    )
    if (slugCollision) {
      return `Ya existe otra vacante con el slug "${cleanSlug}". Elige uno diferente.`
    }

    if (form.contactType === 'email') {
      const email = form.contactValue.trim()
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return 'Ingresa un correo electrónico válido para el contacto de candidatos APTOS.'
      }
    }

    for (let i = 0; i < form.questions.length; i += 1) {
      const question = form.questions[i]
      if (!question.label.trim()) {
        return `La pregunta ${i + 1} no puede quedar vacía.`
      }
      if (!Array.isArray(question.options) || question.options.length === 0) {
        return `La pregunta ${i + 1} debe tener al menos una opción de respuesta.`
      }
      for (let j = 0; j < question.options.length; j += 1) {
        if (!question.options[j].label.trim()) {
          return `Completa el texto de la opción ${j + 1} en la pregunta ${i + 1}.`
        }
      }
    }

    return ''
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const validationError = validateForm()
    if (validationError) {
      setErrorMessage(validationError)
      bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setIsSaving(true)
    setErrorMessage('')

    try {
      const payload = {
        id: form.id || undefined,
        title: form.title.trim(),
        slug: slugify(form.slug || form.title),
        company: 'UPCJ',
        category: form.category.trim() || 'Operativa',
        active: form.active,
        priority: form.priority,
        location: form.location.trim(),
        zones: form.zones.trim(),
        salarySummary: form.salarySummary.trim(),
        showSalary: form.showSalary,
        benefitsSummary: form.benefitsSummary.trim(),
        contactType: form.contactType,
        contactValue:
          form.contactType === 'email'
            ? form.contactValue.trim()
            : form.contactValue.trim() || DEFAULT_WHATSAPP_NUMBER,
        extraPhones: form.contactType === 'whatsapp' ? form.extraPhones : [],
        requiredDocs: form.requiredDocs.map((item) => item.text.trim()).filter(Boolean),
        questions: form.questions.map((question) => ({
          id: question.id || undefined,
          label: question.label.trim(),
          isEliminatory: Boolean(question.isEliminatory),
          options: question.options.map((option) => ({
            value: option.value || undefined,
            label: option.label.trim(),
            outcome: option.outcome,
            reason: option.reason.trim(),
          })),
        })),
      }

      await onSave(payload)
      onClose()
    } catch (error) {
      setErrorMessage(error?.message || 'No se pudo guardar la vacante en Firestore.')
      bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      setIsSaving(false)
    }
  }

  const modalTitle = isEditing
    ? 'Editar vacante'
    : isDuplicate
      ? 'Duplicar vacante'
      : 'Nueva vacante'

  const previewSlug = slugify(form.slug || form.title) || 'mi-vacante'

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 1, transition: { duration: 0.24 } }}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vacancy-editor-title"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="fixed inset-0 bg-[#003A70]/40 backdrop-blur-[3px]"
      />

      <motion.form
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="h-[3px] w-full shrink-0 bg-gradient-to-r from-[#BCD853] via-[#7EC34A] to-[#008F4C]" />

        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#A7A9AC]/35 px-5 py-4">
          <div>
            <h2 id="vacancy-editor-title" className="text-lg font-extrabold tracking-tight text-[#003A70]">
              {modalTitle}
            </h2>
            <p className="text-xs text-[#636466]">
              UPCJ — ASR Group · Los cambios se guardan directo en Firestore.
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Cerrar editor de vacante"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#A7A9AC]/45 text-[#636466] transition hover:bg-[#F5F6F7] hover:text-black disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={bodyRef} className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 px-4 py-3 text-xs font-semibold text-[#DB6B30] sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#003A70] sm:text-base">Datos de la vacante</h3>
              <button
                type="button"
                role="switch"
                aria-checked={form.active}
                onClick={() => updateField('active', !form.active)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#A7A9AC]/50 bg-[#F5F6F7] px-3 py-1 text-xs font-semibold text-black transition hover:border-[#008F4C]"
              >
                <span
                  className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                    form.active ? 'bg-[#008F4C]' : 'bg-[#A7A9AC]'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      form.active ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span>{form.active ? 'Activa (visible en su link)' : 'Pausada'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="vac-title" className="block text-xs font-semibold text-black">
                  Título de la vacante
                </label>
                <input
                  id="vac-title"
                  type="text"
                  required
                  value={form.title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  placeholder="Ej. Operador de Tractocamión Ruta"
                  className="mt-1 block min-h-[42px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                />
              </div>

              <div>
                <label htmlFor="vac-slug" className="block text-xs font-semibold text-black">
                  Slug (enlace único)
                </label>
                <input
                  id="vac-slug"
                  type="text"
                  required
                  value={form.slug}
                  onChange={(event) => handleSlugChange(event.target.value)}
                  onBlur={handleSlugBlur}
                  placeholder="operador-tractocamion-ruta"
                  className="mt-1 block min-h-[42px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 font-mono text-xs text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                />
                <p className="mt-1 truncate text-[11px] text-[#636466]">
                  URL: <span className="font-mono font-medium text-black">/v/{previewSlug}</span>
                </p>
              </div>

              <div>
                <label htmlFor="vac-category" className="block text-xs font-semibold text-black">
                  Categoría
                </label>
                <input
                  id="vac-category"
                  type="text"
                  value={form.category}
                  onChange={(event) => updateField('category', event.target.value)}
                  placeholder="Operativa"
                  className="mt-1 block min-h-[42px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                />
              </div>

              <div>
                <label htmlFor="vac-location" className="block text-xs font-semibold text-black">
                  Ubicación
                </label>
                <input
                  id="vac-location"
                  type="text"
                  value={form.location}
                  onChange={(event) => updateField('location', event.target.value)}
                  placeholder="Ej. Taller Agrícola, La Tinaja, Ver."
                  className="mt-1 block min-h-[42px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                />
              </div>

              <div>
                <label htmlFor="vac-zones" className="block text-xs font-semibold text-black">
                  Zonas de operación
                </label>
                <input
                  id="vac-zones"
                  type="text"
                  value={form.zones}
                  onChange={(event) => updateField('zones', event.target.value)}
                  placeholder="Ej. La Tinaja, Tierra Blanca, Piedras Negras"
                  className="mt-1 block min-h-[42px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="vac-salary" className="block text-xs font-semibold text-black">
                    Salario
                  </label>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.showSalary}
                    onClick={() => updateField('showSalary', !form.showSalary)}
                    className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#636466] transition hover:text-black"
                  >
                    <span
                      className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                        form.showSalary ? 'bg-[#008F4C]' : 'bg-[#A7A9AC]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                          form.showSalary ? 'translate-x-3.5' : 'translate-x-0.5'
                        }`}
                      />
                    </span>
                    <span>Mostrar salario en el formulario</span>
                  </button>
                </div>
                <input
                  id="vac-salary"
                  type="text"
                  value={form.salarySummary}
                  onChange={(event) => updateField('salarySummary', event.target.value)}
                  placeholder="Ej. $3,100 brutos semanales"
                  className="mt-1 block min-h-[42px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="vac-benefits" className="block text-xs font-semibold text-black">
                  Prestaciones
                </label>
                <input
                  id="vac-benefits"
                  type="text"
                  value={form.benefitsSummary}
                  onChange={(event) => updateField('benefitsSummary', event.target.value)}
                  placeholder="Ej. Prestaciones de ley y seguro de vida (18 meses)"
                  className="mt-1 block min-h-[42px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                />
              </div>

              <div>
                <label htmlFor="vac-contact-type" className="block text-xs font-semibold text-black">
                  Canal de contacto para APTOS
                </label>
                <select
                  id="vac-contact-type"
                  value={form.contactType}
                  onChange={(event) => handleContactTypeChange(event.target.value)}
                  className="mt-1 block min-h-[42px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm font-medium text-black focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                >
                  <option value="whatsapp">WhatsApp (predeterminado UPCJ)</option>
                  <option value="email">Correo electrónico</option>
                </select>
              </div>

              <div>
                <label htmlFor="vac-contact-value" className="block text-xs font-semibold text-black">
                  {form.contactType === 'email'
                    ? 'Correo electrónico de destino'
                    : 'Teléfono WhatsApp de destino'}
                </label>
                <input
                  id="vac-contact-value"
                  type={form.contactType === 'email' ? 'email' : 'text'}
                  value={form.contactValue}
                  onChange={(event) => updateField('contactValue', event.target.value)}
                  placeholder={
                    form.contactType === 'email'
                      ? 'reclutamiento@empresa.com'
                      : DEFAULT_WHATSAPP_NUMBER
                  }
                  className="mt-1 block min-h-[42px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                />
                {form.contactType === 'whatsapp' && (
                  <p className="mt-1 text-[11px] text-[#636466]">
                    Por defecto: {DEFAULT_WHATSAPP_NUMBER} (229 394 0005).
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="space-y-3 border-t border-[#A7A9AC]/30 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#003A70]">
                  Documentos / Requisitos para candidatos APTOS
                </h3>
                <p className="text-xs text-[#636466]">
                  Se muestran como lista en la pantalla final cuando el candidato aprueba el
                  pre-filtro.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddDoc}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#008F4C]/50 bg-white px-3 py-1 text-xs font-semibold text-[#008F4C] transition hover:bg-[#D9EA9A]/30"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Agregar línea</span>
              </button>
            </div>

            {form.requiredDocs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#A7A9AC] bg-[#F5F6F7]/50 px-3.5 py-2.5 text-xs text-[#636466]">
                Sin documentos configurados.
              </p>
            ) : (
              <div className="space-y-2">
                {form.requiredDocs.map((docItem, index) => (
                  <div key={docItem._uid} className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Documento ${index + 1}`}
                      value={docItem.text}
                      onChange={(event) => handleUpdateDoc(docItem._uid, event.target.value)}
                      placeholder="Ej. Licencia Estatal tipo B de Veracruz vigente"
                      className="block min-h-[38px] flex-1 rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveDoc(docItem._uid)}
                      aria-label={`Quitar documento ${index + 1}`}
                      className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#DB6B30]/35 bg-white text-[#DB6B30] transition hover:bg-[#DB6B30]/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="border-t border-[#A7A9AC]/30 pt-5">
            <QuestionBuilder
              questions={form.questions}
              onAddQuestion={handleAddQuestion}
              onUpdateQuestion={handleUpdateQuestion}
              onMoveQuestion={handleMoveQuestion}
              onRemoveQuestion={handleRemoveQuestion}
              onAddOption={handleAddOption}
              onUpdateOption={handleUpdateOption}
              onRemoveOption={handleRemoveOption}
            />
          </div>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-[#A7A9AC]/35 bg-[#F5F6F7]/75 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-xl border border-[#A7A9AC] bg-white px-4 py-2 text-sm font-semibold text-[#636466] transition hover:text-black disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#719949] disabled:cursor-not-allowed disabled:bg-[#008F4C]/65"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Guardar vacante</span>
              </>
            )}
          </button>
        </div>
      </motion.form>
    </motion.div>
  )
}

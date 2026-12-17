export const DEFAULT_WHATSAPP_NUMBER = '522293940005'
export const DEFAULT_EXTRA_PHONES = ['229 394 0048', '55 4351 8161', '229 394 0085']

export const CORPORATE_CONTACTS = {
  whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
  whatsappDisplay: '229 394 0005',
  whatsappUrl: `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}`,
  callPhones: DEFAULT_EXTRA_PHONES,
}

export const APPLICATION_STAGES = [
  'Nuevo',
  'Contactado',
  'Citado / Prueba',
  'Contratado',
  'Descartado',
]

export const RESULT_OPTIONS = ['APTO', 'REVISAR', 'NO APTO']

export const CHANNEL_OPTIONS = ['facebook', 'whatsapp', 'referido', 'qr', 'directo']

export const OUTCOME_OPTIONS = [
  { value: 'pass', label: 'Cumple / Pasa', shortLabel: 'Cumple' },
  { value: 'review', label: 'Enviar a Revisar', shortLabel: 'Revisar' },
  { value: 'fail', label: 'Descarta / No Apto', shortLabel: 'No cumple' },
  { value: 'info', label: 'Solo informativo', shortLabel: 'Info' },
]

export function sanitizePhone(value) {
  return String(value ?? '').replace(/\D/g, '').slice(0, 10)
}

export function formatPhoneDisplay(value) {
  const digits = sanitizePhone(value)
  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
}

export function isValidPhone(value) {
  return /^\d{10}$/.test(sanitizePhone(value))
}

export function normalizeWhatsAppNumber(value, fallback = DEFAULT_WHATSAPP_NUMBER) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (!digits) return fallback
  if (digits.length === 10) return `52${digits}`
  return digits
}

export function normalizeCandidateWhatsApp(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (digits.length < 10) return ''
  if (digits.length === 10) return `52${digits}`
  return digits
}

export function sanitizeAge(value) {
  return String(value ?? '').replace(/\D/g, '').slice(0, 2)
}

export function isValidAge(value) {
  const cleaned = String(value ?? '').trim()
  if (!/^\d{1,2}$/.test(cleaned)) return false
  const parsed = Number(cleaned)
  return Number.isInteger(parsed) && parsed >= 18 && parsed <= 70
}

export function validateBasicInfo(values) {
  const errors = {}
  const nombre = String(values?.nombreCompleto ?? '').trim()
  const municipio = String(values?.municipio ?? '').trim()
  const telefono = sanitizePhone(values?.telefono)
  const edad = String(values?.edad ?? '').trim()

  if (nombre.length < 3) {
    errors.nombreCompleto = 'Ingresa tu nombre completo.'
  }

  if (!isValidPhone(telefono)) {
    errors.telefono = 'Ingresa un número válido de exactamente 10 dígitos.'
  }

  if (municipio.length < 2) {
    errors.municipio = 'Ingresa tu municipio o localidad.'
  }

  if (!isValidAge(edad)) {
    errors.edad = 'La edad debe estar entre 18 y 70 años.'
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  }
}

export function slugify(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function normalizeKeySegment(value, fallback = 'item') {
  const normalized = slugify(value).replace(/-/g, '_')
  return normalized || fallback
}

export function normalizeChannel(value) {
  const cleaned = String(value ?? '').trim().toLowerCase()
  return cleaned || 'directo'
}

export function toDate(value) {
  if (!value) return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }
  if (typeof value?.toDate === 'function') {
    const converted = value.toDate()
    return Number.isNaN(converted.getTime()) ? null : converted
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    const converted = new Date(value.seconds * 1000)
    return Number.isNaN(converted.getTime()) ? null : converted
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const converted = new Date(value)
    return Number.isNaN(converted.getTime()) ? null : converted
  }
  return null
}

export function getTimestampMs(value) {
  const date = toDate(value)
  return date ? date.getTime() : 0
}

export function formatShortDate(value) {
  const date = toDate(value)
  if (!date) return 'Reciente'
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatDateTime(value) {
  const date = toDate(value)
  if (!date) return 'Sin fecha'
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatCsvDate(value) {
  const date = toDate(value)
  if (!date) return ''
  const pad = (num) => String(num).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function buildWhatsAppUrl(vacancy, applicant) {
  const isCustomPhone = vacancy?.contactType !== 'email'
  const rawPhone = isCustomPhone ? vacancy?.contactValue : ''
  const targetPhone = normalizeWhatsAppNumber(rawPhone, DEFAULT_WHATSAPP_NUMBER)
  const nombre = String(applicant?.nombreCompleto ?? '').trim()
  const vacante = String(vacancy?.title ?? '').trim()
  const municipio = String(applicant?.municipio ?? '').trim()
  const telefono = formatPhoneDisplay(applicant?.telefono)

  const message = [
    'Hola, equipo de Reclutamiento UPCJ (ASR Group).',
    `Mi nombre es ${nombre} y me postulé a la vacante: ${vacante}.`,
    `Municipio / Localidad: ${municipio}.`,
    `Teléfono: ${telefono}.`,
    'Confirmo que completé el pre-filtro y cumplo con los requisitos solicitados.',
  ].join('\n')

  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`
}

export function buildCandidateWhatsAppUrl(application) {
  const targetPhone = normalizeCandidateWhatsApp(application?.telefono)
  if (!targetPhone) return ''

  const nombre = String(application?.nombreCompleto ?? '').trim() || 'candidato'
  const vacante = String(application?.vacancyTitle ?? '').trim() || 'nuestra convocatoria'

  const message = `Hola ${nombre}, te saludamos del equipo de Reclutamiento de UPCJ (ASR Group). Recibimos tu postulación para la vacante de ${vacante} y nos gustaría continuar con tu proceso. ¿Tienes disponibilidad para conversar hoy?`

  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`
}

export function buildEmailUrl(vacancy, applicant) {
  const email = String(vacancy?.contactValue ?? '').trim()
  if (!email) return ''

  const nombre = String(applicant?.nombreCompleto ?? '').trim()
  const vacante = String(vacancy?.title ?? '').trim()
  const municipio = String(applicant?.municipio ?? '').trim()
  const telefono = formatPhoneDisplay(applicant?.telefono)

  const subject = `Postulación: ${vacante} — ${nombre}`
  const body = [
    'Hola,',
    '',
    `Comparto mi postulación para la vacante de ${vacante} en UPCJ (ASR Group).`,
    '',
    `Nombre completo: ${nombre}`,
    `Teléfono / WhatsApp: ${telefono}`,
    `Municipio / Localidad: ${municipio}`,
    '',
    'Completé el pre-filtro en línea y confirmo que cumplo con los requisitos solicitados. Adjunto mi currículum vitae actualizado.',
    '',
    'Saludos cordiales.',
  ].join('\n')

  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export async function copyTextToClipboard(text) {
  const value = String(text ?? '')
  if (!value) return false

  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {
    return fallbackCopyText(value)
  }

  return fallbackCopyText(value)
}

function fallbackCopyText(value) {
  try {
    const textarea = document.createElement('textarea')
    textarea.value = value
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(textarea)
    return copied
  } catch {
    return false
  }
}

export function getOutcomeShortLabel(outcome) {
  const match = OUTCOME_OPTIONS.find((item) => item.value === outcome)
  return match ? match.shortLabel : 'Info'
}

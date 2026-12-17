import { formatCsvDate, getOutcomeShortLabel, normalizeChannel } from './formHelpers'

const CSV_HEADERS = [
  'Fecha',
  'Vacante',
  'Nombre',
  'Teléfono',
  'Municipio',
  'Edad',
  'Canal',
  'Resultado',
  'Etapa',
  'Motivos de filtro',
  'Resumen de respuestas',
  'Notas internas',
]

function escapeCsvCell(value) {
  const raw = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

export function buildAnswersSummary(application) {
  if (Array.isArray(application?.detailedAnswers) && application.detailedAnswers.length > 0) {
    return application.detailedAnswers
      .map((item, index) => {
        const question = String(item?.questionLabel ?? '').trim() || `Pregunta ${index + 1}`
        const answer = String(item?.selectedLabel ?? '').trim() || 'Sin respuesta'
        const status = getOutcomeShortLabel(item?.outcome)
        return `${index + 1}. ${question}: ${answer} (${status})`
      })
      .join(' | ')
  }

  if (application?.respuestas && typeof application.respuestas === 'object') {
    return Object.entries(application.respuestas)
      .map(([key, val]) => `${key}: ${String(val ?? '')}`)
      .join(' | ')
  }

  return ''
}

function buildFileDateStamp() {
  const now = new Date()
  const pad = (num) => String(num).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function exportApplicationsToCsv(applications, filenamePrefix = 'candidatos-upcj') {
  const list = Array.isArray(applications) ? applications : []

  const rows = list.map((app) => {
    const motivos = Array.isArray(app?.motivosFiltro)
      ? app.motivosFiltro.map((item) => String(item ?? '').trim()).filter(Boolean).join(' | ')
      : ''

    return [
      formatCsvDate(app?.createdAt),
      app?.vacancyTitle || '',
      app?.nombreCompleto || '',
      app?.telefono || '',
      app?.municipio || '',
      app?.edad ?? '',
      normalizeChannel(app?.canal),
      app?.resultado || '',
      app?.etapa || 'Nuevo',
      motivos,
      buildAnswersSummary(app),
      app?.notas || '',
    ]
  })

  const lines = [CSV_HEADERS, ...rows].map((row) => row.map(escapeCsvCell).join(','))
  const csvContent = `\uFEFF${lines.join('\r\n')}`
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = `${filenamePrefix}-${buildFileDateStamp()}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)

  return list.length
}

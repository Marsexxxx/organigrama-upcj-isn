import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  Loader2,
  Save,
} from 'lucide-react'
import { getIntegrationsConfig, saveIntegrationsConfig } from '../../services/recruitmentService'
import { copyTextToClipboard } from '../../utils/formHelpers'

const APPS_SCRIPT_SNIPPET = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents || '{}');

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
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
      'Notas internas'
    ]);
  }

  var motivos = Array.isArray(data.motivosFiltro) ? data.motivosFiltro.join(' | ') : '';
  var respuestas = Array.isArray(data.detailedAnswers)
    ? data.detailedAnswers.map(function(item, i) {
        return (i + 1) + '. ' + (item.questionLabel || '') + ': ' + (item.selectedLabel || '');
      }).join(' | ')
    : '';

  sheet.appendRow([
    data.createdAt || new Date().toISOString(),
    data.vacancyTitle || '',
    data.nombreCompleto || '',
    data.telefono || '',
    data.municipio || '',
    data.edad || '',
    data.canal || 'directo',
    data.resultado || '',
    data.etapa || 'Nuevo',
    motivos,
    respuestas,
    data.notas || ''
  ]);

  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}`

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export default function SheetsConfigTab({ onStatusChange }) {
  const [webhookEnabled, setWebhookEnabled] = useState(false)
  const [sheetsWebhookUrl, setSheetsWebhookUrl] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [copiedScript, setCopiedScript] = useState(false)

  const copyTimerRef = useRef(null)
  const successTimerRef = useRef(null)
  const onStatusChangeRef = useRef(onStatusChange)

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange
  }, [onStatusChange])

  useEffect(() => {
    let isCancelled = false

    async function loadConfig() {
      try {
        const config = await getIntegrationsConfig()
        if (isCancelled) return
        setWebhookEnabled(Boolean(config.webhookEnabled))
        setSheetsWebhookUrl(config.sheetsWebhookUrl || '')
        onStatusChangeRef.current?.(Boolean(config.webhookEnabled))
        setErrorMessage('')
      } catch (error) {
        if (isCancelled) return
        setErrorMessage(
          error?.message || 'No se pudo cargar la configuración de Google Sheets.'
        )
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadConfig()

    return () => {
      isCancelled = true
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      if (successTimerRef.current) clearTimeout(successTimerRef.current)
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    const trimmedUrl = sheetsWebhookUrl.trim()

    if (webhookEnabled && !trimmedUrl) {
      setErrorMessage('Ingresa la URL de Web App de Google Apps Script para activar el envío.')
      return
    }

    if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
      setErrorMessage('Ingresa una URL válida que comience con https://')
      return
    }

    setIsSaving(true)
    try {
      const saved = await saveIntegrationsConfig({
        sheetsWebhookUrl: trimmedUrl,
        webhookEnabled,
      })
      setSheetsWebhookUrl(saved.sheetsWebhookUrl)
      setWebhookEnabled(saved.webhookEnabled)
      onStatusChangeRef.current?.(saved.webhookEnabled)
      setSuccessMessage('Configuración guardada correctamente en Firestore.')
      if (successTimerRef.current) clearTimeout(successTimerRef.current)
      successTimerRef.current = setTimeout(() => setSuccessMessage(''), 3500)
    } catch (error) {
      setErrorMessage(error?.message || 'No se pudo guardar la configuración.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleCopyScript() {
    const copied = await copyTextToClipboard(APPS_SCRIPT_SNIPPET)
    if (!copied) return
    setCopiedScript(true)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => setCopiedScript(false), 2200)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <section className="rounded-2xl border border-[#A7A9AC]/35 bg-white p-5 shadow-[0_2px_10px_-4px_rgba(0,58,112,0.08)] sm:p-6">
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#008F4C]/10 text-[#008F4C]">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-extrabold tracking-tight text-[#003A70] sm:text-xl">
              Sincronización con Google Sheets
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#636466] sm:text-sm">
              Envía automáticamente una copia de cada nueva postulación a tu hoja de cálculo en
              segundo plano mediante un Webhook de Google Apps Script. Todas las postulaciones
              siguen guardándose primero en Firestore.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-[#A7A9AC]/30 bg-[#F5F6F7]/60 py-10 text-sm text-[#636466]">
            <Loader2 className="h-5 w-5 animate-spin text-[#008F4C]" />
            <span>Cargando configuración...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div className="flex flex-col gap-3 rounded-xl border border-[#A7A9AC]/40 bg-[#F5F6F7]/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-black">
                  Sincronización automática en segundo plano
                </p>
                <p className="mt-0.5 text-xs text-[#636466]">
                  {webhookEnabled
                    ? 'Activa: cada nuevo candidato se enviará al Webhook configurado.'
                    : 'Inactiva: las postulaciones se almacenan únicamente en Firestore.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={webhookEnabled}
                aria-label="Activar o desactivar sincronización automática con Google Sheets"
                onClick={() => {
                  setWebhookEnabled((current) => !current)
                  if (errorMessage) setErrorMessage('')
                }}
                className="inline-flex w-fit shrink-0 cursor-pointer items-center gap-2.5 rounded-full border border-[#A7A9AC]/50 bg-white px-3 py-1.5 text-xs font-bold text-black transition hover:border-[#008F4C]"
              >
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    webhookEnabled ? 'bg-[#008F4C]' : 'bg-[#A7A9AC]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      webhookEnabled ? 'translate-x-4.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span className={webhookEnabled ? 'text-[#008F4C]' : 'text-[#636466]'}>
                  {webhookEnabled ? 'Activada' : 'Desactivada'}
                </span>
              </button>
            </div>

            <div>
              <label
                htmlFor="sheets-webhook-url"
                className="block text-sm font-semibold text-black"
              >
                URL de Web App de Google Apps Script
              </label>
              <input
                id="sheets-webhook-url"
                type="url"
                value={sheetsWebhookUrl}
                onChange={(event) => {
                  setSheetsWebhookUrl(event.target.value)
                  if (errorMessage) setErrorMessage('')
                }}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3.5 text-sm text-black placeholder:text-[#A7A9AC] transition focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
              />
              <p className="mt-1.5 text-xs text-[#636466]">
                Se guarda en la colección <span className="font-mono text-black">configuracion/integraciones</span>.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 px-3.5 py-2.5 text-xs font-medium text-[#DB6B30] sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-[#008F4C]/35 bg-[#D9EA9A]/40 px-3.5 py-2.5 text-xs font-semibold text-[#008F4C] sm:text-sm"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#719949] disabled:cursor-not-allowed disabled:bg-[#008F4C]/65 sm:w-auto"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Guardar configuración</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-2xl border border-[#A7A9AC]/35 bg-white p-5 shadow-[0_2px_10px_-4px_rgba(0,58,112,0.08)] sm:p-6">
        <h2 className="text-base font-extrabold text-[#003A70]">Guía rápida de conexión (3 pasos)</h2>

        <ol className="mt-4 space-y-4 text-sm text-[#636466]">
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#008F4C] text-xs font-bold text-white">
              1
            </span>
            <div>
              <p className="font-semibold text-black">Abre Google Apps Script en tu hoja</p>
              <p className="mt-0.5 text-xs leading-relaxed sm:text-sm">
                Crea o abre un archivo en Google Sheets y en el menú superior selecciona{' '}
                <span className="font-semibold text-black">Extensiones → Apps Script</span>.
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#008F4C] text-xs font-bold text-white">
              2
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-black">Reemplaza el contenido con este script</p>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    copiedScript
                      ? 'border-[#008F4C] bg-[#008F4C] text-white'
                      : 'border-[#A7A9AC]/65 bg-white text-black hover:border-[#008F4C] hover:bg-[#D9EA9A]/30'
                  }`}
                >
                  {copiedScript ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Script copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#636466]" />
                      <span>Copiar script</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="mt-2.5 max-h-72 overflow-auto rounded-xl border border-[#A7A9AC]/35 bg-[#F5F6F7] p-3.5 font-mono text-[11px] leading-relaxed text-black sm:text-xs">
                <code>{APPS_SCRIPT_SNIPPET}</code>
              </pre>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#008F4C] text-xs font-bold text-white">
              3
            </span>
            <div>
              <p className="font-semibold text-black">Implementa como Aplicación web</p>
              <p className="mt-0.5 text-xs leading-relaxed sm:text-sm">
                Haz clic en{' '}
                <span className="font-semibold text-black">
                  Implementar → Nueva implementación
                </span>
                , elige el tipo <span className="font-semibold text-black">Aplicación web</span>, en
                quién tiene acceso selecciona{' '}
                <span className="font-semibold text-black">Cualquier persona</span>, autoriza el
                script, copia la URL generada y pégala en el campo superior.
              </p>
            </div>
          </li>
        </ol>
      </section>
    </div>
  )
}

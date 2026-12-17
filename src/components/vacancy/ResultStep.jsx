import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Check,
  Copy,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import {
  CORPORATE_CONTACTS,
  buildEmailUrl,
  buildWhatsAppUrl,
  copyTextToClipboard,
} from '../../utils/formHelpers'

const EASE_OUT = [0.22, 1, 0.36, 1]

function getFirstName(fullName) {
  const trimmed = String(fullName ?? '').trim()
  if (!trimmed) return ''
  return trimmed.split(/\s+/)[0]
}

function AnimatedSuccessIcon() {
  return (
    <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
      <motion.span
        aria-hidden="true"
        animate={{ scale: [1, 1.24, 1], opacity: [0.65, 0.18, 0.65] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-0 rounded-full bg-[#D9EA9A]"
      />
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.96, 1.12, 0.96], opacity: [0.8, 0.35, 0.8] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }}
        className="absolute inset-2 rounded-full bg-[#008F4C]/18"
      />
      <motion.div
        initial={{ scale: 0.72, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#008F4C] shadow-[0_12px_26px_-8px_rgba(0,143,76,0.55)] ring-4 ring-[#D9EA9A]/85"
      >
        <svg className="h-9 w-9 text-white" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <motion.circle
            cx="18"
            cy="18"
            r="15"
            stroke="#D9EA9A"
            strokeOpacity="0.45"
            strokeWidth="2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
          />
          <motion.path
            d="M11 18.5L15.8 23.2L25.5 13.2"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5, delay: 0.22, ease: EASE_OUT }}
          />
        </svg>
      </motion.div>
    </div>
  )
}

function AnimatedReceivedIcon() {
  return (
    <div className="relative mx-auto flex h-22 w-22 items-center justify-center">
      <motion.span
        aria-hidden="true"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: [1, 1.12, 1], opacity: [0.55, 0.25, 0.55] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-0 rounded-full bg-[#A4DBE8]/45"
      />
      <motion.div
        initial={{ scale: 0.78, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.38, ease: EASE_OUT }}
        className="relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#003A70]/15 bg-[#003A70]/8 text-[#003A70]"
      >
        <svg className="h-8 w-8" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <motion.circle
            cx="18"
            cy="18"
            r="14"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="2.2"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
          />
          <motion.path
            d="M11.5 18.5L16 22.8L24.8 13.8"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.48, delay: 0.18, ease: EASE_OUT }}
          />
        </svg>
      </motion.div>
    </div>
  )
}

export default function ResultStep({ vacancy, applicant, resultado }) {
  const [copiedEmail, setCopiedEmail] = useState(false)
  const copyTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const firstName = getFirstName(applicant?.nombreCompleto)
  const isQualified = resultado === 'APTO'
  const requiredDocs = Array.isArray(vacancy?.requiredDocs)
    ? vacancy.requiredDocs.map((item) => String(item ?? '').trim()).filter(Boolean)
    : []
  const extraPhones = Array.isArray(vacancy?.extraPhones)
    ? vacancy.extraPhones.map((item) => String(item ?? '').trim()).filter(Boolean)
    : CORPORATE_CONTACTS.callPhones
  const rawContactValue = String(vacancy?.contactValue ?? '').trim()
  const isEmailContact = vacancy?.contactType === 'email' && rawContactValue.includes('@')

  async function handleCopyEmail() {
    const copied = await copyTextToClipboard(rawContactValue)
    if (!copied) return

    setCopiedEmail(true)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => {
      setCopiedEmail(false)
    }, 2500)
  }

  if (!isQualified) {
    return (
      <section className="p-6 text-center sm:p-9">
        <AnimatedReceivedIcon />

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.16, ease: EASE_OUT }}
          className="mt-4"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A4DBE8] bg-[#A4DBE8]/25 px-3 py-1 text-[11px] font-bold tracking-[0.1em] text-[#003A70] uppercase">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Registro confirmado</span>
          </span>

          <h2 className="mt-3 text-xl font-extrabold tracking-tight text-[#003A70] sm:text-2xl">
            {firstName ? `¡Gracias por postularte, ${firstName}!` : '¡Gracias por postularte!'}
          </h2>

          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#636466] sm:text-base">
            Tus datos para{' '}
            <span className="font-bold text-[#003A70]">{vacancy.title}</span> quedaron registrados
            correctamente en la cartera de talento de UPCJ (ASR Group).
          </p>

          <div className="mx-auto mt-5 max-w-md rounded-2xl border border-[#A7A9AC]/30 bg-[#F5F6F7] px-4 py-3.5 text-sm leading-relaxed text-[#636466]">
            Nuestro equipo de Reclutamiento revisará tu información y se pondrá en contacto contigo
            cuando se abra una oportunidad acorde a tu perfil.
          </div>

          <p className="mt-6 border-t border-[#A7A9AC]/25 pt-4 text-xs font-medium text-[#636466]">
            Agradecemos tu interés en formar parte de UPCJ. Ya puedes cerrar esta ventana de forma
            segura.
          </p>
        </motion.div>
      </section>
    )
  }

  const whatsappUrl = buildWhatsAppUrl(vacancy, applicant)
  const emailUrl = buildEmailUrl(vacancy, applicant)

  return (
    <section className="p-6 sm:p-8">
      <div className="text-center">
        <AnimatedSuccessIcon />

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.2, ease: EASE_OUT }}
          className="mt-4"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7EC34A]/55 bg-[#D9EA9A]/55 px-3 py-1 text-[11px] font-bold tracking-[0.1em] text-[#008F4C] uppercase">
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
            <span>Pre-filtro aprobado</span>
          </span>

          <h2 className="mt-3 text-xl font-extrabold leading-tight tracking-tight text-[#003A70] sm:text-2xl">
            {firstName
              ? `¡Excelente, ${firstName}! Cumples con el perfil`
              : '¡Excelente! Cumples con el perfil'}
          </h2>

          <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-[#636466] sm:text-base">
            Tu registro para{' '}
            <span className="font-bold text-[#003A70]">{vacancy.title}</span> fue guardado con
            éxito. Da el siguiente paso para recibir seguimiento directo del equipo de reclutamiento
            de UPCJ (ASR Group).
          </p>
        </motion.div>
      </div>

      {requiredDocs.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.32, ease: EASE_OUT }}
          className="mt-6 rounded-2xl border border-[#7EC34A]/40 bg-[#F5F6F7]/85 p-4 sm:p-5"
        >
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#003A70]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#008F4C]/12 text-[#008F4C]">
              <FileText className="h-4 w-4" />
            </span>
            <h3>Documentos requeridos</h3>
          </div>
          <p className="mt-1 text-xs text-[#636466]">
            Ten a la mano la siguiente documentación para agilizar tu proceso:
          </p>
          <ul className="mt-3.5 space-y-2.5 text-sm text-black">
            {requiredDocs.map((docItem, index) => (
              <motion.li
                key={`${docItem}-${index}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.28,
                  delay: 0.38 + Math.min(index * 0.055, 0.25),
                  ease: EASE_OUT,
                }}
                className="flex items-start gap-2.5 rounded-xl bg-white px-3.5 py-2.5 shadow-2xs ring-1 ring-[#A7A9AC]/20"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#7EC34A]/20 text-[#7EC34A]">
                  <Check className="h-3.5 w-3.5" strokeWidth={3.2} />
                </span>
                <span className="font-medium leading-snug text-black">{docItem}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.44, ease: EASE_OUT }}
        className="mt-6 space-y-3"
      >
        {isEmailContact ? (
          <>
            <motion.a
              href={emailUrl}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.985 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#008F4C] px-5 py-3.5 text-base font-bold text-white shadow-[0_12px_28px_-10px_rgba(0,143,76,0.6)] transition-colors hover:bg-[#719949] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-2"
            >
              <Mail className="h-5 w-5 shrink-0" />
              <span>Enviar correo con mi postulación</span>
            </motion.a>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#A7A9AC]/50 bg-white px-4 py-2.5 text-sm font-semibold text-[#003A70] transition hover:border-[#008F4C] hover:bg-[#D9EA9A]/25"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-4 w-4 shrink-0 text-[#008F4C]" />
                  <span className="text-[#008F4C]">Correo copiado: {rawContactValue}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 shrink-0 text-[#636466]" />
                  <span>Copiar correo ({rawContactValue})</span>
                </>
              )}
            </button>
          </>
        ) : (
          <>
            <motion.a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.985 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className="inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#008F4C] px-6 py-3.5 text-base font-extrabold text-white shadow-[0_14px_30px_-10px_rgba(0,143,76,0.65)] ring-2 ring-[#7EC34A]/35 transition-colors hover:bg-[#719949] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-2 sm:text-lg"
            >
              <MessageCircle className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" strokeWidth={2.3} />
              <span>Continuar por WhatsApp</span>
            </motion.a>

            {extraPhones.length > 0 && (
              <div className="rounded-xl border border-[#A7A9AC]/25 bg-[#F5F6F7]/70 px-4 py-3 text-center text-xs text-[#636466]">
                <p className="inline-flex items-center justify-center gap-1.5 font-semibold text-[#003A70]">
                  <Phone className="h-3.5 w-3.5 text-[#008F4C]" />
                  <span>Teléfonos de respaldo (solo llamadas):</span>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
                  {extraPhones.map((phone, index) => (
                    <span key={`${phone}-${index}`} className="inline-flex items-center gap-2.5">
                      <a
                        href={`tel:${phone.replace(/\s+/g, '')}`}
                        className="font-bold tabular-nums text-[#003A70] transition hover:text-[#008F4C] hover:underline"
                      >
                        {phone}
                      </a>
                      {index < extraPhones.length - 1 && (
                        <span className="text-[#A7A9AC]" aria-hidden="true">
                          •
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>

      <p className="mt-6 border-t border-[#A7A9AC]/25 pt-4 text-center text-xs font-medium text-[#636466]">
        Tu postulación ya quedó guardada. Puedes cerrar esta ventana una vez concluido el
        contacto.
      </p>
    </section>
  )
}

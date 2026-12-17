import { useEffect, useRef, useState } from 'react'
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileText,
  Mail,
  MessageCircle,
  Phone,
} from 'lucide-react'
import {
  CORPORATE_CONTACTS,
  buildEmailUrl,
  buildWhatsAppUrl,
  copyTextToClipboard,
} from '../../utils/formHelpers'

function getFirstName(fullName) {
  const trimmed = String(fullName ?? '').trim()
  if (!trimmed) return ''
  return trimmed.split(/\s+/)[0]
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
      <section className="rounded-2xl border border-[#A7A9AC]/45 bg-white p-6 text-center shadow-xs sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#A7A9AC]/40 bg-[#F5F6F7] text-[#636466]">
          <ClipboardCheck className="h-8 w-8" strokeWidth={1.9} />
        </div>

        <h2 className="mt-4 text-xl font-bold text-black sm:text-2xl">
          {firstName ? `¡Gracias por postularte, ${firstName}!` : '¡Gracias por postularte!'}
        </h2>

        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#636466] sm:text-base">
          Tus datos para <span className="font-semibold text-black">{vacancy.title}</span> fueron
          registrados correctamente en la cartera de talento de UPCJ (ASR Group).
        </p>

        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#636466]">
          Nuestro equipo de Reclutamiento revisará tu información y te contactará cuando surja una
          oportunidad acorde a tu perfil.
        </p>

        <p className="mt-6 border-t border-[#A7A9AC]/25 pt-4 text-xs font-medium text-[#636466]">
          Ya puedes cerrar esta ventana de forma segura.
        </p>
      </section>
    )
  }

  const whatsappUrl = buildWhatsAppUrl(vacancy, applicant)
  const emailUrl = buildEmailUrl(vacancy, applicant)

  return (
    <section className="rounded-2xl border border-[#008F4C]/35 bg-white p-6 shadow-xs sm:p-8">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D9EA9A]/55 text-[#008F4C]">
          <CheckCircle2 className="h-9 w-9" strokeWidth={2.2} />
        </div>

        <h2 className="mt-4 text-xl font-bold text-black sm:text-2xl">
          {firstName
            ? `¡Excelente, ${firstName}! Tu registro fue exitoso`
            : '¡Excelente! Tu registro fue exitoso'}
        </h2>

        <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-[#636466] sm:text-base">
          Cumples con los requisitos principales para{' '}
          <span className="font-semibold text-black">{vacancy.title}</span>. Completa el siguiente
          paso para dar seguimiento directo con el equipo de reclutamiento de UPCJ (ASR Group).
        </p>
      </div>

      {requiredDocs.length > 0 && (
        <div className="mt-6 rounded-2xl border border-[#A7A9AC]/35 bg-[#F5F6F7] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-black">
            <FileText className="h-4 w-4 shrink-0 text-[#008F4C]" />
            <h3>Documentos y requisitos</h3>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-black">
            {requiredDocs.map((docItem, index) => (
              <li key={`${docItem}-${index}`} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#008F4C]/15 text-[#008F4C]">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <span className="leading-snug">{docItem}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {isEmailContact ? (
          <>
            <a
              href={emailUrl}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#008F4C] px-5 py-3 text-base font-semibold text-white transition hover:bg-[#719949] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-2"
            >
              <Mail className="h-5 w-5 shrink-0" />
              <span>Enviar correo con mi postulación</span>
            </a>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#A7A9AC] bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:border-[#008F4C] hover:bg-[#D9EA9A]/25"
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
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#008F4C] px-5 py-3 text-base font-semibold text-white transition hover:bg-[#719949] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-2"
            >
              <MessageCircle className="h-5 w-5 shrink-0" />
              <span>Continuar por WhatsApp</span>
            </a>

            {extraPhones.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-1 text-xs text-[#636466]">
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  <span>También puedes llamar al:</span>
                </span>
                {extraPhones.map((phone, index) => (
                  <span key={`${phone}-${index}`} className="inline-flex items-center gap-2">
                    <a
                      href={`tel:${phone.replace(/\s+/g, '')}`}
                      className="font-semibold text-black hover:text-[#008F4C] hover:underline"
                    >
                      {phone}
                    </a>
                    {index < extraPhones.length - 1 && (
                      <span className="text-[#A7A9AC]" aria-hidden="true">
                        /
                      </span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <p className="mt-6 border-t border-[#A7A9AC]/25 pt-4 text-center text-xs font-medium text-[#636466]">
        Tu postulación ya quedó guardada. Ya puedes cerrar esta ventana una vez concluido el
        contacto.
      </p>
    </section>
  )
}

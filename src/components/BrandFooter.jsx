import { MessageCircle, Phone } from 'lucide-react'
import { CORPORATE_CONTACTS } from '../utils/formHelpers'

export default function BrandFooter({ maxWidthClass = 'max-w-2xl' }) {
  return (
    <footer className="mt-auto border-t border-[#A7A9AC]/35 bg-white">
      <div
        className={`mx-auto flex w-full ${maxWidthClass} flex-col gap-3 px-4 py-5 text-xs text-[#636466] sm:flex-row sm:items-center sm:justify-between`}
      >
        <div>
          <p className="font-semibold text-black">Atención a candidatos UPCJ</p>
          <p className="mt-0.5 text-[#636466]">
            Unión de Productores de Caña de Joachín — ASR Group
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <a
            href={CORPORATE_CONTACTS.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1.5 font-medium text-[#008F4C] transition hover:text-[#719949] hover:underline"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span>WhatsApp y llamadas: {CORPORATE_CONTACTS.whatsappDisplay}</span>
          </a>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1 text-[#636466]">
              <Phone className="h-3.5 w-3.5 shrink-0" />
              <span>Solo llamadas:</span>
            </span>
            {CORPORATE_CONTACTS.callPhones.map((phone, index) => {
              const telHref = `tel:${phone.replace(/\s+/g, '')}`
              return (
                <span key={phone} className="inline-flex items-center gap-2">
                  <a
                    href={telHref}
                    className="font-medium text-[#636466] transition hover:text-black hover:underline"
                  >
                    {phone}
                  </a>
                  {index < CORPORATE_CONTACTS.callPhones.length - 1 && (
                    <span className="text-[#A7A9AC]" aria-hidden="true">
                      /
                    </span>
                  )}
                </span>
              )
            })}
          </div>
        </div>
      </div>
    </footer>
  )
}

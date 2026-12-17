import { motion } from 'framer-motion'
import { Banknote, MapPin, Navigation, ShieldCheck } from 'lucide-react'

function splitVacancyTitle(rawTitle) {
  const clean = String(rawTitle ?? '').trim()
  if (!clean) {
    return { mainTitle: 'Convocatoria UPCJ', accent: '' }
  }
  const match = clean.match(/^(.*?)\s*\(([^()]+)\)\s*$/)
  if (match && match[1].trim()) {
    return {
      mainTitle: match[1].trim(),
      accent: match[2].trim(),
    }
  }
  return { mainTitle: clean, accent: '' }
}

const EASE_OUT = [0.22, 1, 0.36, 1]

export default function VacancyHero({ vacancy = null, variant = 'active' }) {
  const isActive = variant === 'active' && vacancy
  const { mainTitle, accent } = isActive
    ? splitVacancyTitle(vacancy.title)
    : { mainTitle: '', accent: '' }

  const fallbackAccent =
    isActive && vacancy.category
      ? `Área ${vacancy.category} · UPCJ`
      : 'Unión de Productores de Caña de Joachín'

  const statusMeta = {
    active: {
      badge: 'UPCJ • CONVOCATORIA ACTIVA',
      showPulse: true,
    },
    loading: {
      badge: 'UPCJ • RECLUTAMIENTO',
      showPulse: true,
      title: 'Cargando convocatoria',
      subtitle: 'Unión de Productores de Caña de Joachín',
    },
    unavailable: {
      badge: 'UPCJ • CONVOCATORIA NO ACTIVA',
      showPulse: false,
      title: 'Convocatoria no disponible',
      subtitle: 'Reclutamiento y Selección',
    },
    error: {
      badge: 'UPCJ • RECLUTAMIENTO',
      showPulse: false,
      title: 'No pudimos cargar la vacante',
      subtitle: 'Intenta nuevamente en unos momentos',
    },
  }[variant]

  return (
    <section className="asr-hero-gradient relative overflow-hidden text-white">
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#003A70]/35 via-[#003A70]/12 to-transparent"
        aria-hidden="true"
      />

      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1200 460"
        aria-hidden="true"
      >
        <defs>
          <pattern id="upcj-hero-dots" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="1.4" fill="#FFFFFF" />
          </pattern>
        </defs>
        <rect width="1200" height="460" fill="url(#upcj-hero-dots)" />
        <g fill="none" stroke="#FFFFFF" strokeLinecap="round">
          <path d="M840 480 C 860 300, 960 150, 1210 60" strokeWidth="2.5" strokeOpacity="0.9" />
          <path d="M895 480 C 925 320, 1020 195, 1225 130" strokeWidth="2" strokeOpacity="0.7" />
          <path d="M950 480 C 985 350, 1070 250, 1240 205" strokeWidth="1.8" strokeOpacity="0.55" />
          <path d="M-80 390 C 120 310, 290 290, 520 440" strokeWidth="2" strokeOpacity="0.45" />
          <path d="M-60 445 C 140 365, 310 345, 560 475" strokeWidth="1.5" strokeOpacity="0.35" />
        </g>
        <path
          d="M930 470 C 915 310, 1005 160, 1185 82 C 1075 188, 1005 320, 1005 470 Z"
          fill="#D9EA9A"
          fillOpacity="0.28"
        />
        <path
          d="M1015 470 C 1020 345, 1095 235, 1220 175 C 1135 268, 1082 362, 1078 470 Z"
          fill="#FFDD09"
          fillOpacity="0.16"
        />
      </svg>

      <div
        className={`relative z-10 mx-auto w-full max-w-2xl px-4 ${
          isActive ? 'pt-8 pb-20 sm:pt-10 sm:pb-24' : 'pt-8 pb-18 text-center sm:pt-11 sm:pb-22'
        }`}
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE_OUT }}
          className={`flex flex-wrap items-center gap-2 ${isActive ? '' : 'justify-center'}`}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#003A70]/30 px-3.5 py-1 text-[11px] font-bold tracking-[0.12em] text-white uppercase backdrop-blur-xs">
            {statusMeta.showPulse && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FFDD09] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FFDD09]" />
              </span>
            )}
            <span>{statusMeta.badge}</span>
          </span>

          {isActive && vacancy.category && (
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur-xs">
              {vacancy.category}
            </span>
          )}
        </motion.div>

        {isActive ? (
          <>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06, ease: EASE_OUT }}
              className="mt-4"
            >
              <h1 className="text-2xl font-extrabold leading-[1.15] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,58,112,0.2)] sm:text-3xl md:text-[2.15rem]">
                {mainTitle}
              </h1>
              <p className="mt-2 text-base font-bold leading-snug tracking-tight text-[#FFDD09] drop-shadow-[0_1px_6px_rgba(0,58,112,0.28)] sm:text-lg">
                {accent || fallbackAccent}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.14, ease: EASE_OUT }}
              className="mt-5 flex flex-wrap items-start gap-2"
            >
              {vacancy.showSalary === true && vacancy.salarySummary && (
                <div className="inline-flex items-start gap-2 rounded-2xl border border-[#FFDD09] bg-[#FFDD09] px-3.5 py-2 text-xs font-extrabold leading-snug text-[#003A70] shadow-[0_8px_20px_-8px_rgba(0,58,112,0.45)] sm:text-[13px]">
                  <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-[#003A70]" strokeWidth={2.3} />
                  <span>{vacancy.salarySummary}</span>
                </div>
              )}

              {vacancy.location && (
                <div className="inline-flex items-start gap-2 rounded-2xl border border-white/20 bg-[#003A70]/28 px-3.5 py-2 text-xs font-medium leading-snug text-white backdrop-blur-xs sm:text-[13px]">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#BCD853]" strokeWidth={2.2} />
                  <span>{vacancy.location}</span>
                </div>
              )}

              {vacancy.zones && (
                <div className="inline-flex items-start gap-2 rounded-2xl border border-white/20 bg-[#003A70]/28 px-3.5 py-2 text-xs font-medium leading-snug text-white backdrop-blur-xs sm:text-[13px]">
                  <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-[#A4DBE8]" strokeWidth={2.2} />
                  <span>Zonas: {vacancy.zones}</span>
                </div>
              )}

              {vacancy.benefitsSummary && (
                <div className="inline-flex items-start gap-2 rounded-2xl border border-white/20 bg-[#003A70]/22 px-3.5 py-2 text-xs font-medium leading-snug text-white/95 backdrop-blur-xs sm:text-[13px]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D9EA9A]" strokeWidth={2.2} />
                  <span>{vacancy.benefitsSummary}</span>
                </div>
              )}
            </motion.div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.06, ease: EASE_OUT }}
            className="mt-4"
          >
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,58,112,0.2)] sm:text-3xl">
              {statusMeta.title}
            </h1>
            <p className="mt-1.5 text-sm font-bold text-[#FFDD09] sm:text-base">
              {statusMeta.subtitle}
            </p>
          </motion.div>
        )}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 leading-none" aria-hidden="true">
        <svg
          className="block h-10 w-full sm:h-14 md:h-16"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0,48 C260,118 520,12 820,66 C1080,112 1280,82 1440,42 L1440,120 L0,120 Z"
            fill="#FFFFFF"
            fillOpacity="0.22"
          />
          <path
            d="M0,68 C320,12 640,122 1020,62 C1210,32 1350,48 1440,64 L1440,120 L0,120 Z"
            fill="#FFFFFF"
            fillOpacity="0.48"
          />
          <path
            d="M0,84 C360,128 720,38 1120,82 C1260,97 1365,92 1440,80 L1440,120 L0,120 Z"
            fill="#F5F6F7"
          />
        </svg>
      </div>
    </section>
  )
}

import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Calendar, Check, MapPin, Phone, User } from 'lucide-react'
import {
  formatPhoneDisplay,
  isValidAge,
  isValidPhone,
  sanitizeAge,
  sanitizePhone,
} from '../../utils/formHelpers'

function ValidCheckIndicator({ show }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          initial={{ scale: 0, opacity: 0, rotate: -25 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 480, damping: 24 }}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-[#008F4C] text-white shadow-2xs"
        >
          <Check className="h-3 w-3" strokeWidth={3.2} />
        </motion.span>
      )}
    </AnimatePresence>
  )
}

function getInputClassName(hasError, isValid) {
  const base =
    'block min-h-[50px] w-full rounded-xl border-2 bg-white pr-11 pl-11 text-base text-black placeholder:text-[#A7A9AC] transition-all duration-200 focus:outline-none focus:ring-4'
  if (hasError) {
    return `${base} border-[#DB6B30] focus:border-[#DB6B30] focus:ring-[#DB6B30]/15`
  }
  if (isValid) {
    return `${base} border-[#7EC34A]/80 focus:border-[#008F4C] focus:ring-[#008F4C]/15`
  }
  return `${base} border-[#A7A9AC]/45 hover:border-[#A7A9AC]/80 focus:border-[#008F4C] focus:ring-[#008F4C]/15`
}

export default function BasicInfoStep({ values, errors, onChange, onNext }) {
  const phoneDigits = sanitizePhone(values.telefono)
  const isNameValid = String(values.nombreCompleto ?? '').trim().length >= 3 && !errors.nombreCompleto
  const isPhoneValid = isValidPhone(phoneDigits) && !errors.telefono
  const isMunicipioValid = String(values.municipio ?? '').trim().length >= 2 && !errors.municipio
  const isAgeValid = isValidAge(values.edad) && !errors.edad

  function handleSubmit(event) {
    event.preventDefault()
    onNext()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-7">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight text-[#003A70] sm:text-xl">
          Tus datos básicos
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[#636466]">
          Compártenos tu información de contacto para iniciar tu postulación en minutos.
        </p>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="nombreCompleto"
            className="block text-sm font-semibold text-[#003A70]"
          >
            Nombre completo
          </label>
          <div className="group relative mt-1.5">
            <User
              className={`pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 transition-colors ${
                errors.nombreCompleto
                  ? 'text-[#DB6B30]'
                  : isNameValid
                    ? 'text-[#008F4C]'
                    : 'text-[#636466] group-focus-within:text-[#008F4C]'
              }`}
              strokeWidth={2.2}
            />
            <input
              id="nombreCompleto"
              name="nombreCompleto"
              type="text"
              autoComplete="name"
              placeholder="Ej. Juan Carlos Pérez López"
              value={values.nombreCompleto}
              onChange={(event) => onChange('nombreCompleto', event.target.value)}
              aria-invalid={Boolean(errors.nombreCompleto)}
              aria-describedby={errors.nombreCompleto ? 'nombreCompleto-error' : undefined}
              className={getInputClassName(Boolean(errors.nombreCompleto), isNameValid)}
            />
            <ValidCheckIndicator show={isNameValid} />
          </div>
          <AnimatePresence initial={false}>
            {errors.nombreCompleto && (
              <motion.p
                id="nombreCompleto-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="mt-1.5 text-xs font-semibold text-[#DB6B30]"
              >
                {errors.nombreCompleto}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="telefono" className="block text-sm font-semibold text-[#003A70]">
              Teléfono / WhatsApp
            </label>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums transition-colors ${
                isPhoneValid
                  ? 'bg-[#D9EA9A]/65 text-[#008F4C]'
                  : 'bg-[#F5F6F7] text-[#636466]'
              }`}
            >
              {phoneDigits.length}/10 dígitos
            </span>
          </div>
          <div className="group relative mt-1.5">
            <Phone
              className={`pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 transition-colors ${
                errors.telefono
                  ? 'text-[#DB6B30]'
                  : isPhoneValid
                    ? 'text-[#008F4C]'
                    : 'text-[#636466] group-focus-within:text-[#008F4C]'
              }`}
              strokeWidth={2.2}
            />
            <input
              id="telefono"
              name="telefono"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="229 000 0000"
              value={formatPhoneDisplay(phoneDigits)}
              onChange={(event) => onChange('telefono', sanitizePhone(event.target.value))}
              aria-invalid={Boolean(errors.telefono)}
              aria-describedby={errors.telefono ? 'telefono-error' : 'telefono-hint'}
              className={`${getInputClassName(Boolean(errors.telefono), isPhoneValid)} tracking-wide`}
            />
            <ValidCheckIndicator show={isPhoneValid} />
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {errors.telefono ? (
              <motion.p
                key="tel-err"
                id="telefono-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="mt-1.5 text-xs font-semibold text-[#DB6B30]"
              >
                {errors.telefono}
              </motion.p>
            ) : (
              <motion.p
                key="tel-hint"
                id="telefono-hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="mt-1.5 text-xs text-[#636466]"
              >
                {isPhoneValid
                  ? 'Número de WhatsApp completo y válido.'
                  : 'Ingresa 10 dígitos sin lada +52 ni espacios extra.'}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="municipio" className="block text-sm font-semibold text-[#003A70]">
              Municipio / Localidad
            </label>
            <div className="group relative mt-1.5">
              <MapPin
                className={`pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 transition-colors ${
                  errors.municipio
                    ? 'text-[#DB6B30]'
                    : isMunicipioValid
                      ? 'text-[#008F4C]'
                      : 'text-[#636466] group-focus-within:text-[#008F4C]'
                }`}
                strokeWidth={2.2}
              />
              <input
                id="municipio"
                name="municipio"
                type="text"
                autoComplete="address-level2"
                placeholder="Ej. La Tinaja, Cotaxtla"
                value={values.municipio}
                onChange={(event) => onChange('municipio', event.target.value)}
                aria-invalid={Boolean(errors.municipio)}
                aria-describedby={errors.municipio ? 'municipio-error' : undefined}
                className={getInputClassName(Boolean(errors.municipio), isMunicipioValid)}
              />
              <ValidCheckIndicator show={isMunicipioValid} />
            </div>
            <AnimatePresence initial={false}>
              {errors.municipio && (
                <motion.p
                  id="municipio-error"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="mt-1.5 text-xs font-semibold text-[#DB6B30]"
                >
                  {errors.municipio}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div>
            <label htmlFor="edad" className="block text-sm font-semibold text-[#003A70]">
              Edad
            </label>
            <div className="group relative mt-1.5">
              <Calendar
                className={`pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 transition-colors ${
                  errors.edad
                    ? 'text-[#DB6B30]'
                    : isAgeValid
                      ? 'text-[#008F4C]'
                      : 'text-[#636466] group-focus-within:text-[#008F4C]'
                }`}
                strokeWidth={2.2}
              />
              <input
                id="edad"
                name="edad"
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="18 a 70"
                value={values.edad}
                onChange={(event) => onChange('edad', sanitizeAge(event.target.value))}
                aria-invalid={Boolean(errors.edad)}
                aria-describedby={errors.edad ? 'edad-error' : 'edad-hint'}
                className={`${getInputClassName(Boolean(errors.edad), isAgeValid)} tabular-nums`}
              />
              <ValidCheckIndicator show={isAgeValid} />
            </div>
            <AnimatePresence mode="wait" initial={false}>
              {errors.edad ? (
                <motion.p
                  key="edad-err"
                  id="edad-error"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="mt-1.5 text-xs font-semibold text-[#DB6B30]"
                >
                  {errors.edad}
                </motion.p>
              ) : (
                <motion.p
                  key="edad-hint"
                  id="edad-hint"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="mt-1.5 text-xs text-[#636466]"
                >
                  Años cumplidos
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="mt-7">
        <motion.button
          type="submit"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="group inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-5 py-3 text-base font-bold text-white shadow-[0_10px_24px_-10px_rgba(0,143,76,0.55)] transition-colors hover:bg-[#719949] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-2"
        >
          <span>Continuar al pre-filtro</span>
          <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
        </motion.button>
      </div>
    </form>
  )
}

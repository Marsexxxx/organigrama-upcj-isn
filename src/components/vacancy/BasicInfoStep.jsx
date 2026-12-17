import { ArrowRight } from 'lucide-react'
import { formatPhoneDisplay, sanitizeAge, sanitizePhone } from '../../utils/formHelpers'

export default function BasicInfoStep({ values, errors, onChange, onNext }) {
  const phoneDigits = sanitizePhone(values.telefono)

  function handleSubmit(event) {
    event.preventDefault()
    onNext()
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-[#A7A9AC]/40 bg-white p-5 shadow-xs sm:p-6"
    >
      <div>
        <h2 className="text-lg font-bold text-black">Tus datos básicos</h2>
        <p className="mt-1 text-sm text-[#636466]">
          Compártenos tu información de contacto para registrar tu postulación.
        </p>
      </div>

      <div className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="nombreCompleto"
            className="block text-sm font-semibold text-black"
          >
            Nombre completo
          </label>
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
            className={`mt-1.5 block min-h-[48px] w-full rounded-xl border bg-white px-3.5 text-base text-black placeholder:text-[#A7A9AC] transition focus:outline-none focus:ring-2 ${
              errors.nombreCompleto
                ? 'border-[#DB6B30] focus:border-[#DB6B30] focus:ring-[#DB6B30]/20'
                : 'border-[#A7A9AC]/70 focus:border-[#008F4C] focus:ring-[#008F4C]/20'
            }`}
          />
          {errors.nombreCompleto && (
            <p id="nombreCompleto-error" className="mt-1.5 text-xs font-medium text-[#DB6B30]">
              {errors.nombreCompleto}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="telefono"
              className="block text-sm font-semibold text-black"
            >
              Teléfono / WhatsApp
            </label>
            <span
              className={`text-xs font-medium tabular-nums ${
                phoneDigits.length === 10 ? 'text-[#008F4C]' : 'text-[#636466]'
              }`}
            >
              {phoneDigits.length}/10 dígitos
            </span>
          </div>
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
            className={`mt-1.5 block min-h-[48px] w-full rounded-xl border bg-white px-3.5 text-base tracking-wide text-black placeholder:text-[#A7A9AC] transition focus:outline-none focus:ring-2 ${
              errors.telefono
                ? 'border-[#DB6B30] focus:border-[#DB6B30] focus:ring-[#DB6B30]/20'
                : 'border-[#A7A9AC]/70 focus:border-[#008F4C] focus:ring-[#008F4C]/20'
            }`}
          />
          {errors.telefono ? (
            <p id="telefono-error" className="mt-1.5 text-xs font-medium text-[#DB6B30]">
              {errors.telefono}
            </p>
          ) : (
            <p id="telefono-hint" className="mt-1.5 text-xs text-[#636466]">
              Ingresa 10 dígitos sin lada +52 ni espacios extra.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="municipio"
              className="block text-sm font-semibold text-black"
            >
              Municipio / Localidad
            </label>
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
              className={`mt-1.5 block min-h-[48px] w-full rounded-xl border bg-white px-3.5 text-base text-black placeholder:text-[#A7A9AC] transition focus:outline-none focus:ring-2 ${
                errors.municipio
                  ? 'border-[#DB6B30] focus:border-[#DB6B30] focus:ring-[#DB6B30]/20'
                  : 'border-[#A7A9AC]/70 focus:border-[#008F4C] focus:ring-[#008F4C]/20'
              }`}
            />
            {errors.municipio && (
              <p id="municipio-error" className="mt-1.5 text-xs font-medium text-[#DB6B30]">
                {errors.municipio}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edad"
              className="block text-sm font-semibold text-black"
            >
              Edad
            </label>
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
              className={`mt-1.5 block min-h-[48px] w-full rounded-xl border bg-white px-3.5 text-base tabular-nums text-black placeholder:text-[#A7A9AC] transition focus:outline-none focus:ring-2 ${
                errors.edad
                  ? 'border-[#DB6B30] focus:border-[#DB6B30] focus:ring-[#DB6B30]/20'
                  : 'border-[#A7A9AC]/70 focus:border-[#008F4C] focus:ring-[#008F4C]/20'
              }`}
            />
            {errors.edad ? (
              <p id="edad-error" className="mt-1.5 text-xs font-medium text-[#DB6B30]">
                {errors.edad}
              </p>
            ) : (
              <p id="edad-hint" className="mt-1.5 text-xs text-[#636466]">
                Años cumplidos
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6">
        <button
          type="submit"
          className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-5 py-3 text-base font-semibold text-white transition hover:bg-[#719949] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-2"
        >
          <span>Continuar al pre-filtro</span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </form>
  )
}

const STEPS = [
  { number: 1, label: 'Datos básicos' },
  { number: 2, label: 'Pre-filtro' },
  { number: 3, label: 'Resultado' },
]

export default function StepProgress({ currentStep }) {
  const safeStep = Math.min(Math.max(currentStep, 1), STEPS.length)
  const progressPercent = Math.round((safeStep / STEPS.length) * 100)
  const activeStep = STEPS[safeStep - 1]

  return (
    <div className="rounded-2xl border border-[#A7A9AC]/40 bg-white px-4 py-3.5 shadow-xs">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-black">
          Paso {safeStep} de {STEPS.length}: {activeStep.label}
        </span>
        <span className="font-semibold tabular-nums text-[#008F4C]">
          {progressPercent}%
        </span>
      </div>

      <div
        className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F5F6F7]"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progreso del formulario: paso ${safeStep} de ${STEPS.length}`}
      >
        <div
          className="h-full rounded-full bg-[#008F4C] transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
        {STEPS.map((step) => {
          const isCompleted = step.number < safeStep
          const isCurrent = step.number === safeStep
          return (
            <div
              key={step.number}
              className={`truncate font-medium ${
                isCurrent
                  ? 'text-[#008F4C] font-semibold'
                  : isCompleted
                    ? 'text-[#719949]'
                    : 'text-[#636466]'
              } ${step.number === 2 ? 'text-center' : step.number === 3 ? 'text-right' : 'text-left'}`}
            >
              {step.number}. {step.label}
            </div>
          )
        })}
      </div>
    </div>
  )
}

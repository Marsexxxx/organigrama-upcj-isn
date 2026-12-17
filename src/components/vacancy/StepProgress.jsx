import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'

const STEPS = [
  { number: 1, label: 'Datos básicos' },
  { number: 2, label: 'Pre-filtro' },
  { number: 3, label: 'Resultado' },
]

export default function StepProgress({
  currentStep,
  progressPercent,
  onSelectStep,
  canNavigateBack = false,
}) {
  const safeStep = Math.min(Math.max(currentStep, 1), STEPS.length)
  const safePercent = Math.min(Math.max(Math.round(progressPercent), 0), 100)
  const activeStep = STEPS[safeStep - 1]

  return (
    <div className="border-b border-[#A7A9AC]/25 bg-gradient-to-b from-white to-[#F5F6F7]/65 px-5 py-4 sm:px-7 sm:py-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-[0.1em] text-[#636466] uppercase">
            Paso {safeStep} de {STEPS.length}
          </p>
          <p className="truncate text-sm font-bold text-[#003A70] sm:text-base">
            {activeStep.label}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[11px] font-medium text-[#636466] hidden sm:inline">Avance</span>
          <span className="inline-flex min-w-[54px] items-center justify-center rounded-full border border-[#7EC34A]/45 bg-[#D9EA9A]/50 px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#008F4C]">
            {safePercent}%
          </span>
        </div>
      </div>

      <div
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#A7A9AC]/25"
        role="progressbar"
        aria-valuenow={safePercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progreso de la postulación: ${safePercent} por ciento`}
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#008F4C] via-[#719949] to-[#7EC34A]"
          initial={false}
          animate={{ width: `${safePercent}%` }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      <div className="relative mt-4 grid grid-cols-3">
        <div
          className="pointer-events-none absolute top-4 right-[16.666%] left-[16.666%] h-[2px] rounded-full bg-[#A7A9AC]/35"
          aria-hidden="true"
        >
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#008F4C] to-[#7EC34A]"
            initial={false}
            animate={{ width: `${((safeStep - 1) / (STEPS.length - 1)) * 100}%` }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>

        {STEPS.map((step) => {
          const isCompleted = step.number < safeStep
          const isCurrent = step.number === safeStep
          const isClickable =
            (canNavigateBack && step.number === 1 && safeStep === 2) ||
            (step.number === 2 && safeStep === 1 && Boolean(onSelectStep))

          return (
            <button
              key={step.number}
              type="button"
              disabled={!isClickable}
              onClick={() => {
                if (isClickable) onSelectStep?.(step.number)
              }}
              aria-current={isCurrent ? 'step' : undefined}
              className={`group relative z-10 flex flex-col items-center gap-1.5 text-center focus:outline-none ${
                isClickable ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              <motion.span
                initial={false}
                animate={{ scale: isCurrent ? 1.06 : 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold transition-colors ${
                  isCompleted
                    ? 'bg-[#008F4C] text-white shadow-xs group-hover:bg-[#719949]'
                    : isCurrent
                      ? 'bg-gradient-to-br from-[#008F4C] to-[#7EC34A] text-white shadow-sm ring-4 ring-[#D9EA9A]/80'
                      : 'border-2 border-[#A7A9AC]/55 bg-white text-[#636466]'
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isCompleted ? (
                    <motion.span
                      key="check"
                      initial={{ scale: 0, rotate: -35 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 26 }}
                      className="flex items-center justify-center"
                    >
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="num"
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.7, opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="tabular-nums"
                    >
                      {step.number}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.span>

              <span
                className={`max-w-full truncate px-1 text-[11px] leading-tight sm:text-xs ${
                  isCurrent
                    ? 'font-bold text-[#003A70]'
                    : isCompleted
                      ? 'font-semibold text-[#008F4C] group-hover:underline'
                      : 'font-medium text-[#636466]'
                }`}
              >
                {step.label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, ArrowLeft, Check, Loader2, Send } from 'lucide-react'

const EASE_OUT = [0.22, 1, 0.36, 1]

export default function ScreeningStep({
  questions,
  answers,
  showValidation,
  submitError,
  isSubmitting,
  onSelectAnswer,
  onBack,
  onSubmit,
}) {
  const totalQuestions = questions.length
  const answeredCount = questions.filter((question) => {
    const value = answers[question.id]
    return value !== undefined && value !== null && value !== ''
  }).length
  const missingCount = totalQuestions - answeredCount
  const allAnswered = missingCount === 0

  function handleFormSubmit(event) {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={handleFormSubmit} className="p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-[#003A70] sm:text-xl">
            Pre-filtro de la vacante
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#636466]">
            Selecciona la opción que mejor describa tu perfil en cada pregunta.
          </p>
        </div>

        <motion.span
          layout
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
            allAnswered
              ? 'border-[#7EC34A]/60 bg-[#D9EA9A]/60 text-[#008F4C]'
              : 'border-[#A7A9AC]/35 bg-[#F5F6F7] text-[#003A70]'
          }`}
        >
          {allAnswered && totalQuestions > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 24 }}
              className="flex h-4 w-4 items-center justify-center rounded-full bg-[#008F4C] text-white"
            >
              <Check className="h-2.5 w-2.5" strokeWidth={3.2} />
            </motion.span>
          )}
          <span>
            Respondidas {answeredCount} de {totalQuestions}
          </span>
        </motion.span>
      </div>

      {totalQuestions === 0 ? (
        <div className="mt-5 rounded-2xl border border-[#A4DBE8]/60 bg-[#F5F6F7]/80 p-4 text-sm text-[#636466]">
          Esta convocatoria no requiere preguntas adicionales. Haz clic en Enviar postulación para
          completar tu registro.
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {questions.map((question, index) => {
            const selectedValue = answers[question.id]
            const isUnanswered =
              selectedValue === undefined || selectedValue === null || selectedValue === ''
            const isMissingError = showValidation && isUnanswered
            const options = Array.isArray(question.options) ? question.options : []

            return (
              <motion.fieldset
                key={question.id}
                id={`question-${question.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(index * 0.045, 0.22),
                  ease: EASE_OUT,
                }}
                className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
                  isMissingError
                    ? 'border-[#DB6B30] bg-[#DB6B30]/5'
                    : !isUnanswered
                      ? 'border-[#7EC34A]/45 bg-[#F5F6F7]/55'
                      : 'border-[#A7A9AC]/30 bg-[#F5F6F7]/65'
                }`}
              >
                <legend className="sr-only">{question.label}</legend>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold tabular-nums transition-colors ${
                        isMissingError
                          ? 'bg-[#DB6B30] text-white'
                          : !isUnanswered
                            ? 'bg-[#008F4C] text-white'
                            : 'bg-[#003A70]/10 text-[#003A70]'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <p className="text-sm font-bold leading-snug text-[#003A70] sm:text-base">
                      {question.label}
                    </p>
                  </div>

                  <AnimatePresence>
                    {!isUnanswered && (
                      <motion.span
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 480, damping: 24 }}
                        aria-hidden="true"
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#008F4C] text-white"
                      >
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                <div className="mt-3.5 space-y-2.5" role="radiogroup" aria-label={question.label}>
                  {options.map((option) => {
                    const isSelected = selectedValue === option.value
                    return (
                      <motion.button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={isSubmitting}
                        whileHover={isSubmitting ? undefined : { y: -2 }}
                        whileTap={isSubmitting ? undefined : { scale: 0.985 }}
                        transition={{ type: 'spring', stiffness: 460, damping: 30 }}
                        onClick={() => onSelectAnswer(question.id, option.value)}
                        className={`flex min-h-[54px] w-full cursor-pointer items-center gap-3.5 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-70 sm:text-base ${
                          isSelected
                            ? 'border-[#008F4C] bg-[#D9EA9A]/30 text-[#003A70] shadow-[0_6px_16px_-6px_rgba(0,143,76,0.28)]'
                            : 'border-[#A7A9AC]/35 bg-white text-black shadow-2xs hover:border-[#7EC34A] hover:shadow-xs'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                            isSelected
                              ? 'border-[#008F4C] bg-[#008F4C] text-white'
                              : 'border-[#A7A9AC]/80 bg-white'
                          }`}
                        >
                          <AnimatePresence initial={false}>
                            {isSelected && (
                              <motion.span
                                initial={{ scale: 0, rotate: -30 }}
                                animate={{ scale: 1, rotate: 0 }}
                                exit={{ scale: 0 }}
                                transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                                className="flex items-center justify-center"
                              >
                                <Check className="h-3.5 w-3.5" strokeWidth={3.2} />
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </span>
                        <span className="leading-snug">{option.label}</span>
                      </motion.button>
                    )
                  })}
                </div>

                <AnimatePresence initial={false}>
                  {isMissingError && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="mt-2.5 text-xs font-semibold text-[#DB6B30]"
                    >
                      Selecciona una respuesta para continuar.
                    </motion.p>
                  )}
                </AnimatePresence>
              </motion.fieldset>
            )
          })}
        </div>
      )}

      <AnimatePresence initial={false}>
        {showValidation && !allAnswered && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 px-4 py-3 text-sm text-[#DB6B30]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="font-semibold">
              {missingCount === 1
                ? 'Falta responder 1 pregunta antes de enviar tu postulación.'
                : `Faltan responder ${missingCount} preguntas antes de enviar tu postulación.`}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {submitError && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 px-4 py-3 text-sm text-[#DB6B30]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="font-semibold">{submitError}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onBack}
          className="inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#A7A9AC]/55 bg-white px-5 py-3 text-sm font-bold text-[#636466] transition hover:border-[#003A70]/45 hover:text-[#003A70] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Atrás</span>
        </button>

        <motion.button
          type="submit"
          disabled={isSubmitting}
          whileHover={isSubmitting ? undefined : { scale: 1.01 }}
          whileTap={isSubmitting ? undefined : { scale: 0.99 }}
          className="inline-flex min-h-[52px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-5 py-3 text-base font-bold text-white shadow-[0_10px_24px_-10px_rgba(0,143,76,0.55)] transition-colors hover:bg-[#719949] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#008F4C]/70"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Enviando postulación...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4 shrink-0" />
              <span>Enviar postulación</span>
            </>
          )}
        </motion.button>
      </div>
    </form>
  )
}

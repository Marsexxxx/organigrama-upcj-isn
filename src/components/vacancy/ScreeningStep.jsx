import { AlertCircle, ArrowLeft, Check, Loader2, Send } from 'lucide-react'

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
    <form
      onSubmit={handleFormSubmit}
      className="rounded-2xl border border-[#A7A9AC]/40 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-black">Pre-filtro de la vacante</h2>
          <p className="mt-1 text-sm text-[#636466]">
            Selecciona una opción en cada pregunta para continuar.
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
            allAnswered
              ? 'bg-[#D9EA9A]/60 text-[#008F4C]'
              : 'bg-[#F5F6F7] text-[#636466]'
          }`}
        >
          {answeredCount} de {totalQuestions}
        </span>
      </div>

      {totalQuestions === 0 ? (
        <div className="mt-5 rounded-2xl border border-[#A7A9AC]/35 bg-[#F5F6F7]/70 p-4 text-sm text-[#636466]">
          Esta convocatoria no requiere preguntas adicionales. Haz clic en Enviar postulación para
          completar tu registro.
        </div>
      ) : (
      <div className="mt-5 space-y-5">
        {questions.map((question, index) => {
          const selectedValue = answers[question.id]
          const isUnanswered = selectedValue === undefined || selectedValue === null || selectedValue === ''
          const isMissingError = showValidation && isUnanswered
          const options = Array.isArray(question.options) ? question.options : []

          return (
            <fieldset
              key={question.id}
              id={`question-${question.id}`}
              className={`rounded-2xl border p-4 transition ${
                isMissingError
                  ? 'border-[#DB6B30] bg-[#DB6B30]/5'
                  : 'border-[#A7A9AC]/35 bg-[#F5F6F7]/50'
              }`}
            >
              <legend className="sr-only">{question.label}</legend>
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold leading-snug text-black sm:text-base">
                  <span className="mr-1.5 text-[#008F4C]">{index + 1}.</span>
                  {question.label}
                </p>
                {!isUnanswered && (
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#008F4C] text-white">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-2.5" role="radiogroup" aria-label={question.label}>
                {options.map((option) => {
                  const isSelected = selectedValue === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isSubmitting}
                      onClick={() => onSelectAnswer(question.id, option.value)}
                      className={`flex min-h-[52px] w-full cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-70 sm:text-base ${
                        isSelected
                          ? 'border-[#008F4C] bg-[#D9EA9A]/35 text-black'
                          : 'border-[#A7A9AC]/45 bg-white text-[#000000] hover:border-[#7EC34A]'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                          isSelected
                            ? 'border-[#008F4C] bg-[#008F4C] text-white'
                            : 'border-[#A7A9AC] bg-white'
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>
                      <span className="leading-snug">{option.label}</span>
                    </button>
                  )
                })}
              </div>

              {isMissingError && (
                <p className="mt-2.5 text-xs font-medium text-[#DB6B30]">
                  Selecciona una respuesta para esta pregunta.
                </p>
              )}
            </fieldset>
          )
        })}
      </div>
      )}

      {showValidation && !allAnswered && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#DB6B30]/50 bg-[#DB6B30]/10 px-3.5 py-3 text-sm text-[#DB6B30]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="font-medium">
            {missingCount === 1
              ? 'Falta responder 1 pregunta antes de enviar tu postulación.'
              : `Faltan responder ${missingCount} preguntas antes de enviar tu postulación.`}
          </p>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#DB6B30]/50 bg-[#DB6B30]/10 px-3.5 py-3 text-sm text-[#DB6B30]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="font-medium">{submitError}</p>
        </div>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onBack}
          className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#A7A9AC] bg-white px-5 py-3 text-sm font-semibold text-[#636466] transition hover:border-[#7EC34A] hover:text-black disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Atrás</span>
        </button>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-[50px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#008F4C] px-5 py-3 text-base font-semibold text-white transition hover:bg-[#719949] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#008F4C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#008F4C]/65"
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
        </button>
      </div>
    </form>
  )
}

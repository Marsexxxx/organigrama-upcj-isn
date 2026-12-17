import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { OUTCOME_OPTIONS } from '../../utils/formHelpers'

function getOutcomeAccentClass(outcome) {
  if (outcome === 'pass') return 'border-l-[#008F4C] bg-[#D9EA9A]/15'
  if (outcome === 'review') return 'border-l-[#FFDD09] bg-[#FFDD09]/10'
  if (outcome === 'fail') return 'border-l-[#DB6B30] bg-[#DB6B30]/5'
  return 'border-l-[#A7A9AC] bg-[#F5F6F7]/70'
}

export default function QuestionBuilder({
  questions,
  onAddQuestion,
  onUpdateQuestion,
  onMoveQuestion,
  onRemoveQuestion,
  onAddOption,
  onUpdateOption,
  onRemoveOption,
}) {
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-bold text-[#003A70] sm:text-base">
            Preguntas y reglas de filtro ({questions.length})
          </h3>
          <p className="text-xs text-[#636466]">
            Configura las preguntas que verá el candidato y cómo cada respuesta clasifica el
            resultado.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddQuestion}
          className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#008F4C] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#719949]"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Agregar pregunta</span>
        </button>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#A7A9AC] bg-[#F5F6F7]/60 p-6 text-center">
          <p className="text-sm font-semibold text-black">Sin preguntas configuradas</p>
          <p className="mt-1 text-xs text-[#636466]">
            Agrega preguntas eliminatorias o informativas para pre-filtrar automáticamente a los
            candidatos.
          </p>
          <button
            type="button"
            onClick={onAddQuestion}
            className="mt-3 inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#008F4C] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#008F4C] transition hover:bg-[#D9EA9A]/30"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar primera pregunta</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((question, qIndex) => {
            const hasEliminatoryInfo =
              question.isEliminatory && question.options.some((opt) => opt.outcome === 'info')

            return (
              <div
                key={question._uid}
                className="rounded-2xl border border-[#A7A9AC]/50 bg-[#F5F6F7]/45 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center rounded-lg bg-[#003A70] px-2.5 py-1 text-[11px] font-bold text-white tabular-nums">
                      Pregunta {qIndex + 1}
                    </span>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={question.isEliminatory}
                      onClick={() =>
                        onUpdateQuestion(question._uid, { isEliminatory: !question.isEliminatory })
                      }
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#A7A9AC]/45 bg-white px-2.5 py-1 text-xs font-semibold text-black transition hover:border-[#008F4C]"
                    >
                      <span
                        className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                          question.isEliminatory ? 'bg-[#008F4C]' : 'bg-[#A7A9AC]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                            question.isEliminatory ? 'translate-x-3.5' : 'translate-x-0.5'
                          }`}
                        />
                      </span>
                      <span>
                        {question.isEliminatory ? 'Pregunta Eliminatoria' : 'Solo Informativa'}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={qIndex === 0}
                      onClick={() => onMoveQuestion(qIndex, qIndex - 1)}
                      aria-label={`Subir pregunta ${qIndex + 1}`}
                      title="Subir"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#A7A9AC]/50 bg-white text-[#636466] transition hover:border-[#008F4C] hover:text-black disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={qIndex === questions.length - 1}
                      onClick={() => onMoveQuestion(qIndex, qIndex + 1)}
                      aria-label={`Bajar pregunta ${qIndex + 1}`}
                      title="Bajar"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#A7A9AC]/50 bg-white text-[#636466] transition hover:border-[#008F4C] hover:text-black disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveQuestion(question._uid)}
                      aria-label={`Eliminar pregunta ${qIndex + 1}`}
                      title="Eliminar pregunta"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#DB6B30]/40 bg-white text-[#DB6B30] transition hover:bg-[#DB6B30]/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3">
                  <label
                    htmlFor={`q-label-${question._uid}`}
                    className="block text-xs font-semibold text-black"
                  >
                    Texto de la pregunta
                  </label>
                  <input
                    id={`q-label-${question._uid}`}
                    type="text"
                    value={question.label}
                    onChange={(event) =>
                      onUpdateQuestion(question._uid, { label: event.target.value })
                    }
                    placeholder="Ej. ¿Cuentas con Licencia Federal tipo E vigente?"
                    className="mt-1 block min-h-[40px] w-full rounded-xl border border-[#A7A9AC]/70 bg-white px-3 text-sm text-black placeholder:text-[#A7A9AC] transition focus:border-[#008F4C] focus:outline-none focus:ring-2 focus:ring-[#008F4C]/20"
                  />
                </div>

                {hasEliminatoryInfo && (
                  <p className="mt-2 rounded-lg bg-[#FFDD09]/25 px-2.5 py-1.5 text-[11px] font-medium text-black">
                    En preguntas eliminatorias, las opciones marcadas como Solo informativo se
                    envían automáticamente a Revisar.
                  </p>
                )}

                <div className="mt-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold tracking-wide text-[#636466] uppercase">
                      Opciones de respuesta ({question.options.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddOption(question._uid)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#008F4C] transition hover:bg-[#D9EA9A]/40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Agregar opción</span>
                    </button>
                  </div>

                  {question.options.map((option, oIndex) => (
                    <div
                      key={option._uid}
                      className={`grid grid-cols-1 gap-2 rounded-xl border border-[#A7A9AC]/40 border-l-4 p-2.5 sm:grid-cols-12 sm:items-start ${getOutcomeAccentClass(option.outcome)}`}
                    >
                      <div className="sm:col-span-4">
                        <label
                          htmlFor={`opt-label-${option._uid}`}
                          className="mb-1 block text-[10px] font-semibold text-[#636466] uppercase"
                        >
                          Opción visible
                        </label>
                        <input
                          id={`opt-label-${option._uid}`}
                          type="text"
                          value={option.label}
                          onChange={(event) =>
                            onUpdateOption(question._uid, option._uid, {
                              label: event.target.value,
                            })
                          }
                          placeholder={`Opción ${oIndex + 1}`}
                          className="block min-h-[36px] w-full rounded-lg border border-[#A7A9AC]/70 bg-white px-2.5 text-xs text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label
                          htmlFor={`opt-outcome-${option._uid}`}
                          className="mb-1 block text-[10px] font-semibold text-[#636466] uppercase"
                        >
                          Regla
                        </label>
                        <select
                          id={`opt-outcome-${option._uid}`}
                          value={option.outcome}
                          onChange={(event) =>
                            onUpdateOption(question._uid, option._uid, {
                              outcome: event.target.value,
                            })
                          }
                          className="block min-h-[36px] w-full rounded-lg border border-[#A7A9AC]/70 bg-white px-2 text-xs font-semibold text-black focus:border-[#008F4C] focus:outline-none"
                        >
                          {OUTCOME_OPTIONS.map((item) => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-4">
                        <label
                          htmlFor={`opt-reason-${option._uid}`}
                          className="mb-1 block text-[10px] font-semibold text-[#636466] uppercase"
                        >
                          Motivo para reporte interno
                        </label>
                        <input
                          id={`opt-reason-${option._uid}`}
                          type="text"
                          value={option.reason}
                          onChange={(event) =>
                            onUpdateOption(question._uid, option._uid, {
                              reason: event.target.value,
                            })
                          }
                          placeholder="Ej. Cumple licencia vigente"
                          className="block min-h-[36px] w-full rounded-lg border border-[#A7A9AC]/70 bg-white px-2.5 text-xs text-black placeholder:text-[#A7A9AC] focus:border-[#008F4C] focus:outline-none"
                        />
                      </div>

                      <div className="flex justify-end sm:col-span-1 sm:pt-5">
                        <button
                          type="button"
                          onClick={() => onRemoveOption(question._uid, option._uid)}
                          disabled={question.options.length <= 1}
                          aria-label={`Eliminar opción ${oIndex + 1}`}
                          title="Eliminar opción"
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#DB6B30]/35 bg-white text-[#DB6B30] transition hover:bg-[#DB6B30]/10 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

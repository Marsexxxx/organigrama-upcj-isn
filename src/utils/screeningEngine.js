export function evaluateCandidate(vacancy, answers = {}) {
  const questions = Array.isArray(vacancy?.questions) ? vacancy.questions : []
  const safeAnswers = answers && typeof answers === 'object' ? answers : {}

  const detailedAnswers = []
  const failReasons = []
  const reviewReasons = []
  const passReasons = []
  const infoReasons = []

  let hasEliminatoryFail = false
  let hasEliminatoryReview = false

  for (const question of questions) {
    const isEliminatory = Boolean(question.isEliminatory)
    const rawValue = safeAnswers[question.id]
    const hasValue = rawValue !== undefined && rawValue !== null && rawValue !== ''
    const options = Array.isArray(question.options) ? question.options : []
    const selectedOption = hasValue
      ? options.find((option) => option.value === rawValue) || null
      : null

    if (!selectedOption) {
      const missingOutcome = isEliminatory ? 'fail' : 'info'
      detailedAnswers.push({
        questionId: question.id,
        questionLabel: question.label,
        selectedValue: '',
        selectedLabel: 'Sin respuesta',
        outcome: missingOutcome,
        isEliminatory,
      })

      const missingReason = `Sin respuesta: ${question.label}`
      if (isEliminatory) {
        hasEliminatoryFail = true
        failReasons.push(missingReason)
      } else {
        infoReasons.push(missingReason)
      }
      continue
    }

    const outcome = selectedOption.outcome || 'info'
    detailedAnswers.push({
      questionId: question.id,
      questionLabel: question.label,
      selectedValue: selectedOption.value,
      selectedLabel: selectedOption.label,
      outcome,
      isEliminatory,
    })

    const reasonText = typeof selectedOption.reason === 'string' ? selectedOption.reason.trim() : ''
    if (reasonText) {
      if (outcome === 'fail') {
        failReasons.push(reasonText)
      } else if (outcome === 'review') {
        reviewReasons.push(reasonText)
      } else if (outcome === 'pass') {
        passReasons.push(reasonText)
      } else {
        infoReasons.push(reasonText)
      }
    }

    if (isEliminatory) {
      if (outcome === 'fail') {
        hasEliminatoryFail = true
      } else if (outcome === 'review' || outcome !== 'pass') {
        hasEliminatoryReview = true
      }
    }
  }

  let resultado = 'APTO'
  if (hasEliminatoryFail) {
    resultado = 'NO APTO'
  } else if (hasEliminatoryReview) {
    resultado = 'REVISAR'
  }

  const motivosFiltro = [...failReasons, ...reviewReasons, ...passReasons, ...infoReasons]

  return {
    resultado,
    motivosFiltro,
    detailedAnswers,
  }
}

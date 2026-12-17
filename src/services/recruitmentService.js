import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import seedVacancies from '../data/seedVacancies.json'
import {
  APPLICATION_STAGES,
  DEFAULT_EXTRA_PHONES,
  DEFAULT_WHATSAPP_NUMBER,
  getTimestampMs,
  normalizeKeySegment,
  normalizeWhatsAppNumber,
  slugify,
} from '../utils/formHelpers'

const VACANCIES_COLLECTION = 'vacantes'
const APPLICATIONS_COLLECTION = 'postulaciones'
const CONFIG_COLLECTION = 'configuracion'
const INTEGRATIONS_DOC_ID = 'integraciones'
const DB_NOT_CONFIGURED_ERROR = 'La conexión con la base de datos no está configurada.'
const VALID_OUTCOMES = new Set(['pass', 'review', 'fail', 'info'])

let inFlightSeedPromise = null

function assertDbConfigured() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(DB_NOT_CONFIGURED_ERROR)
  }
}

function sortVacancies(items) {
  return [...items].sort((a, b) => {
    const priorityA = Number.isFinite(Number(a?.priority))
      ? Number(a.priority)
      : Number.MAX_SAFE_INTEGER
    const priorityB = Number.isFinite(Number(b?.priority))
      ? Number(b.priority)
      : Number.MAX_SAFE_INTEGER

    if (priorityA !== priorityB) {
      return priorityA - priorityB
    }

    const timeA = getTimestampMs(a?.createdAt)
    const timeB = getTimestampMs(b?.createdAt)
    if (timeA !== timeB) {
      return timeB - timeA
    }

    return String(a?.title ?? '').localeCompare(String(b?.title ?? ''), 'es')
  })
}

function makeUniqueKey(base, usedSet) {
  let candidate = base
  let suffix = 2
  while (usedSet.has(candidate)) {
    candidate = `${base}_${suffix}`
    suffix += 1
  }
  usedSet.add(candidate)
  return candidate
}

function sanitizeQuestions(rawQuestions) {
  if (!Array.isArray(rawQuestions)) return []
  const usedQuestionIds = new Set()

  return rawQuestions
    .map((question, qIndex) => {
      const label = String(question?.label ?? '').trim()
      if (!label) return null

      const baseQuestionId = normalizeKeySegment(question?.id || label, `pregunta_${qIndex + 1}`)
      const id = makeUniqueKey(baseQuestionId, usedQuestionIds)
      const isEliminatory = Boolean(question?.isEliminatory)

      const usedOptionValues = new Set()
      const options = (Array.isArray(question?.options) ? question.options : [])
        .map((option, oIndex) => {
          const optionLabel = String(option?.label ?? '').trim()
          if (!optionLabel) return null

          const baseValue = normalizeKeySegment(option?.value || optionLabel, `opcion_${oIndex + 1}`)
          const value = makeUniqueKey(baseValue, usedOptionValues)
          const rawOutcome = String(option?.outcome ?? 'info').trim()
          const outcome = VALID_OUTCOMES.has(rawOutcome) ? rawOutcome : 'info'
          const reason = String(option?.reason ?? '').trim()

          return {
            value,
            label: optionLabel,
            outcome,
            reason,
          }
        })
        .filter(Boolean)

      return {
        id,
        label,
        isEliminatory,
        options,
      }
    })
    .filter(Boolean)
}

export async function ensureSeedVacancies() {
  if (!isFirebaseConfigured || !db) {
    return false
  }

  if (inFlightSeedPromise) {
    return inFlightSeedPromise
  }

  inFlightSeedPromise = (async () => {
    const vacanciesRef = collection(db, VACANCIES_COLLECTION)
    const checkSnapshot = await getDocs(query(vacanciesRef, limit(1)))

    if (!checkSnapshot.empty) {
      return false
    }

    await Promise.all(
      seedVacancies.map((vacancy) =>
        setDoc(doc(db, VACANCIES_COLLECTION, vacancy.id), {
          ...vacancy,
          company: 'UPCJ',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      )
    )

    return true
  })()

  try {
    return await inFlightSeedPromise
  } finally {
    inFlightSeedPromise = null
  }
}

export async function getAllVacancies() {
  if (!isFirebaseConfigured || !db) {
    return sortVacancies(seedVacancies)
  }

  const snapshot = await getDocs(collection(db, VACANCIES_COLLECTION))
  const vacancies = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }))

  return sortVacancies(vacancies)
}

export async function getActiveVacancies() {
  if (!isFirebaseConfigured || !db) {
    return sortVacancies(seedVacancies.filter((vacancy) => vacancy.active))
  }

  const vacanciesRef = collection(db, VACANCIES_COLLECTION)
  const activeQuery = query(vacanciesRef, where('active', '==', true))
  const snapshot = await getDocs(activeQuery)

  const vacancies = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }))

  return sortVacancies(vacancies)
}

export async function getVacancyBySlug(slug) {
  const cleanSlug = String(slug ?? '').trim()
  if (!cleanSlug) {
    return null
  }

  if (!isFirebaseConfigured || !db) {
    return seedVacancies.find((vacancy) => vacancy.slug === cleanSlug) || null
  }

  const vacanciesRef = collection(db, VACANCIES_COLLECTION)
  const slugQuery = query(vacanciesRef, where('slug', '==', cleanSlug), limit(1))
  let snapshot = await getDocs(slugQuery)

  if (snapshot.empty) {
    const wasSeeded = await ensureSeedVacancies()
    if (wasSeeded) {
      snapshot = await getDocs(slugQuery)
    }
  }

  if (snapshot.empty) {
    return null
  }

  const match = snapshot.docs[0]
  return {
    id: match.id,
    ...match.data(),
  }
}

export async function saveVacancy(vacancyData) {
  assertDbConfigured()

  const title = String(vacancyData?.title ?? '').trim()
  if (!title) {
    throw new Error('El título de la vacante es obligatorio.')
  }

  const cleanSlug = slugify(vacancyData?.slug || title)
  if (!cleanSlug) {
    throw new Error('El slug de la vacante no es válido.')
  }

  const rawExistingId = String(vacancyData?.id ?? '').trim()
  const docId = rawExistingId || cleanSlug
  const docRef = doc(db, VACANCIES_COLLECTION, docId)
  const existingSnap = await getDoc(docRef)

  const contactType = vacancyData?.contactType === 'email' ? 'email' : 'whatsapp'
  const contactValue =
    contactType === 'email'
      ? String(vacancyData?.contactValue ?? '').trim()
      : normalizeWhatsAppNumber(vacancyData?.contactValue, DEFAULT_WHATSAPP_NUMBER)

  const extraPhones = Array.isArray(vacancyData?.extraPhones)
    ? vacancyData.extraPhones.map((item) => String(item ?? '').trim()).filter(Boolean)
    : contactType === 'whatsapp'
      ? [...DEFAULT_EXTRA_PHONES]
      : []

  const requiredDocs = Array.isArray(vacancyData?.requiredDocs)
    ? vacancyData.requiredDocs.map((item) => String(item ?? '').trim()).filter(Boolean)
    : []

  const priorityValue = Number(vacancyData?.priority)
  const priority = Number.isFinite(priorityValue) && priorityValue > 0 ? priorityValue : 100

  const basePayload = {
    id: docId,
    slug: cleanSlug,
    title,
    company: 'UPCJ',
    category: String(vacancyData?.category ?? '').trim() || 'Operativa',
    active: vacancyData?.active !== false,
    priority,
    location: String(vacancyData?.location ?? '').trim(),
    zones: String(vacancyData?.zones ?? '').trim(),
    salarySummary: String(vacancyData?.salarySummary ?? '').trim(),
    showSalary: Boolean(vacancyData?.showSalary),
    benefitsSummary: String(vacancyData?.benefitsSummary ?? '').trim(),
    contactType,
    contactValue,
    extraPhones,
    requiredDocs,
    questions: sanitizeQuestions(vacancyData?.questions),
  }

  const firestorePayload = {
    ...basePayload,
    updatedAt: serverTimestamp(),
  }

  if (!existingSnap.exists()) {
    firestorePayload.createdAt = serverTimestamp()
  }

  await setDoc(docRef, firestorePayload, { merge: true })

  return {
    ...basePayload,
    createdAt: existingSnap.exists() ? existingSnap.data()?.createdAt || null : new Date(),
  }
}

export async function deleteVacancy(id) {
  assertDbConfigured()
  const cleanId = String(id ?? '').trim()
  if (!cleanId) {
    throw new Error('Identificador de vacante no válido.')
  }
  await deleteDoc(doc(db, VACANCIES_COLLECTION, cleanId))
}

export async function toggleVacancyActive(id, active) {
  assertDbConfigured()
  const cleanId = String(id ?? '').trim()
  if (!cleanId) {
    throw new Error('Identificador de vacante no válido.')
  }
  await updateDoc(doc(db, VACANCIES_COLLECTION, cleanId), {
    active: Boolean(active),
    updatedAt: serverTimestamp(),
  })
}

export function subscribeToApplications(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData?.([])
    onError?.(new Error(DB_NOT_CONFIGURED_ERROR))
    return () => {}
  }

  const applicationsQuery = query(
    collection(db, APPLICATIONS_COLLECTION),
    orderBy('createdAt', 'desc')
  )

  return onSnapshot(
    applicationsQuery,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }))
      onData?.(items)
    },
    (error) => {
      onError?.(error)
    }
  )
}

export async function updateApplication(id, updates) {
  assertDbConfigured()
  const cleanId = String(id ?? '').trim()
  if (!cleanId) {
    throw new Error('Identificador de postulación no válido.')
  }

  const patch = {
    updatedAt: serverTimestamp(),
  }

  if (Object.prototype.hasOwnProperty.call(updates || {}, 'etapa')) {
    const nextStage = String(updates.etapa ?? '').trim()
    if (!APPLICATION_STAGES.includes(nextStage)) {
      throw new Error('La etapa de seguimiento seleccionada no es válida.')
    }
    patch.etapa = nextStage
  }

  if (Object.prototype.hasOwnProperty.call(updates || {}, 'notas')) {
    patch.notas = String(updates.notas ?? '')
  }

  await updateDoc(doc(db, APPLICATIONS_COLLECTION, cleanId), patch)
}

export async function deleteApplication(id) {
  assertDbConfigured()
  const cleanId = String(id ?? '').trim()
  if (!cleanId) {
    throw new Error('Identificador de postulación no válido.')
  }
  await deleteDoc(doc(db, APPLICATIONS_COLLECTION, cleanId))
}

export async function getIntegrationsConfig() {
  if (!isFirebaseConfigured || !db) {
    return {
      sheetsWebhookUrl: '',
      webhookEnabled: false,
    }
  }

  const configSnap = await getDoc(doc(db, CONFIG_COLLECTION, INTEGRATIONS_DOC_ID))
  if (!configSnap.exists()) {
    return {
      sheetsWebhookUrl: '',
      webhookEnabled: false,
    }
  }

  const data = configSnap.data()
  return {
    sheetsWebhookUrl: typeof data?.sheetsWebhookUrl === 'string' ? data.sheetsWebhookUrl.trim() : '',
    webhookEnabled: Boolean(data?.webhookEnabled),
  }
}

export async function saveIntegrationsConfig({ sheetsWebhookUrl, webhookEnabled }) {
  assertDbConfigured()

  const payload = {
    sheetsWebhookUrl: String(sheetsWebhookUrl ?? '').trim(),
    webhookEnabled: Boolean(webhookEnabled),
    updatedAt: serverTimestamp(),
  }

  await setDoc(doc(db, CONFIG_COLLECTION, INTEGRATIONS_DOC_ID), payload, { merge: true })

  return {
    sheetsWebhookUrl: payload.sheetsWebhookUrl,
    webhookEnabled: payload.webhookEnabled,
  }
}

async function triggerSheetsWebhook(payload) {
  try {
    if (!isFirebaseConfigured || !db) return

    const configSnap = await getDoc(doc(db, CONFIG_COLLECTION, INTEGRATIONS_DOC_ID))
    if (!configSnap.exists()) return

    const config = configSnap.data()
    const webhookUrl =
      typeof config?.sheetsWebhookUrl === 'string' ? config.sheetsWebhookUrl.trim() : ''

    if (config?.webhookEnabled !== true || !webhookUrl) {
      return
    }

    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    })
  } catch {
    return
  }
}

export async function submitApplication(applicationData) {
  assertDbConfigured()

  const baseRecord = {
    ...applicationData,
    company: 'UPCJ',
    etapa: 'Nuevo',
    notas: '',
  }

  const docRef = await addDoc(collection(db, APPLICATIONS_COLLECTION), {
    ...baseRecord,
    createdAt: serverTimestamp(),
  })

  void triggerSheetsWebhook({
    id: docRef.id,
    ...baseRecord,
    createdAt: new Date().toISOString(),
  })

  return {
    id: docRef.id,
    ...baseRecord,
  }
}

import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import initialOrgData from '../data/orgData.json'
import { validateImportedData } from '../utils/orgMetrics'

const ORG_COLLECTION = 'orgcharts'
const ORG_DOC_ID = 'main'
const STORAGE_KEY = 'organigrama_upcj_isn_data_v2'

export function sanitizeNodesForStorage(nodes) {
  return nodes.map((node) => ({
    id: String(node.id ?? ''),
    parentId: String(node.parentId ?? ''),
    role: String(node.role ?? ''),
    area: String(node.area ?? ''),
    company: String(node.company ?? 'ISN'),
    view: String(node.view ?? 'BOTH'),
    isUpcjPosition: Boolean(node.isUpcjPosition),
    people: Array.isArray(node.people)
      ? node.people.map((person) => ({
          name: String(person?.name ?? ''),
          status: String(person?.status ?? 'activo'),
          highlighted: Boolean(person?.highlighted),
        }))
      : [],
    groups: Array.isArray(node.groups)
      ? node.groups.map((group) => ({
          label: String(group?.label ?? ''),
          count: Math.max(0, Number(group?.count) || 0),
          type: String(group?.type ?? 'fijo'),
        }))
      : [],
  }))
}

function hasValidNodeShape(rawNodes) {
  return (
    Array.isArray(rawNodes) &&
    rawNodes.length > 0 &&
    rawNodes.every(
      (item) => item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim().length > 0
    )
  )
}

export function loadLocalOrgChart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialOrgData
    const parsed = JSON.parse(raw)
    const validated = validateImportedData(parsed)
    return validated.ok ? validated.data : initialOrgData
  } catch {
    return initialOrgData
  }
}

export function saveLocalOrgChart(nodes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nodes))
    return true
  } catch {
    return false
  }
}

export async function saveOrgChart(nodes) {
  const cleanNodes = sanitizeNodesForStorage(nodes)
  saveLocalOrgChart(cleanNodes)

  if (!isFirebaseConfigured || !db) {
    return { savedToCloud: false, nodes: cleanNodes }
  }

  const docRef = doc(db, ORG_COLLECTION, ORG_DOC_ID)
  await setDoc(docRef, {
    nodes: cleanNodes,
    updatedAt: serverTimestamp(),
  })

  return { savedToCloud: true, nodes: cleanNodes }
}

export function subscribeToOrgChart(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onData?.(loadLocalOrgChart(), {
      source: 'local',
      fromCache: false,
      hasPendingWrites: false,
    })
    return () => {}
  }

  let isActive = true
  let isInitializing = false
  const docRef = doc(db, ORG_COLLECTION, ORG_DOC_ID)

  const unsubscribe = onSnapshot(
    docRef,
    { includeMetadataChanges: true },
    async (snapshot) => {
      if (!isActive) return

      if (!snapshot.exists()) {
        if (snapshot.metadata.fromCache) {
          onData?.(loadLocalOrgChart(), {
            source: 'local',
            fromCache: true,
            hasPendingWrites: false,
          })
          return
        }

        if (isInitializing) return
        isInitializing = true
        try {
          const cleanInitial = sanitizeNodesForStorage(initialOrgData)
          saveLocalOrgChart(cleanInitial)
          await setDoc(docRef, {
            nodes: cleanInitial,
            updatedAt: serverTimestamp(),
          })
        } catch (error) {
          if (!isActive) return
          onData?.(loadLocalOrgChart(), {
            source: 'local',
            fromCache: false,
            hasPendingWrites: false,
          })
          onError?.(error)
        } finally {
          isInitializing = false
        }
        return
      }

      const payload = snapshot.data()
      const cleanNodes = hasValidNodeShape(payload?.nodes)
        ? sanitizeNodesForStorage(payload.nodes)
        : loadLocalOrgChart()
      saveLocalOrgChart(cleanNodes)

      onData?.(cleanNodes, {
        source: snapshot.metadata.fromCache ? 'local' : 'cloud',
        fromCache: snapshot.metadata.fromCache,
        hasPendingWrites: snapshot.metadata.hasPendingWrites,
      })
    },
    (error) => {
      if (!isActive) return
      onData?.(loadLocalOrgChart(), {
        source: 'local',
        fromCache: false,
        hasPendingWrites: false,
      })
      onError?.(error)
    }
  )

  return () => {
    isActive = false
    unsubscribe()
  }
}

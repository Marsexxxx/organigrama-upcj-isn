import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react'
import initialOrgData from './data/orgData.json'
import TopBar from './components/TopBar'
import OrgChartCanvas from './components/OrgChartCanvas'
import NodeDrawer from './components/NodeDrawer'
import { isFirebaseConfigured } from './lib/firebase'
import {
  loadLocalOrgChart,
  saveLocalOrgChart,
  saveOrgChart,
  subscribeToOrgChart,
} from './services/orgService'
import {
  computeOrgMetrics,
  filterNodesByView,
  getFilterMatchIds,
  validateImportedData,
} from './utils/orgMetrics'

function getInitialSyncStatus() {
  if (!isFirebaseConfigured) return 'local'
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'local'
  return 'connecting'
}

export default function App() {
  const [nodes, setNodes] = useState(loadLocalOrgChart)
  const [activeView, setActiveView] = useState('UPCJ')
  const [quickFilter, setQuickFilter] = useState('ALL')
  const [selectedNodeId, setSelectedNodeId] = useState(null)
  const [focusedNodeId, setFocusedNodeId] = useState(null)
  const [isExportingPdf, setIsExportingPdf] = useState(false)
  const [isResetModalOpen, setIsResetModalOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [justSaved, setJustSaved] = useState(false)
  const [syncStatus, setSyncStatus] = useState(getInitialSyncStatus)

  const canvasRef = useRef(null)
  const latestNodesRef = useRef(nodes)
  const toastTimerRef = useRef(null)
  const savedIndicatorTimerRef = useRef(null)
  const saveDebounceRef = useRef(null)
  const saveTimeoutRef = useRef(null)
  const saveSequenceRef = useRef(0)
  const inFlightSavesRef = useRef(0)
  const pendingCloudRetryRef = useRef(false)
  const hasShownCloudErrorRef = useRef(false)
  const commitAndPersistRef = useRef(null)
  const showToastRef = useRef(null)

  useEffect(() => {
    latestNodesRef.current = nodes
  }, [nodes])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
      if (savedIndicatorTimerRef.current) clearTimeout(savedIndicatorTimerRef.current)
      if (saveDebounceRef.current) clearTimeout(saveDebounceRef.current)
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
    }
  }, [])

  function showToast(type, message) {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ type, message })
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
    }, 3000)

    if (type === 'success') {
      if (savedIndicatorTimerRef.current) clearTimeout(savedIndicatorTimerRef.current)
      setJustSaved(true)
      savedIndicatorTimerRef.current = setTimeout(() => {
        setJustSaved(false)
      }, 3000)
    }
  }

  function clearPendingSaveTimers() {
    if (saveDebounceRef.current) {
      clearTimeout(saveDebounceRef.current)
      saveDebounceRef.current = null
    }
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
      saveTimeoutRef.current = null
    }
  }

  function commitAndPersist(
    nextNodes,
    { immediate = true, showCloudToast = true, skipStateUpdate = false } = {}
  ) {
    latestNodesRef.current = nextNodes
    if (!skipStateUpdate) {
      setNodes(nextNodes)
    }
    const localSaved = saveLocalOrgChart(nextNodes)

    clearPendingSaveTimers()

    if (!isFirebaseConfigured) {
      setSyncStatus('local')
      if (!localSaved) {
        showToast('error', 'No se pudo escribir en el almacenamiento local.')
        return
      }
      if (immediate) {
        if (showCloudToast) showToast('success', 'Guardado en modo local')
        return
      }
      saveDebounceRef.current = setTimeout(() => {
        saveDebounceRef.current = null
        if (showCloudToast) showToast('success', 'Guardado en modo local')
      }, 450)
      return
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      pendingCloudRetryRef.current = true
      setSyncStatus('local')
      if (immediate) {
        showToast('error', 'Sin conexión. Respaldo guardado en modo local.')
      }
      return
    }

    setSyncStatus('saving')

    const executeCloudSave = async () => {
      saveDebounceRef.current = null
      const sequenceId = ++saveSequenceRef.current
      inFlightSavesRef.current += 1

      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
      saveTimeoutRef.current = setTimeout(() => {
        if (sequenceId === saveSequenceRef.current && inFlightSavesRef.current > 0) {
          pendingCloudRetryRef.current = true
          setSyncStatus('local')
        }
      }, 8000)

      try {
        const result = await saveOrgChart(latestNodesRef.current)
        if (sequenceId !== saveSequenceRef.current || saveDebounceRef.current !== null) {
          return
        }

        if (result.savedToCloud) {
          pendingCloudRetryRef.current = false
          hasShownCloudErrorRef.current = false
          setSyncStatus('synced')
          if (showCloudToast) {
            showToast('success', 'Guardado en la nube')
          }
        } else {
          setSyncStatus('local')
          if (showCloudToast) {
            showToast('success', 'Guardado en modo local')
          }
        }
      } catch {
        pendingCloudRetryRef.current = true
        if (sequenceId === saveSequenceRef.current && saveDebounceRef.current === null) {
          setSyncStatus('local')
          showToast('error', 'Error al guardar en Firestore. Respaldo guardado localmente.')
        }
      } finally {
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current)
          saveTimeoutRef.current = null
        }
        inFlightSavesRef.current = Math.max(0, inFlightSavesRef.current - 1)
      }
    }

    if (immediate) {
      void executeCloudSave()
      return
    }

    saveDebounceRef.current = setTimeout(() => {
      void executeCloudSave()
    }, 450)
  }

  useEffect(() => {
    commitAndPersistRef.current = commitAndPersist
    showToastRef.current = showToast
  })

  useEffect(() => {
    function flushPendingCloudRetry() {
      if (
        pendingCloudRetryRef.current &&
        saveDebounceRef.current === null &&
        inFlightSavesRef.current === 0
      ) {
        commitAndPersistRef.current?.(latestNodesRef.current, {
          immediate: true,
          showCloudToast: true,
          skipStateUpdate: true,
        })
      }
    }

    const unsubscribe = subscribeToOrgChart(
      (incomingNodes, meta) => {
        if (meta?.source === 'local') {
          if (inFlightSavesRef.current === 0 && saveDebounceRef.current === null) {
            setSyncStatus('local')
            if (
              !pendingCloudRetryRef.current &&
              JSON.stringify(incomingNodes) !== JSON.stringify(latestNodesRef.current)
            ) {
              latestNodesRef.current = incomingNodes
              setNodes(incomingNodes)
            }
          }
          return
        }

        if (pendingCloudRetryRef.current) {
          flushPendingCloudRetry()
          return
        }

        if (saveDebounceRef.current !== null || inFlightSavesRef.current > 0) {
          return
        }

        hasShownCloudErrorRef.current = false
        setSyncStatus(meta?.hasPendingWrites ? 'saving' : 'synced')

        if (JSON.stringify(incomingNodes) !== JSON.stringify(latestNodesRef.current)) {
          latestNodesRef.current = incomingNodes
          setNodes(incomingNodes)
        }
      },
      () => {
        setSyncStatus('local')
        if (!hasShownCloudErrorRef.current) {
          hasShownCloudErrorRef.current = true
          showToastRef.current?.('error', 'Sin conexión a Firestore. Usando respaldo local.')
        }
      }
    )

    function handleOffline() {
      setSyncStatus('local')
    }

    function handleOnline() {
      if (!isFirebaseConfigured) return
      flushPendingCloudRetry()
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    return () => {
      unsubscribe()
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  const visibleNodes = useMemo(
    () => filterNodesByView(nodes, activeView),
    [nodes, activeView]
  )

  const metrics = useMemo(() => computeOrgMetrics(visibleNodes), [visibleNodes])

  const matchedIds = useMemo(
    () => getFilterMatchIds(visibleNodes, quickFilter),
    [visibleNodes, quickFilter]
  )

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  )

  function handleViewChange(nextView) {
    const safeView = nextView === 'ISN' ? 'ISN' : 'UPCJ'
    setActiveView(safeView)
    setFocusedNodeId(null)
    if (selectedNodeId) {
      const target = nodes.find((n) => n.id === selectedNodeId)
      if (target && target.view !== 'BOTH' && target.view !== safeView) {
        setSelectedNodeId(null)
      }
    }
  }

  function handleSelectCanvasNode(nodeId) {
    setFocusedNodeId(null)
    setSelectedNodeId(nodeId)
  }

  function handleSelectSearchNode(nodeId) {
    setFocusedNodeId(nodeId)
    canvasRef.current?.focusNode(nodeId)
  }

  function applyNodeUpdate(targetNode, options) {
    const currentNodes = latestNodesRef.current
    const previous = currentNodes.find((n) => n.id === targetNode.id)
    if (previous && previous.parentId !== targetNode.parentId) {
      canvasRef.current?.ensureNodeVisible(targetNode.id, targetNode.parentId)
    }
    const nextNodes = currentNodes.map((n) => (n.id === targetNode.id ? targetNode : n))
    commitAndPersist(nextNodes, options)
  }

  function handleUpdateNode(updatedNode, { immediateToast = false } = {}) {
    applyNodeUpdate(updatedNode, { immediate: immediateToast, showCloudToast: true })
  }

  function handleSaveNode(normalizedNode) {
    applyNodeUpdate(normalizedNode, { immediate: true, showCloudToast: true })
  }

  function handleAddSubordinate(parentNode) {
    const newId = `puesto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    const targetView = parentNode.view === 'BOTH' ? activeView : parentNode.view || activeView
    const targetCompany =
      targetView === 'UPCJ'
        ? 'UPCJ'
        : parentNode.company === 'ISN-UPCJ'
          ? 'ISN'
          : parentNode.company || 'ISN'

    const newNode = {
      id: newId,
      parentId: parentNode.id,
      role: 'Nuevo Puesto',
      area: parentNode.area || 'General',
      company: targetCompany,
      view: targetView,
      isUpcjPosition: targetView === 'UPCJ' ? true : Boolean(parentNode.isUpcjPosition),
      people: [{ name: 'Vacante', status: 'vacante', highlighted: false }],
      groups: [],
    }

    canvasRef.current?.ensureNodeVisible(newId, parentNode.id)
    const nextNodes = [...latestNodesRef.current, newNode]
    setSelectedNodeId(newId)
    setFocusedNodeId(newId)
    commitAndPersist(nextNodes, { immediate: true, showCloudToast: true })
  }

  function handleDeleteNode(nodeId) {
    const currentNodes = latestNodesRef.current
    const target = currentNodes.find((n) => n.id === nodeId)
    if (!target || !target.parentId) return

    const nextNodes = currentNodes
      .filter((n) => n.id !== nodeId)
      .map((n) => (n.parentId === nodeId ? { ...n, parentId: target.parentId } : n))

    setSelectedNodeId(null)
    setFocusedNodeId(null)
    commitAndPersist(nextNodes, { immediate: true, showCloudToast: true })
  }

  async function handleExportPdf(mode) {
    const chart = canvasRef.current?.getChart()
    if (!chart) return
    setIsExportingPdf(true)
    try {
      const { exportOrgChartToPdf } = await import('./utils/exportPdf')
      await exportOrgChartToPdf({
        chart,
        mode,
        activeView,
        quickFilter,
        metrics,
      })
      showToast('success', `PDF de vista ${activeView} generado correctamente.`)
    } catch (error) {
      showToast('error', error?.message || 'Ocurrió un error al exportar a PDF.')
    } finally {
      setIsExportingPdf(false)
    }
  }

  function handleExportJson() {
    const payload = JSON.stringify(nodes, null, 2)
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `organigrama-upcj-isn-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    showToast('success', 'Respaldo JSON descargado.')
  }

  function handleImportJson(file) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''))
        const result = validateImportedData(parsed)
        if (!result.ok) {
          showToast('error', result.error)
          return
        }
        setSelectedNodeId(null)
        setFocusedNodeId(null)
        setQuickFilter('ALL')
        commitAndPersist(result.data, { immediate: true, showCloudToast: true })
      } catch {
        showToast('error', 'El archivo no tiene un formato JSON válido.')
      }
    }
    reader.readAsText(file)
  }

  function handleConfirmReset() {
    setSelectedNodeId(null)
    setFocusedNodeId(null)
    setQuickFilter('ALL')
    setIsResetModalOpen(false)
    commitAndPersist(initialOrgData, { immediate: true, showCloudToast: true })
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F5F6F7] text-black">
      <TopBar
        activeView={activeView}
        onViewChange={handleViewChange}
        quickFilter={quickFilter}
        onQuickFilterChange={setQuickFilter}
        metrics={metrics}
        searchableNodes={visibleNodes}
        onSelectSearchNode={handleSelectSearchNode}
        onFit={() => canvasRef.current?.fit()}
        onExpandAll={() => canvasRef.current?.expandAll()}
        onCollapseToManagers={() => canvasRef.current?.collapseToManagers()}
        onExportPdf={handleExportPdf}
        isExportingPdf={isExportingPdf}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onRequestReset={() => setIsResetModalOpen(true)}
        syncStatus={syncStatus}
      />

      <main className="relative flex flex-1 overflow-hidden">
        <OrgChartCanvas
          ref={canvasRef}
          nodes={visibleNodes}
          activeView={activeView}
          quickFilter={quickFilter}
          matchedIds={matchedIds}
          selectedNodeId={selectedNodeId || focusedNodeId}
          onSelectNode={handleSelectCanvasNode}
        />

        <div className="pointer-events-none absolute top-3 right-3 z-10 flex flex-wrap items-center justify-end gap-1">
          <div className="flex items-center gap-1 rounded-full border border-[#A7A9AC]/60 bg-white/95 px-2.5 py-1 shadow-xs backdrop-blur-xs">
            <span className="text-[10px] font-medium text-[#636466]">Total</span>
            <span className="text-[11px] font-bold tabular-nums text-black">
              {metrics.total}
            </span>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-[#008F4C]/35 bg-white/95 px-2.5 py-1 shadow-xs backdrop-blur-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#008F4C]" />
            <span className="text-[10px] font-medium text-[#008F4C]">Fijos</span>
            <span className="text-[11px] font-bold tabular-nums text-[#008F4C]">
              {metrics.fijos}
            </span>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-[#719949]/40 bg-white/95 px-2.5 py-1 shadow-xs backdrop-blur-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#719949]" />
            <span className="text-[10px] font-medium text-[#636466]">Temp.</span>
            <span className="text-[11px] font-bold tabular-nums text-[#719949]">
              {metrics.temporales}
            </span>
          </div>
          <div
            className={`flex items-center gap-1 rounded-full border bg-white/95 px-2.5 py-1 shadow-xs backdrop-blur-xs ${
              metrics.vacantes > 0 ? 'border-[#DB6B30]/55' : 'border-[#A7A9AC]/60'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                metrics.vacantes > 0 ? 'bg-[#DB6B30]' : 'bg-[#A7A9AC]'
              }`}
            />
            <span
              className={`text-[10px] font-medium ${
                metrics.vacantes > 0 ? 'text-[#DB6B30]' : 'text-[#636466]'
              }`}
            >
              Vacantes
            </span>
            <span
              className={`text-[11px] font-bold tabular-nums ${
                metrics.vacantes > 0 ? 'text-[#DB6B30]' : 'text-[#636466]'
              }`}
            >
              {metrics.vacantes}
            </span>
          </div>
        </div>

        <NodeDrawer
          node={selectedNode}
          allNodes={nodes}
          activeView={activeView}
          justSaved={justSaved}
          onClose={() => setSelectedNodeId(null)}
          onUpdateNode={handleUpdateNode}
          onSaveNode={handleSaveNode}
          onAddSubordinate={handleAddSubordinate}
          onDeleteNode={handleDeleteNode}
        />
      </main>

      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm rounded-2xl border border-[#A7A9AC]/60 bg-white p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DB6B30]/15 text-[#DB6B30]">
                <RotateCcw className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-black">Restaurar datos iniciales</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#636466]">
                  Se reemplazarán todos los cambios guardados en la nube y en este navegador por la
                  estructura original de ISN / UPCJ.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="rounded-lg border border-[#A7A9AC] bg-white px-3.5 py-1.5 text-xs font-medium text-[#636466] transition hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-black"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded-lg bg-[#DB6B30] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#DB6B30]/90"
              >
                Restaurar datos
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-lg ${
            toast.type === 'error'
              ? 'border-[#DB6B30]/50 bg-white text-[#DB6B30]'
              : 'border-[#008F4C]/45 bg-white text-[#008F4C]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#DB6B30]" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#008F4C]" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  )
}

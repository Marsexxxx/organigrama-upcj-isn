import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  CloudOff,
  Download,
  FileDown,
  FileJson,
  Loader2,
  Maximize2,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react'
import { searchOrgNodes } from '../utils/orgMetrics'

const VIEW_OPTIONS = [
  { id: 'UPCJ', label: 'UPCJ' },
  { id: 'ISN', label: 'ISN' },
]

const QUICK_FILTERS = [
  {
    id: 'ALL',
    label: 'Todos',
    countKey: null,
    activeClass: 'bg-[#008F4C] text-white hover:bg-[#719949]',
  },
  {
    id: 'VACANCIES',
    label: 'Vacantes',
    countKey: 'vacancyNodes',
    activeClass: 'bg-[#008F4C] text-white hover:bg-[#719949]',
    badgeClass: 'bg-[#DB6B30]/15 text-[#DB6B30]',
  },
  {
    id: 'TEMPORARIES',
    label: 'Temporales',
    countKey: 'tempNodes',
    activeClass: 'bg-[#008F4C] text-white hover:bg-[#719949]',
    badgeClass: 'bg-[#D9EA9A]/70 text-[#719949]',
  },
  {
    id: 'HIGHLIGHTED',
    label: 'Destacados',
    countKey: 'highlightedNodes',
    activeClass: 'bg-[#008F4C] text-white hover:bg-[#719949]',
    badgeClass: 'bg-[#FFDD09]/60 text-black',
  },
]

const SYNC_STATUS_CONFIG = {
  synced: {
    label: 'Sincronizado',
    title: 'Nube activa · Sincronizado en tiempo real con Firestore',
    containerClass: 'border-[#008F4C]/35 bg-[#D9EA9A]/25 text-[#008F4C]',
  },
  saving: {
    label: 'Guardando...',
    title: 'Guardando cambios en Firestore...',
    containerClass: 'border-[#A7A9AC]/60 bg-[#F5F6F7] text-[#636466]',
  },
  connecting: {
    label: 'Conectando...',
    title: 'Conectando con Firestore...',
    containerClass: 'border-[#A7A9AC]/60 bg-[#F5F6F7] text-[#636466]',
  },
  local: {
    label: 'Modo local',
    title: 'Sin conexión a Firestore · Respaldo automático en navegador',
    containerClass: 'border-[#DB6B30]/45 bg-[#DB6B30]/10 text-[#DB6B30]',
  },
}

function SyncStatusBadge({ status }) {
  const config = SYNC_STATUS_CONFIG[status] || SYNC_STATUS_CONFIG.local
  const isAnimated = status === 'saving' || status === 'connecting'

  return (
    <div
      role="status"
      aria-live="polite"
      title={config.title}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition ${config.containerClass}`}
    >
      {status === 'synced' && <span className="h-2 w-2 shrink-0 rounded-full bg-[#008F4C]" />}
      {isAnimated && <Loader2 className="h-3 w-3 shrink-0 animate-spin text-[#636466]" />}
      {status === 'local' && <CloudOff className="h-3 w-3 shrink-0 text-[#DB6B30]" />}
      <span>{config.label}</span>
    </div>
  )
}

export default function TopBar({
  activeView,
  onViewChange,
  quickFilter,
  onQuickFilterChange,
  metrics,
  searchableNodes,
  onSelectSearchNode,
  onFit,
  onExpandAll,
  onCollapseToManagers,
  onExportPdf,
  isExportingPdf,
  onExportJson,
  onImportJson,
  onRequestReset,
  syncStatus = 'local',
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const [isPdfMenuOpen, setIsPdfMenuOpen] = useState(false)
  const [isJsonMenuOpen, setIsJsonMenuOpen] = useState(false)

  const searchWrapperRef = useRef(null)
  const pdfMenuRef = useRef(null)
  const jsonMenuRef = useRef(null)
  const fileInputRef = useRef(null)

  const searchResults = useMemo(
    () => searchOrgNodes(searchableNodes, searchQuery),
    [searchableNodes, searchQuery]
  )

  const activeResultIndex = searchResults.length
    ? Math.min(highlightedIndex, searchResults.length - 1)
    : 0

  useEffect(() => {
    function handleOutsideClick(event) {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(event.target)) {
        setIsSearchOpen(false)
      }
      if (pdfMenuRef.current && !pdfMenuRef.current.contains(event.target)) {
        setIsPdfMenuOpen(false)
      }
      if (jsonMenuRef.current && !jsonMenuRef.current.contains(event.target)) {
        setIsJsonMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  function handleSelectResult(nodeId) {
    setIsSearchOpen(false)
    onSelectSearchNode(nodeId)
  }

  function handleSearchKeyDown(event) {
    if (!isSearchOpen && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      setIsSearchOpen(true)
      return
    }
    if (event.key === 'Escape') {
      setIsSearchOpen(false)
      return
    }
    if (!searchResults.length) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlightedIndex((prev) => (prev + 1) % searchResults.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlightedIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const selected = searchResults[activeResultIndex] || searchResults[0]
      if (selected) handleSelectResult(selected.node.id)
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0]
    if (!file) return
    onImportJson(file)
    event.target.value = ''
  }

  return (
    <header className="relative z-30 flex flex-col border-b border-[#A7A9AC]/50 bg-white shadow-2xs">
      <div
        className="h-[3px] w-full shrink-0"
        style={{ background: 'linear-gradient(90deg, #BCD853 0%, #7EC34A 50%, #008F4C 100%)' }}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <div
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white shadow-2xs"
            style={{ background: 'linear-gradient(135deg, #008F4C 0%, #719949 65%, #7EC34A 100%)' }}
            title="ASR Group · Organigrama Corporativo"
          >
            <Users className="h-4 w-4" />
          </div>

          <div
            className="inline-flex shrink-0 rounded-lg border border-[#A7A9AC]/50 bg-[#F5F6F7] p-0.5"
            role="tablist"
            aria-label="Selector de vista"
          >
            {VIEW_OPTIONS.map((option) => {
              const isActive = activeView === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onViewChange(option.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
                    isActive
                      ? 'bg-[#008F4C] text-white shadow-2xs hover:bg-[#719949]'
                      : 'text-[#636466] hover:bg-[#D9EA9A]/30 hover:text-black'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          <div className="h-4 w-px bg-[#A7A9AC]/45" />

          <select
            aria-label="Filtro rápido"
            value={quickFilter}
            onChange={(event) => onQuickFilterChange(event.target.value)}
            className="rounded-lg border border-[#A7A9AC] bg-[#F5F6F7] px-2 py-1 text-xs font-semibold text-black focus:border-[#008F4C] focus:outline-none md:hidden"
          >
            {QUICK_FILTERS.map((filter) => {
              const count = filter.countKey ? metrics[filter.countKey] : null
              return (
                <option key={filter.id} value={filter.id}>
                  {count !== null ? `${filter.label} (${count})` : filter.label}
                </option>
              )
            })}
          </select>

          <div className="hidden items-center gap-1 rounded-lg border border-[#A7A9AC]/50 bg-[#F5F6F7] p-0.5 md:flex">
            {QUICK_FILTERS.map((filter) => {
              const isActive = quickFilter === filter.id
              const count = filter.countKey ? metrics[filter.countKey] : null
              const inactiveBadgeClass =
                filter.id === 'VACANCIES' && count === 0
                  ? 'bg-[#ECEDEE] text-[#636466]'
                  : filter.badgeClass
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => onQuickFilterChange(filter.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                    isActive
                      ? filter.activeClass
                      : 'text-[#636466] hover:bg-[#D9EA9A]/30 hover:text-black'
                  }`}
                >
                  <span>{filter.label}</span>
                  {count !== null && (
                    <span
                      className={`rounded-full px-1.5 py-0 text-[10px] font-bold tabular-nums ${
                        isActive ? 'bg-white/20 text-white' : inactiveBadgeClass
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <SyncStatusBadge status={syncStatus} />

          <div ref={searchWrapperRef} className="relative w-40 sm:w-48 lg:w-44 xl:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#636466]" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setIsSearchOpen(true)}
              onChange={(event) => {
                setSearchQuery(event.target.value)
                setHighlightedIndex(0)
                setIsSearchOpen(true)
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Buscar puesto o titular..."
              className="w-full rounded-lg border border-[#A7A9AC]/70 bg-[#F5F6F7] py-1 pr-6 pl-8 text-xs text-black placeholder-[#636466]/75 transition focus:border-[#008F4C] focus:bg-white focus:ring-2 focus:ring-[#008F4C]/20 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setIsSearchOpen(false)
                }}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-0.5 text-[#636466] hover:bg-[#D9EA9A]/40 hover:text-black"
              >
                <X className="h-3 w-3" />
              </button>
            )}

            {isSearchOpen && searchQuery.trim() && (
              <div className="absolute top-full right-0 left-0 z-50 mt-1.5 max-h-80 overflow-y-auto rounded-xl border border-[#A7A9AC]/60 bg-white p-1.5 shadow-xl">
                {searchResults.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-[#636466]">
                    Sin coincidencias en la vista {activeView}.
                  </div>
                ) : (
                  searchResults.map((item, idx) => {
                    const { node, matchedPeople, counts } = item
                    const previewNames =
                      matchedPeople.length > 0
                        ? matchedPeople.map((p) => p.name).join(', ')
                        : (node.people || []).map((p) => p.name).slice(0, 2).join(', ')
                    const isFocused = idx === activeResultIndex
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => handleSelectResult(node.id)}
                        className={`flex w-full flex-col gap-0.5 rounded-lg px-2.5 py-2 text-left transition ${
                          isFocused ? 'bg-[#D9EA9A]/45' : 'hover:bg-[#F5F6F7]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-black">
                            {node.role}
                          </span>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              node.company === 'UPCJ'
                                ? 'bg-[#D9EA9A]/70 text-[#008F4C]'
                                : 'bg-[#008F4C]/12 text-[#008F4C]'
                            }`}
                          >
                            {node.company}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#636466]">
                          <span className="truncate">{previewNames || node.area}</span>
                          <div className="flex shrink-0 items-center gap-1">
                            {counts.hasHighlighted && (
                              <span className="inline-flex items-center rounded bg-[#FFDD09] p-0.5 text-black">
                                <Sparkles className="h-2.5 w-2.5" />
                              </span>
                            )}
                            {counts.vacantes > 0 && (
                              <span className="rounded bg-[#DB6B30]/15 px-1 text-[10px] font-semibold text-[#DB6B30]">
                                {counts.vacantes}V
                              </span>
                            )}
                            {counts.temporales > 0 && (
                              <span className="rounded bg-[#DB6B30]/15 px-1 text-[10px] font-semibold text-[#DB6B30]">
                                {counts.temporales}T
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            )}
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={onFit}
              title="Ajustar vista"
              aria-label="Ajustar vista"
              className="inline-flex items-center gap-1 rounded-lg border border-[#A7A9AC] bg-white px-2 py-1.5 text-xs font-medium text-[#636466] transition hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-black"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Ajustar</span>
            </button>
            <button
              type="button"
              onClick={onExpandAll}
              title="Expandir todo"
              aria-label="Expandir todo"
              className="rounded-lg border border-[#A7A9AC] bg-white p-1.5 text-[#636466] transition hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-[#008F4C]"
            >
              <ChevronsUpDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onCollapseToManagers}
              title="Colapsar a gerencias"
              aria-label="Colapsar a gerencias"
              className="rounded-lg border border-[#A7A9AC] bg-white p-1.5 text-[#636466] transition hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-black"
            >
              <ChevronsDownUp className="h-3.5 w-3.5" />
            </button>
          </div>

          <div ref={pdfMenuRef} className="relative">
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={() => {
                setIsJsonMenuOpen(false)
                setIsPdfMenuOpen((prev) => !prev)
              }}
              title="Exportar vista activa a PDF"
              className="inline-flex items-center gap-1 rounded-lg bg-[#008F4C] px-2.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#719949] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileDown className="h-3.5 w-3.5" />
              )}
              <span className="hidden lg:inline">Exportar PDF</span>
              <span className="hidden sm:inline lg:hidden">PDF</span>
              <ChevronDown className="h-3 w-3 opacity-80" />
            </button>

            {isPdfMenuOpen && !isExportingPdf && (
              <div className="absolute top-full right-0 z-50 mt-1.5 w-56 rounded-xl border border-[#A7A9AC]/60 bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setIsPdfMenuOpen(false)
                    onExportPdf('full')
                  }}
                  className="flex w-full flex-col rounded-lg px-3 py-2 text-left transition hover:bg-[#D9EA9A]/30"
                >
                  <span className="text-xs font-semibold text-black">
                    Árbol completo ({activeView})
                  </span>
                  <span className="text-[11px] text-[#636466]">
                    Expande todo el organigrama {activeView} en alta resolución
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPdfMenuOpen(false)
                    onExportPdf('current')
                  }}
                  className="flex w-full flex-col rounded-lg px-3 py-2 text-left transition hover:bg-[#D9EA9A]/30"
                >
                  <span className="text-xs font-semibold text-black">Vista actual</span>
                  <span className="text-[11px] text-[#636466]">
                    Captura exactamente lo visible en pantalla
                  </span>
                </button>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <div ref={jsonMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsPdfMenuOpen(false)
                setIsJsonMenuOpen((prev) => !prev)
              }}
              title="Respaldo JSON (Importar / Exportar)"
              className="inline-flex items-center gap-1 rounded-lg border border-[#A7A9AC] bg-white px-2 py-1.5 text-xs font-medium text-[#636466] transition hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-black"
            >
              <FileJson className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">JSON</span>
              <ChevronDown className="h-3 w-3 opacity-80" />
            </button>

            {isJsonMenuOpen && (
              <div className="absolute top-full right-0 z-50 mt-1.5 w-48 rounded-xl border border-[#A7A9AC]/60 bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setIsJsonMenuOpen(false)
                    onExportJson()
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-black transition hover:bg-[#D9EA9A]/30"
                >
                  <Download className="h-3.5 w-3.5 text-[#008F4C]" />
                  <span>Exportar respaldo JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsJsonMenuOpen(false)
                    fileInputRef.current?.click()
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-black transition hover:bg-[#D9EA9A]/30"
                >
                  <Upload className="h-3.5 w-3.5 text-[#636466]" />
                  <span>Importar respaldo JSON</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onRequestReset}
            title="Restaurar original"
            aria-label="Restaurar original"
            className="inline-flex items-center justify-center rounded-lg border border-[#A7A9AC] bg-white p-1.5 text-[#636466] transition hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-[#DB6B30]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  )
}

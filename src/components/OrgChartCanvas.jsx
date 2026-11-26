import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { OrgChart } from 'd3-org-chart'
import * as d3 from 'd3'
import { getAncestorIds } from '../utils/orgMetrics'

const NODE_WIDTH = 215

const VIEW_TITLES = {
  UPCJ: 'Agriculture Organizational Chart, October 2026 UPCJ',
  ISN: 'Agriculture Organizational Chart, October 2026 ISN',
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function estimateWrappedLines(text, maxCharsPerLine) {
  const cleaned = String(text ?? '').trim()
  if (!cleaned) return 1
  const words = cleaned.split(/\s+/)
  let lines = 1
  let currentLength = 0

  for (const word of words) {
    if (word.length > maxCharsPerLine) {
      if (currentLength > 0) {
        lines += 1
      }
      const extraLines = Math.floor((word.length - 1) / maxCharsPerLine)
      lines += extraLines
      currentLength = word.length % maxCharsPerLine || maxCharsPerLine
      continue
    }

    const nextLength = currentLength === 0 ? word.length : currentLength + 1 + word.length
    if (nextLength > maxCharsPerLine) {
      lines += 1
      currentLength = word.length
    } else {
      currentLength = nextLength
    }
  }

  return Math.max(1, lines)
}

function getNodeEntries(data) {
  const people = Array.isArray(data?.people) ? data.people : []
  const groups = Array.isArray(data?.groups) ? data.groups : []
  const entries = []

  for (const person of people) {
    entries.push({
      text: person.name || 'Sin titular',
      isHighlighted: Boolean(person.highlighted),
      isAlert: person.status === 'vacante' || person.status === 'temporal',
      isMuted: false,
    })
  }

  for (const group of groups) {
    entries.push({
      text: `${group.count} ${group.label}`,
      isHighlighted: false,
      isAlert: group.type === 'temporal' || group.type === 'vacante',
      isMuted: false,
    })
  }

  if (entries.length === 0) {
    entries.push({
      text: 'Sin asignar',
      isHighlighted: false,
      isAlert: false,
      isMuted: true,
    })
  }

  return entries
}

function computeTopBoxHeight(data) {
  const roleLines = estimateWrappedLines(data?.role || 'Sin título', 25)
  return 12 + roleLines * 14
}

function computeNodeHeight(data) {
  const topHeight = computeTopBoxHeight(data)
  const entries = getNodeEntries(data)
  let entriesHeight = 0

  for (const entry of entries) {
    const lines = estimateWrappedLines(entry.text, 27)
    entriesHeight += lines * 14 + 2
  }

  const gaps = Math.max(0, entries.length - 1) * 2
  const bottomHeight = 14 + entriesHeight + gaps
  return topHeight + bottomHeight
}

function getHeaderStyle(data, activeView) {
  if (data.id === 'ger-agri-mant') {
    return { bg: '#7EC34A', border: '#008F4C' }
  }
  if (activeView === 'ISN' && data.isUpcjPosition) {
    return { bg: '#A4DBE8', border: '#636466' }
  }
  return { bg: '#FFFFFF', border: '#636466' }
}

function getFilterRingColor(quickFilter) {
  if (quickFilter === 'VACANCIES' || quickFilter === 'TEMPORARIES') {
    return { border: '#DB6B30', ring: 'rgba(219, 107, 48, 0.30)' }
  }
  if (quickFilter === 'HIGHLIGHTED') {
    return { border: '#FFDD09', ring: 'rgba(255, 221, 9, 0.42)' }
  }
  return { border: '#008F4C', ring: 'rgba(0, 143, 76, 0.28)' }
}

function buildEntryHtml(entry) {
  let bg = 'transparent'
  let color = '#000000'
  let weight = '500'
  let styleExtra = ''

  if (entry.isMuted) {
    color = '#636466'
    styleExtra = 'font-style:italic;'
  } else if (entry.isHighlighted) {
    bg = '#FFDD09'
    color = '#000000'
    weight = '600'
  } else if (entry.isAlert) {
    color = '#DB6B30'
    weight = '600'
  }

  return `
    <div style="background:${bg};color:${color};font-weight:${weight};${styleExtra}font-size:10.5px;line-height:14px;padding:1px 4px;border-radius:3px;text-align:center;word-break:break-word;">
      ${escapeHtml(entry.text)}
    </div>
  `
}

function buildNodeCardHtml({ data, activeView, quickFilter, matchedIds, selectedNodeId }) {
  const totalHeight = computeNodeHeight(data)
  const topMinHeight = computeTopBoxHeight(data)
  const headerStyle = getHeaderStyle(data, activeView)
  const entries = getNodeEntries(data)
  const isFilterActive = matchedIds !== null
  const isMatch = isFilterActive ? matchedIds.has(data.id) : false
  const isSelected = selectedNodeId === data.id

  const opacity = isFilterActive && !isMatch ? '0.25' : '1'
  let outerShadow = '0 1px 3px rgba(0, 0, 0, 0.08)'

  if (isSelected) {
    outerShadow = '0 0 0 3px #008F4C, 0 8px 18px rgba(0, 0, 0, 0.14)'
  } else if (isMatch) {
    const ring = getFilterRingColor(quickFilter)
    outerShadow = `0 0 0 3px ${ring.border}, 0 0 0 5px ${ring.ring}`
  }

  const entriesHtml = entries.map(buildEntryHtml).join('')

  return `
    <div style="width:${NODE_WIDTH}px;height:${totalHeight}px;box-sizing:border-box;display:flex;flex-direction:column;border-radius:4px;overflow:hidden;box-shadow:${outerShadow};opacity:${opacity};transition:opacity 150ms ease,box-shadow 150ms ease;font-family:Inter,system-ui,-apple-system,sans-serif;background:#FFFFFF;">
      <div style="min-height:${topMinHeight}px;box-sizing:border-box;background:${headerStyle.bg};border:1.5px solid ${headerStyle.border};border-bottom:0;border-radius:4px 4px 0 0;padding:5px 7px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
        <div style="font-size:11px;font-weight:700;line-height:14px;color:#000000;text-align:center;word-break:break-word;">
          ${escapeHtml(data.role || 'Sin título')}
        </div>
      </div>
      <div style="flex:1;box-sizing:border-box;background:#ECEDEE;border:1.5px solid #008F4C;border-radius:0 0 4px 4px;padding:4px 6px;display:flex;flex-direction:column;justify-content:center;gap:2px;">
        ${entriesHtml}
      </div>
    </div>
  `
}

function buildButtonContent(node) {
  const isExpanded = Boolean(node.children)
  const direct = node.data._directSubordinates || 0
  const total = node.data._totalSubordinates || direct
  const countText = !isExpanded && total > direct ? `${direct} (${total})` : `${direct}`
  const symbol = isExpanded ? '−' : '+'

  return `
    <div class="asr-node-toggle-btn" style="margin:auto;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:3px;padding:1px 6px;height:18px;min-width:20px;border-radius:9999px;background:#FFFFFF;border:1.5px solid #008F4C;color:#008F4C;font-size:9.5px;font-weight:700;box-shadow:0 1px 2px rgba(0,0,0,0.08);font-family:Inter,system-ui,sans-serif;white-space:nowrap;">
      <span style="font-size:11px;line-height:1;">${symbol}</span>
      <span>${countText}</span>
    </div>
  `
}

function computeDepthExpandedIds(nodes, targetDepth = 1) {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const depthMap = new Map()

  const getDepth = (id, visited = new Set()) => {
    if (depthMap.has(id)) return depthMap.get(id)
    if (visited.has(id)) return 0
    visited.add(id)
    const node = byId.get(id)
    if (!node || !node.parentId || !byId.has(node.parentId)) {
      depthMap.set(id, 0)
      return 0
    }
    const depth = getDepth(node.parentId, visited) + 1
    depthMap.set(id, depth)
    return depth
  }

  const expanded = new Set()
  for (const node of nodes) {
    if (getDepth(node.id) <= targetDepth) {
      expanded.add(node.id)
    }
  }
  return expanded
}

const OrgChartCanvas = forwardRef(function OrgChartCanvas(
  {
    nodes,
    activeView,
    quickFilter,
    matchedIds,
    selectedNodeId,
    onSelectNode,
  },
  ref
) {
  const containerRef = useRef(null)
  const chartRef = useRef(null)
  const expandedIdsRef = useRef(null)
  const knownNodeIdsRef = useRef(new Set())
  const prevViewRef = useRef(activeView)
  const prevFilterRef = useRef(quickFilter)
  const hasFittedRef = useRef(false)
  const latestPropsRef = useRef({
    nodes,
    activeView,
    quickFilter,
    matchedIds,
    selectedNodeId,
    onSelectNode,
  })

  latestPropsRef.current = {
    nodes,
    activeView,
    quickFilter,
    matchedIds,
    selectedNodeId,
    onSelectNode,
  }

  const syncExpandedFromChart = () => {
    const state = chartRef.current?.getChartState?.()
    if (!state?.allNodes) return
    const nextExpanded = new Set()
    for (const d of state.allNodes) {
      if (!d.parent || d.parent.children) {
        nextExpanded.add(d.data.id)
      }
    }
    expandedIdsRef.current = nextExpanded
  }

  const renderChartWithData = ({ shouldFit = false, durationMs = 0 } = {}) => {
    const chart = chartRef.current
    const container = containerRef.current
    if (!chart || !container) return

    const {
      nodes: currentNodes,
      activeView: view,
      quickFilter: filter,
      matchedIds: matches,
      selectedNodeId: selId,
    } = latestPropsRef.current

    if (!currentNodes.length) {
      container.innerHTML = ''
      return
    }

    if (!expandedIdsRef.current) {
      expandedIdsRef.current = new Set(currentNodes.map((n) => n.id))
    }

    const rect = container.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 100) {
      chart.svgWidth(rect.width).svgHeight(rect.height)
    }

    const chartData = currentNodes.map((node) => ({
      ...node,
      _expanded: expandedIdsRef.current.has(node.id),
    }))

    chart
      .duration(durationMs)
      .compact(true)
      .data(chartData)
      .nodeContent((d) =>
        buildNodeCardHtml({
          data: d.data,
          activeView: view,
          quickFilter: filter,
          matchedIds: matches,
          selectedNodeId: selId,
        })
      )
      .buttonContent(({ node }) => buildButtonContent(node))
      .nodeUpdate(function (d) {
        const isDimmed = matches !== null && !matches.has(d.data.id)
        d3.select(this)
          .select('.node-button-g')
          .style('opacity', isDimmed ? 0.35 : 1)
      })
      .linkUpdate(function (d) {
        const isHighlightedPath = matches !== null && matches.has(d.data.id)
        d3.select(this)
          .attr('stroke', isHighlightedPath ? '#008F4C' : '#A7A9AC')
          .attr('stroke-width', isHighlightedPath ? 1.8 : 1.25)
      })
      .render()

    if (shouldFit) {
      chart.fit({ animate: false })
    }

    chart.duration(220)
  }

  useImperativeHandle(ref, () => ({
    getChart: () => chartRef.current,
    expandAll: () => {
      const currentNodes = latestPropsRef.current.nodes
      expandedIdsRef.current = new Set(currentNodes.map((n) => n.id))
      renderChartWithData({ shouldFit: true, durationMs: 0 })
    },
    collapseToManagers: () => {
      const currentNodes = latestPropsRef.current.nodes
      expandedIdsRef.current = computeDepthExpandedIds(currentNodes, 1)
      renderChartWithData({ shouldFit: true, durationMs: 0 })
    },
    fit: () => {
      chartRef.current?.fit({ animate: true })
    },
    zoomIn: () => {
      chartRef.current?.zoomIn()
    },
    zoomOut: () => {
      chartRef.current?.zoomOut()
    },
    focusNode: (nodeId) => {
      const currentNodes = latestPropsRef.current.nodes
      if (!expandedIdsRef.current) {
        expandedIdsRef.current = new Set(currentNodes.map((n) => n.id))
      }
      const ancestors = getAncestorIds(currentNodes, nodeId)
      ancestors.forEach((id) => expandedIdsRef.current.add(id))
      expandedIdsRef.current.add(nodeId)

      renderChartWithData({ shouldFit: false, durationMs: 0 })

      const state = chartRef.current?.getChartState?.()
      const target = state?.allNodes?.find((d) => d.data.id === nodeId)
      if (target && chartRef.current) {
        chartRef.current.zoomTreeBounds({
          x0: target.x - 220,
          x1: target.x + 220,
          y0: target.y - 100,
          y1: target.y + target.height + 100,
          params: { animate: true, scale: true },
        })
      }
    },
    ensureNodeVisible: (nodeId, parentId) => {
      const currentNodes = latestPropsRef.current.nodes
      if (!expandedIdsRef.current) {
        expandedIdsRef.current = new Set(currentNodes.map((n) => n.id))
      }
      if (parentId) {
        getAncestorIds(currentNodes, parentId).forEach((id) => expandedIdsRef.current.add(id))
        expandedIdsRef.current.add(parentId)
      }
      expandedIdsRef.current.add(nodeId)
    },
  }))

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const chart = new OrgChart()
      .container(container)
      .nodeWidth(() => NODE_WIDTH)
      .nodeHeight((d) => computeNodeHeight(d.data))
      .childrenMargin(() => 36)
      .compactMarginBetween(() => 18)
      .compactMarginPair(() => 24)
      .neighbourMargin(() => 28)
      .siblingsMargin(() => 18)
      .compact(true)
      .nodeButtonWidth(() => 52)
      .nodeButtonHeight(() => 18)
      .nodeButtonX(() => -26)
      .nodeButtonY(() => 2)
      .setActiveNodeCentered(false)
      .onNodeClick((d) => {
        latestPropsRef.current.onSelectNode?.(d.data.id)
      })
      .onExpandOrCollapse(() => {
        syncExpandedFromChart()
      })

    chartRef.current = chart

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry || !chartRef.current) return
      const { width, height } = entry.contentRect
      const state = chartRef.current.getChartState()
      if (width > 0 && height > 0 && state?.svg) {
        chartRef.current.svgWidth(width).svgHeight(height)
        state.svg.attr('width', width).attr('height', height)
      }
    })
    resizeObserver.observe(container)

    return () => {
      resizeObserver.disconnect()
      chart.clear()
      container.innerHTML = ''
      chartRef.current = null
      hasFittedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!chartRef.current) return

    const viewChanged = prevViewRef.current !== activeView
    const filterChanged = prevFilterRef.current !== quickFilter
    prevViewRef.current = activeView
    prevFilterRef.current = quickFilter

    if (viewChanged || !hasFittedRef.current) {
      expandedIdsRef.current = new Set(nodes.map((n) => n.id))
      knownNodeIdsRef.current = new Set(nodes.map((n) => n.id))
    } else if (expandedIdsRef.current) {
      for (const node of nodes) {
        if (!knownNodeIdsRef.current.has(node.id)) {
          expandedIdsRef.current.add(node.id)
          knownNodeIdsRef.current.add(node.id)
        }
      }
    }

    if (quickFilter !== 'ALL' && matchedIds && matchedIds.size > 0) {
      if (!expandedIdsRef.current) {
        expandedIdsRef.current = new Set(nodes.map((n) => n.id))
      }
      for (const matchId of matchedIds) {
        expandedIdsRef.current.add(matchId)
        for (const ancId of getAncestorIds(nodes, matchId)) {
          expandedIdsRef.current.add(ancId)
        }
      }
    }

    const shouldFit = !hasFittedRef.current || viewChanged || (filterChanged && quickFilter !== 'ALL')
    hasFittedRef.current = true

    renderChartWithData({
      shouldFit,
      durationMs: 0,
    })
  }, [nodes, activeView, quickFilter, matchedIds, selectedNodeId])

  const canvasTitle = VIEW_TITLES[activeView] || VIEW_TITLES.UPCJ

  return (
    <div className="relative h-full w-full flex-1 overflow-hidden bg-[#F5F6F7]">
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage: 'radial-gradient(#A7A9AC 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 rounded-lg border border-[#A7A9AC]/50 bg-white/95 px-3 py-1.5 shadow-xs backdrop-blur-xs">
        <span className="h-3.5 w-1 rounded-full bg-[#008F4C]" />
        <h2 className="text-xs font-bold tracking-tight text-black sm:text-sm">
          {canvasTitle}
        </h2>
      </div>

      <div ref={containerRef} className="relative h-full w-full" />

      {activeView === 'ISN' && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-lg border border-[#A7A9AC]/50 bg-white/95 px-2.5 py-1.5 shadow-xs backdrop-blur-xs">
          <span className="h-3.5 w-5 rounded-[3px] border border-[#636466] bg-[#A4DBE8]" />
          <span className="text-xs font-medium text-black">Posiciones de UPCJ</span>
        </div>
      )}
    </div>
  )
})

export default OrgChartCanvas

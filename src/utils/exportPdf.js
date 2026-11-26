import { jsPDF } from 'jspdf'
import { zoomIdentity } from 'd3'

const VIEW_TITLES = {
  UPCJ: 'Agriculture Organizational Chart, October 2026 UPCJ',
  ISN: 'Agriculture Organizational Chart, October 2026 ISN',
}

const VIEW_LABELS = {
  UPCJ: 'Vista UPCJ',
  ISN: 'Vista ISN',
}

const FILTER_LABELS = {
  ALL: null,
  VACANCIES: 'Filtro: Vacantes',
  TEMPORARIES: 'Filtro: Temporales',
  HIGHLIGHTED: 'Filtro: Destacados',
}

function loadImageDimensions(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      resolve({
        width: img.naturalWidth || 1600,
        height: img.naturalHeight || 900,
      })
    }
    img.onerror = () => reject(new Error('No se pudo procesar la imagen del organigrama.'))
    img.src = dataUrl
  })
}

function captureChartImage(chart, mode) {
  return new Promise((resolve, reject) => {
    const state = chart?.getChartState?.()
    if (!state?.svg || !state?.data?.length) {
      reject(new Error('El organigrama aún no está listo para exportar.'))
      return
    }

    let settled = false
    const timeoutId = setTimeout(() => {
      if (!settled) {
        settled = true
        reject(new Error('Tiempo de espera agotado al generar la captura del organigrama.'))
      }
    }, 15000)

    const finishResolve = (dataUrl) => {
      if (settled) return
      settled = true
      clearTimeout(timeoutId)
      resolve(dataUrl)
    }

    const finishReject = (err) => {
      if (settled) return
      settled = true
      clearTimeout(timeoutId)
      reject(err)
    }

    if (mode === 'current') {
      const rect = state.svg.node().getBoundingClientRect()
      const maxDim = Math.max(rect.width || 1200, rect.height || 700)
      const scale = Math.min(4, Math.max(2.5, 4200 / maxDim))
      chart.exportImg({
        full: false,
        scale,
        save: false,
        backgroundColor: '#ffffff',
        onLoad: (dataUrl) => finishResolve(dataUrl),
      })
      return
    }

    const prevDuration = chart.duration()
    const prevTransform = state.lastTransform ? { ...state.lastTransform } : { x: 0, y: 0, k: 1 }
    const prevCenterTransform = state.centerG ? state.centerG.attr('transform') : null
    const prevExpanded = new Map(state.data.map((d) => [d.id, Boolean(d._expanded)]))

    const restoreChartState = () => {
      const latestState = chart.getChartState()
      ;(latestState.data || []).forEach((d) => {
        d._expanded = prevExpanded.get(d.id) || false
      })
      chart.duration(0)
      chart.render()
      if (latestState.centerG && prevCenterTransform) {
        latestState.centerG.attr('transform', prevCenterTransform)
      }
      if (latestState.svg && latestState.zoomBehavior) {
        latestState.svg.call(
          latestState.zoomBehavior.transform,
          zoomIdentity.translate(prevTransform.x, prevTransform.y).scale(prevTransform.k)
        )
      }
      chart.duration(prevDuration)
    }

    try {
      chart.duration(0)
      state.data.forEach((d) => {
        d._expanded = true
      })
      chart.render()

      requestAnimationFrame(() => {
        setTimeout(() => {
          try {
            const currentRect = chart.getChartState().svg.node().getBoundingClientRect()
            const maxDim = Math.max(currentRect.width || 1200, currentRect.height || 700)
            const scale = Math.min(4.5, Math.max(3, 5200 / maxDim))
            chart.exportImg({
              full: true,
              scale,
              save: false,
              backgroundColor: '#ffffff',
              onLoad: (dataUrl) => {
                restoreChartState()
                finishResolve(dataUrl)
              },
            })
          } catch (err) {
            restoreChartState()
            finishReject(err)
          }
        }, 100)
      })
    } catch (err) {
      restoreChartState()
      finishReject(err)
    }
  })
}

export async function exportOrgChartToPdf({
  chart,
  mode = 'current',
  activeView = 'UPCJ',
  quickFilter = 'ALL',
  metrics = null,
}) {
  const safeView = activeView === 'ISN' ? 'ISN' : 'UPCJ'
  const dataUrl = await captureChartImage(chart, mode)
  const { width: imgWidth, height: imgHeight } = await loadImageDimensions(dataUrl)

  const imgRatio = imgWidth / Math.max(1, imgHeight)
  const margin = 10
  const headerHeight = 22
  const footerHeight = safeView === 'ISN' ? 11 : 7

  const contentW =
    mode === 'full' ? Math.min(560, Math.max(380, Math.round(235 * imgRatio))) : 380
  const contentH = Math.min(315, Math.max(175, Math.round(contentW / Math.max(imgRatio, 1.05))))

  let pageW = Math.max(297, contentW + margin * 2)
  const pageH = Math.max(210, contentH + headerHeight + footerHeight + margin * 2)
  if (pageW <= pageH) {
    pageW = Math.round(pageH * 1.414)
  }

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [pageW, pageH],
    compress: true,
  })

  doc.setFillColor(188, 216, 83)
  doc.rect(0, 0, pageW * 0.25, 2.4, 'F')
  doc.setFillColor(126, 195, 74)
  doc.rect(pageW * 0.25, 0, pageW * 0.3, 2.4, 'F')
  doc.setFillColor(0, 143, 76)
  doc.rect(pageW * 0.55, 0, pageW * 0.45, 2.4, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13.5)
  doc.setTextColor(0, 143, 76)
  doc.text(VIEW_TITLES[safeView], margin, 11)

  const viewText = VIEW_LABELS[safeView]
  const modeText = mode === 'full' ? 'Árbol completo expandido' : 'Vista actual'
  const filterText = FILTER_LABELS[quickFilter]
  const subtitleParts = ['ASR Group', viewText, modeText, filterText].filter(Boolean)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(99, 100, 102)
  doc.text(subtitleParts.join('  ·  '), margin, 16.5)

  const now = new Date()
  const formattedDate = new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(now)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(99, 100, 102)
  doc.text(formattedDate, pageW - margin, 11, { align: 'right' })

  if (metrics) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(99, 100, 102)
    const kpiLine = `Total: ${metrics.total}   |   Fijos: ${metrics.fijos}   |   Temporales: ${metrics.temporales}   |   Vacantes: ${metrics.vacantes}`
    doc.text(kpiLine, pageW - margin, 16.5, { align: 'right' })
  }

  const headerBottomY = margin + headerHeight - 3
  const headerLineW = pageW - margin * 2
  doc.setDrawColor(0, 143, 76)
  doc.setLineWidth(0.55)
  doc.line(margin, headerBottomY, margin + headerLineW * 0.72, headerBottomY)
  doc.setDrawColor(126, 195, 74)
  doc.line(margin + headerLineW * 0.72, headerBottomY, pageW - margin, headerBottomY)

  const availX = margin
  const availY = margin + headerHeight
  const availW = pageW - margin * 2
  const availH = pageH - margin * 2 - headerHeight - footerHeight

  let drawW = availW
  let drawH = drawW / imgRatio
  if (drawH > availH) {
    drawH = availH
    drawW = drawH * imgRatio
  }

  const drawX = availX + (availW - drawW) / 2
  const drawY = availY + (availH - drawH) / 2

  doc.addImage(dataUrl, 'PNG', drawX, drawY, drawW, drawH, undefined, 'FAST')

  const footerY = pageH - margin

  if (safeView === 'ISN') {
    const legendY = footerY - 10
    doc.setFillColor(164, 219, 232)
    doc.setDrawColor(99, 100, 102)
    doc.setLineWidth(0.3)
    doc.rect(margin, legendY, 5.5, 3.6, 'FD')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(99, 100, 102)
    doc.text('Posiciones de UPCJ', margin + 7.5, legendY + 2.8)
  }

  doc.setDrawColor(167, 169, 172)
  doc.setLineWidth(0.25)
  doc.line(margin, footerY - 4.5, pageW - margin, footerY - 4.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(99, 100, 102)
  doc.text('ASR Group · Dirección de Agricultura', margin, footerY - 0.5)

  const timeLabel = new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(now)
  doc.text(`Generado: ${timeLabel}`, pageW - margin, footerY - 0.5, { align: 'right' })

  const dateSlug = now.toISOString().slice(0, 10)
  const fileName = `organigrama-${safeView.toLowerCase()}-${mode === 'full' ? 'completo' : 'vista'}-${dateSlug}.pdf`
  doc.save(fileName)
}

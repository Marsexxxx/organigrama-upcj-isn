export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function getNodeCounts(node) {
  const people = Array.isArray(node?.people) ? node.people : []
  const groups = Array.isArray(node?.groups) ? node.groups : []

  let fijos = 0
  let temporales = 0
  let vacantes = 0
  let hasHighlighted = false

  for (const person of people) {
    if (person.status === 'activo') fijos += 1
    else if (person.status === 'temporal') temporales += 1
    else if (person.status === 'vacante') vacantes += 1
    if (person.highlighted) hasHighlighted = true
  }

  let groupTotal = 0
  for (const group of groups) {
    const count = Math.max(0, Number(group.count) || 0)
    groupTotal += count
    if (group.type === 'fijo') fijos += count
    else if (group.type === 'temporal') temporales += count
    else if (group.type === 'vacante') vacantes += count
  }

  return {
    fijos,
    temporales,
    vacantes,
    total: fijos + temporales + vacantes,
    groupTotal,
    peopleCount: people.length,
    hasVacancy: vacantes > 0,
    hasTemporary: temporales > 0,
    hasHighlighted,
  }
}

export function computeOrgMetrics(nodes) {
  let total = 0
  let fijos = 0
  let temporales = 0
  let vacantes = 0
  let vacancyNodes = 0
  let tempNodes = 0
  let highlightedNodes = 0
  let upcjNodes = 0

  for (const node of nodes) {
    const counts = getNodeCounts(node)
    total += counts.total
    fijos += counts.fijos
    temporales += counts.temporales
    vacantes += counts.vacantes

    if (counts.hasVacancy) vacancyNodes += 1
    if (counts.hasTemporary) tempNodes += 1
    if (counts.hasHighlighted) highlightedNodes += 1
    if (node.isUpcjPosition || node.company === 'UPCJ') upcjNodes += 1
  }

  return {
    total,
    fijos,
    temporales,
    vacantes,
    nodesCount: nodes.length,
    vacancyNodes,
    tempNodes,
    highlightedNodes,
    upcjNodes,
  }
}

export function matchesQuickFilter(node, quickFilter) {
  if (!quickFilter || quickFilter === 'ALL') return true
  const counts = getNodeCounts(node)
  if (quickFilter === 'VACANCIES') return counts.hasVacancy
  if (quickFilter === 'TEMPORARIES') return counts.hasTemporary
  if (quickFilter === 'HIGHLIGHTED') return counts.hasHighlighted
  if (quickFilter === 'UPCJ') return Boolean(node.isUpcjPosition) || node.company === 'UPCJ'
  return true
}

export function getFilterMatchIds(nodes, quickFilter) {
  if (!quickFilter || quickFilter === 'ALL') return null
  return new Set(nodes.filter((node) => matchesQuickFilter(node, quickFilter)).map((node) => node.id))
}

export function filterNodesByView(nodes, activeView) {
  if (!Array.isArray(nodes) || nodes.length === 0) return []

  const targetView = activeView === 'ISN' ? 'ISN' : 'UPCJ'
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const matchesView = (node) => node.view === 'BOTH' || node.view === targetView

  const included = nodes.filter(matchesView)
  if (included.length === 0) return []

  const includedIds = new Set(included.map((node) => node.id))

  const resolveSafeParentId = (node) => {
    let cursorId = node.parentId
    const visited = new Set([node.id])
    while (cursorId) {
      if (visited.has(cursorId)) return ''
      visited.add(cursorId)
      if (includedIds.has(cursorId)) return cursorId
      const parentNode = byId.get(cursorId)
      if (!parentNode) return ''
      cursorId = parentNode.parentId
    }
    return ''
  }

  const cloned = included.map((node) => ({
    id: node.id,
    parentId: resolveSafeParentId(node),
    role: node.role,
    area: node.area,
    company: node.company,
    view: node.view,
    isUpcjPosition: Boolean(node.isUpcjPosition),
    people: Array.isArray(node.people) ? node.people.map((p) => ({ ...p })) : [],
    groups: Array.isArray(node.groups) ? node.groups.map((g) => ({ ...g })) : [],
  }))

  const roots = cloned.filter((node) => !node.parentId)
  if (roots.length === 0) {
    cloned[0].parentId = ''
  } else if (roots.length > 1) {
    const primaryRoot = roots.find((r) => r.view === 'BOTH') || roots[0]
    for (const r of roots) {
      if (r.id !== primaryRoot.id) {
        r.parentId = primaryRoot.id
      }
    }
  }

  return cloned
}

export function getAncestorIds(nodes, nodeId) {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const ancestors = []
  const visited = new Set([nodeId])
  let current = byId.get(nodeId)

  while (current && current.parentId) {
    if (visited.has(current.parentId)) break
    visited.add(current.parentId)
    ancestors.push(current.parentId)
    current = byId.get(current.parentId)
  }

  return ancestors
}

export function getDescendantIds(nodes, rootId) {
  const childrenMap = new Map()
  for (const node of nodes) {
    const parent = node.parentId || ''
    if (!childrenMap.has(parent)) childrenMap.set(parent, [])
    childrenMap.get(parent).push(node.id)
  }

  const descendants = new Set([rootId])
  const queue = [rootId]

  while (queue.length > 0) {
    const currentId = queue.shift()
    const children = childrenMap.get(currentId) || []
    for (const childId of children) {
      if (!descendants.has(childId)) {
        descendants.add(childId)
        queue.push(childId)
      }
    }
  }

  return descendants
}

export function searchOrgNodes(nodes, query, limit = 14) {
  const q = normalizeText(query)
  if (!q) return []

  const results = []

  for (const node of nodes) {
    const roleNorm = normalizeText(node.role)
    const areaNorm = normalizeText(node.area)
    const companyNorm = normalizeText(node.company)
    const people = Array.isArray(node.people) ? node.people : []
    const groups = Array.isArray(node.groups) ? node.groups : []

    const matchedPeople = people.filter((p) => normalizeText(p.name).includes(q))
    const matchedGroups = groups.filter((g) => normalizeText(g.label).includes(q))

    let score = 0
    if (roleNorm === q || matchedPeople.some((p) => normalizeText(p.name) === q)) score += 100
    else if (roleNorm.startsWith(q) || matchedPeople.some((p) => normalizeText(p.name).startsWith(q))) score += 60

    if (roleNorm.includes(q)) score += 35
    if (matchedPeople.length > 0) score += 30
    if (areaNorm.includes(q)) score += 18
    if (matchedGroups.length > 0) score += 12
    if (companyNorm.includes(q)) score += 8

    if (score > 0) {
      results.push({
        node,
        matchedPeople,
        matchedGroups,
        counts: getNodeCounts(node),
        score,
      })
    }
  }

  results.sort((a, b) => b.score - a.score || a.node.role.localeCompare(b.node.role, 'es'))
  return results.slice(0, limit)
}

export function validateImportedData(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, error: 'El archivo JSON debe contener un arreglo no vacío de puestos.' }
  }

  const seenIds = new Set()
  const sanitized = []

  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i]
    if (!item || typeof item !== 'object') {
      return { ok: false, error: `Elemento inválido en la posición ${i + 1}.` }
    }

    const id = String(item.id || '').trim()
    const role = String(item.role || '').trim()
    if (!id || !role) {
      return { ok: false, error: `Cada puesto debe incluir "id" y "role" (error en posición ${i + 1}).` }
    }
    if (seenIds.has(id)) {
      return { ok: false, error: `El identificador "${id}" está duplicado.` }
    }
    seenIds.add(id)

    const company = ['ISN', 'UPCJ', 'ISN-UPCJ'].includes(item.company) ? item.company : 'ISN'
    const view = ['ISN', 'UPCJ', 'BOTH'].includes(item.view) ? item.view : 'BOTH'

    const people = Array.isArray(item.people)
      ? item.people.map((p) => ({
          name: String(p?.name ?? '').trim() || 'Sin titular',
          status: ['activo', 'temporal', 'vacante'].includes(p?.status) ? p.status : 'activo',
          highlighted: Boolean(p?.highlighted),
        }))
      : []

    const groups = Array.isArray(item.groups)
      ? item.groups.map((g) => ({
          label: String(g?.label ?? '').trim() || 'Operativo',
          count: Math.max(0, Number(g?.count) || 0),
          type: ['fijo', 'temporal', 'vacante'].includes(g?.type) ? g.type : 'fijo',
        }))
      : []

    sanitized.push({
      id,
      parentId: item.parentId ? String(item.parentId).trim() : '',
      role,
      area: String(item.area ?? '').trim() || 'General',
      company,
      view,
      isUpcjPosition: Boolean(item.isUpcjPosition),
      people,
      groups,
    })
  }

  const idSet = new Set(sanitized.map((n) => n.id))
  for (const node of sanitized) {
    if (node.parentId && !idSet.has(node.parentId)) {
      node.parentId = ''
    }
    if (node.parentId === node.id) {
      node.parentId = ''
    }
  }

  const roots = sanitized.filter((n) => !n.parentId)
  if (roots.length === 0) {
    sanitized[0].parentId = ''
  } else if (roots.length > 1) {
    const primary = roots[0]
    for (let i = 1; i < roots.length; i += 1) {
      roots[i].parentId = primary.id
    }
  }

  return { ok: true, data: sanitized }
}

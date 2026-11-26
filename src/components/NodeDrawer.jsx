import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  Plus,
  Save,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { getDescendantIds, getNodeCounts } from '../utils/orgMetrics'

export default function NodeDrawer({
  node,
  allNodes,
  activeView,
  justSaved,
  onClose,
  onUpdateNode,
  onSaveNode,
  onAddSubordinate,
  onDeleteNode,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const confirmDelete = Boolean(node && confirmDeleteId === node.id)

  useEffect(() => {
    if (!node) return
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [node, onClose])

  const counts = useMemo(() => (node ? getNodeCounts(node) : null), [node])

  const validParents = useMemo(() => {
    if (!node) return []
    const blocked = getDescendantIds(allNodes, node.id)
    return allNodes
      .filter((candidate) => {
        if (blocked.has(candidate.id)) return false
        return (
          candidate.view === 'BOTH' ||
          candidate.view === activeView ||
          candidate.id === node.parentId
        )
      })
      .sort((a, b) => a.role.localeCompare(b.role, 'es'))
  }, [allNodes, node, activeView])

  const directSubordinatesCount = useMemo(() => {
    if (!node) return 0
    return allNodes.filter((n) => n.parentId === node.id).length
  }, [allNodes, node])

  const currentParent = useMemo(() => {
    if (!node?.parentId) return null
    return allNodes.find((n) => n.id === node.parentId) || null
  }, [allNodes, node])

  if (!node) return null

  const isRoot = !node.parentId
  const people = Array.isArray(node.people) ? node.people : []
  const groups = Array.isArray(node.groups) ? node.groups : []

  function patchNode(partial, immediateToast = false) {
    onUpdateNode({ ...node, ...partial }, { immediateToast })
  }

  function handlePersonChange(index, patch, immediateToast = false) {
    const nextPeople = people.map((person, i) => (i === index ? { ...person, ...patch } : person))
    patchNode({ people: nextPeople }, immediateToast)
  }

  function handleAddPerson() {
    patchNode(
      {
        people: [...people, { name: '', status: 'activo', highlighted: false }],
      },
      true
    )
  }

  function handleRemovePerson(index) {
    patchNode(
      {
        people: people.filter((_, i) => i !== index),
      },
      true
    )
  }

  function handleGroupChange(index, patch, immediateToast = false) {
    const nextGroups = groups.map((group, i) => (i === index ? { ...group, ...patch } : group))
    patchNode({ groups: nextGroups }, immediateToast)
  }

  function handleAddGroup() {
    patchNode(
      {
        groups: [...groups, { label: 'Nuevo bloque', count: 1, type: 'fijo' }],
      },
      true
    )
  }

  function handleRemoveGroup(index) {
    patchNode(
      {
        groups: groups.filter((_, i) => i !== index),
      },
      true
    )
  }

  function handleExplicitSave() {
    const normalizedNode = {
      ...node,
      role: String(node.role || '').trim() || 'Sin título',
      area: String(node.area || '').trim() || 'General',
      people: people.map((p) => ({
        name: String(p.name || '').trim() || (p.status === 'vacante' ? 'Vacante' : 'Sin titular'),
        status: p.status || 'activo',
        highlighted: Boolean(p.highlighted),
      })),
      groups: groups.map((g) => ({
        label: String(g.label || '').trim() || 'Operativo',
        count: Math.max(0, Number(g.count) || 0),
        type: g.type || 'fijo',
      })),
    }
    onSaveNode(normalizedNode)
  }

  return (
    <aside
      aria-label="Detalle y edición de puesto"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-[#A7A9AC]/50 bg-white shadow-2xl"
    >
      <div className="border-b border-[#A7A9AC]/45 bg-[#F5F6F7] px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                  node.company === 'UPCJ'
                    ? 'bg-[#D9EA9A] text-[#008F4C]'
                    : 'bg-[#008F4C]/12 text-[#008F4C]'
                }`}
              >
                {node.company}
              </span>
              {node.isUpcjPosition && (
                <span className="rounded-md bg-[#A4DBE8] px-2 py-0.5 text-[10px] font-semibold text-black">
                  Posición UPCJ
                </span>
              )}
              <span className="truncate text-xs text-[#636466]">{node.area}</span>
            </div>
            <h2 className="truncate text-base font-bold text-black">
              {node.role || 'Sin título'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="rounded-lg p-1.5 text-[#636466] transition hover:bg-[#D9EA9A]/35 hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
          <div className="rounded-lg border border-[#A7A9AC]/50 bg-white px-2 py-1.5">
            <div className="text-[10px] font-medium text-[#636466]">Total</div>
            <div className="text-sm font-bold tabular-nums text-black">{counts.total}</div>
          </div>
          <div className="rounded-lg border border-[#008F4C]/35 bg-[#D9EA9A]/25 px-2 py-1.5">
            <div className="text-[10px] font-medium text-[#008F4C]">Fijos</div>
            <div className="text-sm font-bold tabular-nums text-[#008F4C]">{counts.fijos}</div>
          </div>
          <div className="rounded-lg border border-[#719949]/35 bg-white px-2 py-1.5">
            <div className="text-[10px] font-medium text-[#636466]">Temp.</div>
            <div className="text-sm font-bold tabular-nums text-[#719949]">
              {counts.temporales}
            </div>
          </div>
          <div
            className={`rounded-lg border px-2 py-1.5 ${
              counts.vacantes > 0
                ? 'border-[#DB6B30]/45 bg-[#DB6B30]/10'
                : 'border-[#A7A9AC]/50 bg-white'
            }`}
          >
            <div
              className={`text-[10px] font-medium ${
                counts.vacantes > 0 ? 'text-[#DB6B30]' : 'text-[#636466]'
              }`}
            >
              Vacantes
            </div>
            <div
              className={`text-sm font-bold tabular-nums ${
                counts.vacantes > 0 ? 'text-[#DB6B30]' : 'text-[#636466]'
              }`}
            >
              {counts.vacantes}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        <section className="space-y-3">
          <h3 className="text-xs font-bold tracking-wide text-[#636466] uppercase">
            Información del Puesto
          </h3>

          <div>
            <label className="mb-1 block text-xs font-semibold text-black">Puesto</label>
            <input
              type="text"
              value={node.role}
              onChange={(event) => patchNode({ role: event.target.value })}
              className="w-full rounded-lg border border-[#A7A9AC]/70 bg-white px-3 py-2 text-xs text-black transition focus:border-[#008F4C] focus:ring-2 focus:ring-[#008F4C]/20 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-black">Área</label>
            <input
              type="text"
              value={node.area}
              onChange={(event) => patchNode({ area: event.target.value })}
              className="w-full rounded-lg border border-[#A7A9AC]/70 bg-white px-3 py-2 text-xs text-black transition focus:border-[#008F4C] focus:ring-2 focus:ring-[#008F4C]/20 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-black">Empresa</label>
              <select
                value={node.company}
                onChange={(event) => patchNode({ company: event.target.value }, true)}
                className="w-full rounded-lg border border-[#A7A9AC]/70 bg-white px-2.5 py-2 text-xs text-black focus:border-[#008F4C] focus:ring-2 focus:ring-[#008F4C]/20 focus:outline-none"
              >
                <option value="ISN">ISN</option>
                <option value="UPCJ">UPCJ</option>
                <option value="ISN-UPCJ">ISN-UPCJ</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-black">Vista</label>
              <select
                value={node.view}
                onChange={(event) => patchNode({ view: event.target.value }, true)}
                className="w-full rounded-lg border border-[#A7A9AC]/70 bg-white px-2.5 py-2 text-xs text-black focus:border-[#008F4C] focus:ring-2 focus:ring-[#008F4C]/20 focus:outline-none"
              >
                <option value="UPCJ">UPCJ</option>
                <option value="ISN">ISN</option>
                <option value="BOTH">Ambas (BOTH)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#A7A9AC]/45 bg-[#F5F6F7] px-3.5 py-2.5">
            <div>
              <div className="text-xs font-semibold text-black">Posición UPCJ</div>
              <div className="text-[11px] text-[#636466]">
                Resalta en azul cielo (#A4DBE8) dentro de la vista ISN
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(node.isUpcjPosition)}
              onClick={() => patchNode({ isUpcjPosition: !node.isUpcjPosition }, true)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                node.isUpcjPosition ? 'bg-[#008F4C]' : 'bg-[#A7A9AC]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                  node.isUpcjPosition ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-black">Jefe Directo</label>
            {isRoot ? (
              <div className="rounded-lg border border-[#A7A9AC]/50 bg-[#F5F6F7] px-3 py-2 text-xs text-[#636466]">
                Raíz principal del organigrama (sin jefe superior)
              </div>
            ) : (
              <select
                value={node.parentId}
                onChange={(event) => patchNode({ parentId: event.target.value }, true)}
                className="w-full rounded-lg border border-[#A7A9AC]/70 bg-white px-2.5 py-2 text-xs text-black focus:border-[#008F4C] focus:ring-2 focus:ring-[#008F4C]/20 focus:outline-none"
              >
                {validParents.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.role} ({candidate.company})
                  </option>
                ))}
              </select>
            )}
          </div>
        </section>

        <section className="space-y-2.5 border-t border-[#A7A9AC]/45 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wide text-[#636466] uppercase">
              Titulares ({people.length})
            </h3>
            <button
              type="button"
              onClick={handleAddPerson}
              className="inline-flex items-center gap-1 rounded-lg border border-[#A7A9AC] bg-white px-2.5 py-1 text-xs font-semibold text-[#636466] transition hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-black"
            >
              <UserPlus className="h-3.5 w-3.5 text-[#008F4C]" />
              <span>Agregar persona</span>
            </button>
          </div>

          {people.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#A7A9AC]/60 px-3 py-4 text-center text-xs text-[#636466]">
              No hay titulares individuales registrados en este puesto.
            </div>
          ) : (
            <div className="space-y-2">
              {people.map((person, index) => (
                <div
                  key={index}
                  className={`rounded-xl border p-2.5 transition ${
                    person.highlighted
                      ? 'border-[#FFDD09] bg-[#FFDD09]/15'
                      : 'border-[#A7A9AC]/45 bg-[#F5F6F7]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={person.name}
                      placeholder="Nombre del titular o Vacante"
                      onChange={(event) => handlePersonChange(index, { name: event.target.value })}
                      className="min-w-0 flex-1 rounded-lg border border-[#A7A9AC]/70 bg-white px-2.5 py-1.5 text-xs text-black focus:border-[#008F4C] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handlePersonChange(index, { highlighted: !person.highlighted }, true)
                      }
                      title="Marcar/desmarcar destacado amarillo"
                      className={`rounded-lg border p-1.5 transition ${
                        person.highlighted
                          ? 'border-[#FFDD09] bg-[#FFDD09] text-black'
                          : 'border-[#A7A9AC] bg-white text-[#636466] hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-black'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePerson(index)}
                      title="Eliminar persona"
                      className="rounded-lg border border-[#A7A9AC] bg-white p-1.5 text-[#636466] transition hover:border-[#DB6B30] hover:bg-[#DB6B30]/10 hover:text-[#DB6B30]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <select
                      value={person.status}
                      onChange={(event) => {
                        const nextStatus = event.target.value
                        const patch = { status: nextStatus }
                        if (nextStatus === 'vacante' && !person.name.trim()) {
                          patch.name = 'Vacante'
                        }
                        handlePersonChange(index, patch, true)
                      }}
                      className="rounded-lg border border-[#A7A9AC]/70 bg-white px-2 py-1 text-xs font-medium text-black focus:border-[#008F4C] focus:outline-none"
                    >
                      <option value="activo">Activo (Fijo)</option>
                      <option value="temporal">Temporal</option>
                      <option value="vacante">Vacante</option>
                    </select>

                    {person.highlighted && (
                      <span className="rounded bg-[#FFDD09] px-1.5 py-0.5 text-[10px] font-semibold text-black">
                        Destacado amarillo
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-2.5 border-t border-[#A7A9AC]/45 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wide text-[#636466] uppercase">
              Grupos Operativos ({groups.length})
            </h3>
            <button
              type="button"
              onClick={handleAddGroup}
              className="inline-flex items-center gap-1 rounded-lg border border-[#A7A9AC] bg-white px-2.5 py-1 text-xs font-semibold text-[#636466] transition hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-black"
            >
              <Users className="h-3.5 w-3.5 text-[#008F4C]" />
              <span>Agregar grupo</span>
            </button>
          </div>

          {groups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#A7A9AC]/60 px-3 py-4 text-center text-xs text-[#636466]">
              Sin grupos operativos de conteo masivo.
            </div>
          ) : (
            <div className="space-y-2">
              {groups.map((group, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[1fr_68px_92px_auto] items-center gap-1.5 rounded-xl border border-[#A7A9AC]/45 bg-[#F5F6F7] p-2"
                >
                  <input
                    type="text"
                    value={group.label}
                    placeholder="Etiqueta"
                    onChange={(event) => handleGroupChange(index, { label: event.target.value })}
                    className="min-w-0 rounded-lg border border-[#A7A9AC]/70 bg-white px-2 py-1.5 text-xs text-black focus:border-[#008F4C] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={group.count}
                    onChange={(event) =>
                      handleGroupChange(
                        index,
                        {
                          count: Math.max(0, Number.parseInt(event.target.value || '0', 10) || 0),
                        },
                        true
                      )
                    }
                    className="w-full rounded-lg border border-[#A7A9AC]/70 bg-white px-2 py-1.5 text-xs font-semibold tabular-nums text-black focus:border-[#008F4C] focus:outline-none"
                  />
                  <select
                    value={group.type}
                    onChange={(event) =>
                      handleGroupChange(index, { type: event.target.value }, true)
                    }
                    className="rounded-lg border border-[#A7A9AC]/70 bg-white px-1.5 py-1.5 text-xs text-black focus:border-[#008F4C] focus:outline-none"
                  >
                    <option value="fijo">Fijo</option>
                    <option value="temporal">Temporal</option>
                    <option value="vacante">Vacante</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleRemoveGroup(index)}
                    title="Eliminar grupo"
                    className="rounded-lg border border-[#A7A9AC] bg-white p-1.5 text-[#636466] transition hover:border-[#DB6B30] hover:bg-[#DB6B30]/10 hover:text-[#DB6B30]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-2.5 border-t border-[#A7A9AC]/45 pt-5">
          <h3 className="text-xs font-bold tracking-wide text-[#636466] uppercase">
            Acciones de Estructura
          </h3>

          <button
            type="button"
            onClick={() => onAddSubordinate(node)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#A7A9AC] bg-white px-4 py-2 text-xs font-semibold text-[#636466] transition hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-black"
          >
            <Plus className="h-4 w-4 text-[#008F4C]" />
            <span>Agregar puesto subordinado</span>
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              disabled={isRoot}
              onClick={() => setConfirmDeleteId(node.id)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 px-4 py-2 text-xs font-semibold text-[#DB6B30] transition hover:bg-[#DB6B30]/20 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isRoot ? 'El puesto raíz no puede eliminarse' : 'Eliminar puesto'}</span>
            </button>
          ) : (
            <div className="rounded-xl border border-[#DB6B30]/45 bg-[#DB6B30]/10 p-3 text-xs">
              <div className="flex items-start gap-2 text-black">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DB6B30]" />
                <div>
                  <p className="font-semibold">Confirmar eliminación de "{node.role}"</p>
                  <p className="mt-1 text-[#636466]">
                    {directSubordinatesCount > 0
                      ? `Los ${directSubordinatesCount} puesto(s) subordinado(s) directo(s) serán reasignados automáticamente a "${currentParent?.role || 'el jefe superior'}".`
                      : 'Este puesto se eliminará permanentemente de la estructura.'}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="rounded-lg border border-[#A7A9AC] bg-white px-3 py-1.5 font-medium text-[#636466] transition hover:border-[#7EC34A] hover:bg-[#D9EA9A]/30 hover:text-black"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteNode(node.id)}
                  className="rounded-lg bg-[#DB6B30] px-3 py-1.5 font-semibold text-white transition hover:bg-[#DB6B30]/90"
                >
                  Sí, eliminar
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[#A7A9AC]/45 bg-[#F5F6F7] px-5 py-3">
        <div className="flex items-center gap-1.5 text-xs">
          {justSaved ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#008F4C]/35 bg-[#D9EA9A]/45 px-2.5 py-1 font-semibold text-[#008F4C]">
              <Check className="h-3.5 w-3.5" />
              <span>Cambios guardados</span>
            </span>
          ) : (
            <span className="text-[11px] text-[#636466]">Guardado automático activo</span>
          )}
        </div>

        <button
          type="button"
          onClick={handleExplicitSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#008F4C] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#719949]"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Guardar cambios</span>
        </button>
      </div>
    </aside>
  )
}

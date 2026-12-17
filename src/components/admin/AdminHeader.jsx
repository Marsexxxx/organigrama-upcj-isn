import { Briefcase, FileSpreadsheet, LogOut, ShieldCheck, Users } from 'lucide-react'

const TABS = [
  { id: 'candidates', label: 'Candidatos', icon: Users },
  { id: 'vacancies', label: 'Mis Vacantes y Links', icon: Briefcase },
  { id: 'sheets', label: 'Google Sheets', icon: FileSpreadsheet },
]

export default function AdminHeader({
  activeTab,
  onSelectTab,
  onLogout,
  candidatesCount = 0,
  vacanciesCount = 0,
  webhookEnabled = false,
}) {
  return (
    <header className="sticky top-0 z-30 bg-white shadow-2xs">
      <div className="h-[3px] w-full bg-gradient-to-r from-[#BCD853] via-[#7EC34A] to-[#008F4C]" />
      <div className="border-b border-[#A7A9AC]/40">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#008F4C]/20 bg-[#008F4C] text-white">
              <ShieldCheck className="h-5 w-5" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-black sm:text-base">
                ASR Group — UPCJ
              </p>
              <p className="truncate text-xs text-[#636466]">
                Administrador de Pre-Filtro y Candidatos
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#A7A9AC]/65 bg-white px-3 py-1.5 text-xs font-semibold text-[#636466] transition hover:border-[#DB6B30] hover:bg-[#DB6B30]/5 hover:text-[#DB6B30] sm:px-3.5"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span>Cerrar sesión</span>
          </button>
        </div>

        <nav
          aria-label="Secciones del panel administrador"
          role="tablist"
          className="mx-auto flex w-full max-w-7xl items-center gap-1 overflow-x-auto px-4 sm:px-6"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            const badgeValue =
              tab.id === 'candidates'
                ? candidatesCount
                : tab.id === 'vacancies'
                  ? vacanciesCount
                  : null

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`relative inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'border-[#008F4C] text-[#008F4C]'
                    : 'border-transparent text-[#636466] hover:border-[#A7A9AC]/60 hover:text-black'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
                {badgeValue !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums leading-none ${
                      isActive
                        ? 'bg-[#D9EA9A]/70 text-[#008F4C]'
                        : 'bg-[#F5F6F7] text-[#636466]'
                    }`}
                  >
                    {badgeValue}
                  </span>
                )}
                {tab.id === 'sheets' && (
                  <span
                    aria-label={webhookEnabled ? 'Sincronización activa' : 'Sincronización inactiva'}
                    className={`h-2 w-2 rounded-full ${
                      webhookEnabled ? 'bg-[#008F4C]' : 'bg-[#A7A9AC]'
                    }`}
                  />
                )}
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}

import { motion } from 'framer-motion'
import { Briefcase, FileSpreadsheet, LogOut, Users } from 'lucide-react'
import BrandLogo from '../BrandLogo'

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
    <header className="sticky top-0 z-30 bg-white/95 shadow-[0_2px_14px_-4px_rgba(0,58,112,0.08)] backdrop-blur-md">
      <div className="h-[3px] w-full bg-gradient-to-r from-[#BCD853] via-[#7EC34A] to-[#008F4C]" />
      <div className="border-b border-[#A7A9AC]/25">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo
              imgClassName="h-9 w-auto object-contain sm:h-10"
              fallbackClassName="h-9 w-9 sm:h-10 sm:w-10"
            />
            <div className="min-w-0 border-l border-[#A7A9AC]/35 pl-3">
              <p className="flex flex-wrap items-baseline gap-x-1.5 text-base leading-none tracking-tight sm:text-lg">
                <span className="font-extrabold text-[#008F4C]">UPCJ</span>
                <span className="font-light text-[#A7A9AC]" aria-hidden="true">
                  |
                </span>
                <span className="font-bold text-[#7EC34A]">ASR Group</span>
              </p>
              <p className="mt-1 truncate text-[10px] font-semibold tracking-[0.12em] text-[#636466] uppercase sm:text-[11px]">
                SISTEMA DE PRE-FILTRO
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#A7A9AC]/55 bg-white px-3 py-1.5 text-xs font-semibold text-[#636466] transition hover:border-[#DB6B30] hover:bg-[#DB6B30]/5 hover:text-[#DB6B30] sm:px-3.5"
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
                className={`relative inline-flex shrink-0 cursor-pointer items-center gap-2 px-3.5 py-3 text-sm font-semibold whitespace-nowrap transition-colors focus:outline-none focus-visible:text-[#008F4C] ${
                  isActive ? 'text-[#008F4C]' : 'text-[#636466] hover:text-[#003A70]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
                {badgeValue !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums leading-none transition-colors ${
                      isActive
                        ? 'bg-[#D9EA9A]/75 text-[#008F4C]'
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
                {isActive && (
                  <motion.span
                    layoutId="admin-active-tab-indicator"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-x-1.5 bottom-0 h-[3px] rounded-t-full bg-[#008F4C]"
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

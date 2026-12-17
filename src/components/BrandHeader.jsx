import { Briefcase } from 'lucide-react'

export default function BrandHeader({
  title = 'ASR Group — Unión de Productores de Caña de Joachín (UPCJ)',
  subtitle = 'Reclutamiento y Selección',
  rightSlot = null,
  maxWidthClass = 'max-w-5xl',
}) {
  return (
    <header className="sticky top-0 z-30 bg-white">
      <div className="h-[3px] w-full bg-gradient-to-r from-[#BCD853] via-[#7EC34A] to-[#008F4C]" />
      <div className="border-b border-[#A7A9AC]/40">
        <div
          className={`mx-auto flex w-full ${maxWidthClass} items-center justify-between gap-3 px-4 py-3`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#008F4C]/20 bg-[#008F4C]/10 text-[#008F4C]">
              <Briefcase className="h-5 w-5" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug tracking-tight text-black sm:text-base">
                {title}
              </p>
              {subtitle && <p className="truncate text-xs text-[#636466]">{subtitle}</p>}
            </div>
          </div>

          {rightSlot && <div className="flex shrink-0 items-center gap-2">{rightSlot}</div>}
        </div>
      </div>
    </header>
  )
}

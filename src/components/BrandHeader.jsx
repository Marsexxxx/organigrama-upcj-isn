import BrandLogo from './BrandLogo'

export default function BrandHeader({
  subtitle = 'POSTULACIÓN DIRECTA',
  rightSlot = null,
  maxWidthClass = 'max-w-5xl',
}) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 shadow-[0_2px_14px_-4px_rgba(0,58,112,0.08)] backdrop-blur-md">
      <div className="h-[3px] w-full bg-gradient-to-r from-[#BCD853] via-[#7EC34A] to-[#008F4C]" />
      <div className="border-b border-[#A7A9AC]/25">
        <div
          className={`mx-auto flex w-full ${maxWidthClass} items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3`}
        >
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
              {subtitle && (
                <p className="mt-1 truncate text-[10px] font-semibold tracking-[0.12em] text-[#636466] uppercase sm:text-[11px]">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {rightSlot && <div className="flex shrink-0 items-center gap-2">{rightSlot}</div>}
        </div>
      </div>
    </header>
  )
}

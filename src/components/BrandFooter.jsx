import BrandLogo from './BrandLogo'

export default function BrandFooter({ maxWidthClass = 'max-w-4xl' }) {
  return (
    <footer className="mt-auto border-t-[3px] border-[#FFDD09] bg-[#003A70] text-white">
      <div
        className={`mx-auto flex w-full ${maxWidthClass} flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between`}
      >
        <div className="flex items-start gap-3.5">
          <div className="flex shrink-0 items-center justify-center rounded-xl bg-white px-2.5 py-2 shadow-sm">
            <BrandLogo imgClassName="h-8 w-auto object-contain" fallbackClassName="h-8 w-8" />
          </div>
          <div className="min-w-0">
            <p className="flex flex-wrap items-baseline gap-x-1.5 text-base leading-tight tracking-tight">
              <span className="font-extrabold text-white">UPCJ</span>
              <span className="font-bold text-[#FFDD09]">| ASR Group</span>
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-white/80">
              Transformando el sector agrícola con talento extraordinario.
            </p>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-white/70 md:text-right">
          © 2026 Unión de Productores de Caña de Joachín. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  )
}

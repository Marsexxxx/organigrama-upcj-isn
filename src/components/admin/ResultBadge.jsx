const RESULT_STYLES = {
  APTO: 'bg-[#008F4C] text-white',
  REVISAR: 'bg-[#FFDD09] text-black',
  'NO APTO': 'bg-[#DB6B30] text-white',
}

export default function ResultBadge({ resultado, size = 'sm' }) {
  const normalized = String(resultado ?? '').trim().toUpperCase() || 'SIN RESULTADO'
  const colorClass = RESULT_STYLES[normalized] || 'bg-[#636466] text-white'
  const sizeClass =
    size === 'md' ? 'px-3 py-1 text-xs font-bold' : 'px-2.5 py-0.5 text-[11px] font-bold'

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full tracking-wide uppercase ${colorClass} ${sizeClass}`}
    >
      {normalized}
    </span>
  )
}

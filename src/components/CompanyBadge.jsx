export default function CompanyBadge({ label = 'UPCJ' }) {
  const cleanLabel = String(label ?? '').trim().toUpperCase() || 'UPCJ'

  return (
    <span className="inline-flex items-center rounded-md bg-[#008F4C] px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">
      {cleanLabel}
    </span>
  )
}

import { useState } from 'react'
import { Sprout } from 'lucide-react'

export default function BrandLogo({
  imgClassName = 'h-9 w-auto object-contain sm:h-10',
  fallbackClassName = 'h-10 w-10',
}) {
  const [hasError, setHasError] = useState(false)

  if (hasError) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl border border-[#008F4C]/20 bg-gradient-to-br from-[#D9EA9A] via-[#7EC34A]/35 to-[#008F4C]/20 text-[#008F4C] ${fallbackClassName}`}
        aria-label="ASR Group"
      >
        <Sprout className="h-5 w-5" strokeWidth={2.2} />
      </div>
    )
  }

  return (
    <img
      src="/logoasr.png"
      alt="ASR Group"
      onError={() => setHasError(true)}
      className={`block shrink-0 select-none ${imgClassName}`}
      decoding="async"
    />
  )
}

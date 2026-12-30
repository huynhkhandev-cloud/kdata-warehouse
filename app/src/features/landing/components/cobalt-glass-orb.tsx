import { AnimatedIcon } from './animated-icon.tsx'

/** Luminous swirling cobalt-crystal orb echoing the elevated notched AI card motif. */
export function CobaltGlassOrb() {
  return (
    <div
      aria-hidden="true"
      className="relative h-12 w-12 overflow-hidden rounded-full shadow-[0_10px_22px_-4px_rgba(10,106,212,0.52),inset_0_2px_4px_rgba(255,255,255,0.85)]"
      style={{
        background:
          'radial-gradient(circle at 30% 25%, #8be0ff 0%, #1c88ff 36%, #0652c5 72%, #032b76 100%)',
      }}
    >
      <div
        className="kd-orb-swirl absolute -inset-2 opacity-90"
        style={{
          background:
            'conic-gradient(from 40deg at 50% 50%, rgba(160,232,255,0.85) 0deg, rgba(12,127,242,0.15) 110deg, rgba(255,255,255,0.72) 195deg, rgba(4,62,168,0.4) 295deg, rgba(160,232,255,0.85) 360deg)',
          filter: 'blur(3px)',
        }}
      />
      <div
        className="absolute inset-1 rounded-full"
        style={{
          background:
            'radial-gradient(circle at 28% 22%, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0.0) 48%)',
        }}
      />
    </div>
  )
}

/** Translucent frosted-crystal governance vault emblem powered by useanimations.com shield icon. */
export function CrystalVaultEmblem() {
  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/50 bg-gradient-to-br from-white/40 via-[#d8ecfa]/20 to-[#6ba6dc]/25 text-white shadow-[0_14px_26px_-10px_rgba(12,48,88,0.34),inset_0_1px_1px_rgba(255,255,255,0.85)]">
      <AnimatedIcon name="shield" size={28} strokeColor="#ffffff" interaction="hover-replay" />
    </div>
  )
}

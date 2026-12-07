import { cn } from '@/lib/utils'

/** Slanted twin-bar brand mark. Color follows `currentColor`. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M7 3h6.5L8.5 21H2z" />
      <path d="M15.5 3H22l-5 18h-6.5z" opacity="0.55" />
    </svg>
  )
}

/**
 * Target-style "new or updated" marker: yellow core, ink ring, transparent gap.
 * Pulses three times when it appears, then rests (`.notify-pulse-ring`).
 * Ring and core share one 14×14 SVG (cx=7, cy=7) so centering is exact; the
 * pulse ring is a separate sibling SVG so it animates on the compositor only.
 */
export function NotifyDot({ className, label = 'Updated' }: { className?: string; label?: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cn('relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center', className)}
    >
      <svg
        viewBox="0 0 14 14"
        aria-hidden="true"
        className="notify-pulse-ring pointer-events-none absolute inset-0 h-3.5 w-3.5 overflow-visible"
      >
        <circle cx="7" cy="7" r="5.25" fill="none" stroke="var(--notify-ring)" strokeWidth="1" />
      </svg>
      <svg
        viewBox="0 0 14 14"
        aria-hidden="true"
        className="relative h-3.5 w-3.5 overflow-visible filter-(--notify-glow)"
      >
        <circle cx="7" cy="7" r="5.25" fill="var(--notify-bg)" stroke="var(--notify-ring)" strokeWidth="1.4" />
        <circle cx="7" cy="7" r="2.25" fill="var(--notify-core)" />
      </svg>
    </span>
  )
}

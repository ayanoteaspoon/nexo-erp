import { cn } from '@/lib/utils'
import { Icon } from './icon'

export interface SpinnerProps {
  size?: number
  /** Announced to screen readers. Omit when the surrounding control already says it's busy. */
  label?: string
  className?: string
}

/**
 * Indeterminate busy glyph. Spins the whole element (`transform` only), so it
 * stays on the compositor and never triggers layout. Color follows `currentColor`.
 */
export function Spinner({ size = 16, label, className }: SpinnerProps) {
  const glyph = <Icon name="progress_activity" size={size} className={cn('animate-spin', className)} />
  if (!label) return glyph
  return (
    <span role="status" aria-label={label} className="inline-flex">
      {glyph}
    </span>
  )
}

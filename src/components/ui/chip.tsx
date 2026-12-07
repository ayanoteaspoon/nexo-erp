import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

/* -------------------------------------------------------------------------- */
/* Presence: keep removed items rendered until their exit animation finishes   */
/* -------------------------------------------------------------------------- */

export type PresenceState = 'present' | 'enter' | 'exit'
export interface PresenceEntry<T> {
  key: string
  item: T
  state: PresenceState
}

/** Only a leaving entry has an exit time. */
type InternalEntry<T> =
  | (PresenceEntry<T> & { state: 'present' | 'enter' })
  | (PresenceEntry<T> & { state: 'exit'; exitAt: number })

function exitTime<T>(e: InternalEntry<T>): number | null {
  return e.state === 'exit' ? e.exitAt : null
}

const EXIT_MS = 180

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  const aRec = a as Record<string, unknown>
  const bRec = b as Record<string, unknown>
  const aKeys = Object.keys(aRec)
  if (aKeys.length !== Object.keys(bRec).length) return false
  return aKeys.every((k) => Object.is(aRec[k], bRec[k]))
}

/**
 * Tracks a keyed list across renders: new keys are marked `enter`, removed
 * keys stay at their old position as `exit` for EXIT_MS (so CSS can animate
 * them out), then drop. Items present on first render don't animate.
 */
export function usePresence<T>(items: T[], getKey: (item: T) => string): PresenceEntry<T>[] {
  const [entries, setEntries] = React.useState<InternalEntry<T>[]>(() =>
    items.map((item) => ({ key: getKey(item), item, state: 'present' }))
  )
  const keyFn = React.useRef(getKey)
  keyFn.current = getKey

  React.useEffect(() => {
    const now = Date.now()
    const reduced = prefersReducedMotion()
    setEntries((prev) => {
      const nextKeys = new Set(items.map((i) => keyFn.current(i)))
      const prevByKey = new Map(prev.map((e) => [e.key, e]))
      const merged: InternalEntry<T>[] = items.map((item) => {
        const key = keyFn.current(item)
        const before = prevByKey.get(key)
        const state = before && before.state !== 'exit' ? before.state : reduced ? 'present' : 'enter'
        return { key, item, state }
      })
      // Re-insert leaving items at their previous index so the row doesn't jump.
      if (!reduced) {
        prev.forEach((e, i) => {
          if (!nextKeys.has(e.key)) {
            merged.splice(Math.min(i, merged.length), 0, {
              key: e.key,
              item: e.item,
              state: 'exit',
              exitAt: exitTime(e) ?? now,
            })
          }
        })
      }
      if (
        merged.length === prev.length &&
        merged.every(
          (e, i) =>
            e.key === prev[i].key &&
            e.state === prev[i].state &&
            exitTime(e) === exitTime(prev[i]) &&
            sameValue(e.item, prev[i].item)
        )
      ) {
        return prev
      }
      return merged
    })
  }, [items])

  React.useEffect(() => {
    let earliest = Infinity
    for (const e of entries) {
      if (e.state === 'exit') earliest = Math.min(earliest, e.exitAt + EXIT_MS)
    }
    if (earliest === Infinity) return
    const wait = Math.max(0, earliest - Date.now())
    const t = window.setTimeout(() => {
      const cutoff = Date.now() + 8
      setEntries((prev) => prev.filter((e) => e.state !== 'exit' || e.exitAt + EXIT_MS > cutoff))
    }, wait)
    return () => window.clearTimeout(t)
  }, [entries])

  return entries
}

/* -------------------------------------------------------------------------- */
/* Chip                                                                        */
/* -------------------------------------------------------------------------- */

export type ChipVariant = 'surface' | 'tonal' | 'success' | 'warning' | 'danger' | 'outlined'

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: ChipVariant
  icon?: string
  /** Shows an × that calls this. */
  onRemove?: () => void
  removeLabel?: string
  state?: PresenceState
}

const CHIP_VARIANTS: Record<ChipVariant, string> = {
  surface: 'bg-surface-container-high text-on-surface',
  tonal: 'bg-primary-container text-on-primary-container inset-ring inset-ring-primary-container-edge',
  success: 'bg-tertiary-container text-on-tertiary-container',
  warning: 'bg-warning-container text-on-warning-container',
  danger: 'bg-danger-container text-on-danger-container',
  outlined: 'ring-1 ring-inset ring-outline-variant text-on-surface-variant',
}

export const Chip = React.forwardRef<HTMLSpanElement, ChipProps>(
  ({ variant = 'surface', icon, onRemove, removeLabel, state = 'present', className, children, ...props }, ref) => (
    <span
      ref={ref}
      data-state={state}
      className={cn(
        'chip inline-flex h-6 max-w-[16rem] shrink-0 items-center gap-1 overflow-hidden rounded-full text-[12px] font-medium whitespace-nowrap',
        onRemove ? 'pl-2.5 pr-1' : 'px-2.5',
        CHIP_VARIANTS[variant],
        className
      )}
      {...props}
    >
      {icon && <Icon name={icon} size={13} />}
      <span className="truncate">{children}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? `Remove ${typeof children === 'string' ? children : 'item'}`}
          className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-70 hover:bg-on-surface/10 hover:opacity-100"
        >
          <Icon name="close" size={12} />
        </button>
      )}
    </span>
  )
)
Chip.displayName = 'Chip'

/* -------------------------------------------------------------------------- */
/* ChipGroup                                                                   */
/* -------------------------------------------------------------------------- */

export interface ChipItem {
  id: string
  label: string
  icon?: string
  variant?: ChipVariant
}

export interface ChipGroupProps {
  items: ChipItem[]
  /** Chips shown before the rest collapse into "+M". */
  max?: number
  /** Start expanded rather than collapsed. */
  defaultExpanded?: boolean
  onRemove?: (id: string) => void
  /** Accessible name for the group, e.g. "Tags". */
  label: string
  className?: string
}

/**
 * A row of chips/badges that shows the first `max`, collapses the rest into a
 * "+M" pill, expands them with a short cascade, and offers "‹" to collapse
 * again. Additions and removals animate; neighbours slide instead of jumping.
 */
export function ChipGroup({
  items,
  max = 3,
  defaultExpanded = false,
  onRemove,
  label,
  className,
}: ChipGroupProps) {
  const [expanded, setExpanded] = React.useState(defaultExpanded)
  const hidden = Math.max(0, items.length - max)
  React.useEffect(() => {
    if (hidden === 0) setExpanded(false)
  }, [hidden])

  const visible = React.useMemo(() => (expanded ? items : items.slice(0, max)), [expanded, items, max])
  const entries = usePresence(visible, (c) => c.id)

  if (entries.length === 0 && hidden === 0) return null

  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap items-center gap-y-1.5', className)}>
      {entries.map((e, i) => (
        <Chip
          key={e.key}
          state={e.state}
          variant={e.item.variant}
          icon={e.item.icon}
          onRemove={onRemove ? () => onRemove(e.item.id) : undefined}
          // Expanded overflow chips cascade in after the first `max`.
          style={e.state === 'enter' && i >= max ? { animationDelay: `${(i - max) * 30}ms` } : undefined}
        >
          {e.item.label}
        </Chip>
      ))}
      {hidden > 0 && !expanded && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-expanded={false}
          aria-label={`Show ${hidden} more`}
          className="chip inline-flex h-6 shrink-0 cursor-pointer items-center rounded-full bg-surface-container-highest px-2.5 text-[12px] font-semibold tabular-nums text-on-surface-variant transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
        >
          +{hidden}
        </button>
      )}
      {hidden > 0 && expanded && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          aria-expanded
          aria-label="Show fewer"
          title="Show fewer"
          className="chip inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-surface-container-highest text-on-surface-variant transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
        >
          <Icon name="chevron_left" size={16} />
        </button>
      )}
    </div>
  )
}

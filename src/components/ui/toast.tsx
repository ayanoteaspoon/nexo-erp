import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'
import { Spinner } from './spinner'

export interface ToastItem {
  id: string
  title: string
  description?: string
  variant?: 'default' | 'success' | 'danger' | 'loading'
  actionLabel?: string
  onAction?: () => void
}

/** Only a leaving toast has an exit time. */
type ToastEntry = { item: ToastItem; state: 'enter' } | { item: ToastItem; state: 'exit'; exitAt: number }

const exitTime = (e: ToastEntry) => (e.state === 'exit' ? e.exitAt : null)

const EXIT_MS = 220

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function ToastCard({
  toast,
  state,
  onDismiss,
}: {
  toast: ToastItem
  state: 'enter' | 'exit'
  onDismiss: (id: string) => void
}) {
  const [dragX, setDragX] = React.useState(0)
  const draggingRef = React.useRef(false)
  const startXRef = React.useRef(0)

  const onPointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if ((e.target as HTMLElement).closest('button')) return
    draggingRef.current = true
    startXRef.current = e.clientX
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (!draggingRef.current) return
    const dx = e.clientX - startXRef.current
    // Allow slight resistance left, 1:1 swipe right to dismiss.
    setDragX(dx < 0 ? Math.max(-16, dx * 0.2) : dx)
  }

  const endDrag = () => {
    if (!draggingRef.current) return
    draggingRef.current = false
    if (dragX > 64) {
      onDismiss(toast.id)
    } else {
      setDragX(0)
    }
  }

  const swiping = dragX !== 0

  return (
    <div className="m3-toast-slot" data-state={state}>
      <div className="m3-toast-inner">
        <div
          data-state={state}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          style={
            swiping
              ? {
                  transform: `translate3d(${dragX}px, 0, 0)`,
                  opacity: Math.max(0.25, 1 - Math.max(0, dragX) / 220),
                  transition: draggingRef.current ? 'none' : 'transform 180ms cubic-bezier(0.2, 0, 0, 1), opacity 180ms ease',
                }
              : undefined
          }
          className={cn(
            'm3-toast pointer-events-auto flex touch-pan-y items-center gap-3 rounded-2xl px-4 py-3 text-[13px] shadow-2xl ring-1 select-none',
            toast.variant === 'danger'
              ? 'bg-surface-danger-floating text-on-danger-container ring-danger/35'
              : 'bg-surface-floating text-on-surface ring-outline-variant'
          )}
        >
          {toast.variant === 'loading' ? (
            <Spinner size={18} className="shrink-0 text-primary-ink" />
          ) : (
          <Icon
            name={
              toast.variant === 'success'
                ? 'check_circle'
                : toast.variant === 'danger'
                  ? 'error'
                  : 'info'
            }
            size={18}
            className={cn(
              'shrink-0',
              toast.variant === 'success'
                ? 'text-tertiary'
                : toast.variant === 'danger'
                  ? 'text-danger'
                  : 'text-primary-ink'
            )}
          />
          )}
          <div className="min-w-0 flex-1">
            <div className="font-medium leading-snug">{toast.title}</div>
            {toast.description && (
              <div
                className={cn(
                  'mt-0.5 text-xs',
                  toast.variant === 'danger' ? 'text-on-danger-container/80' : 'text-on-surface-variant'
                )}
              >
                {toast.description}
              </div>
            )}
          </div>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.()
                onDismiss(toast.id)
              }}
              className="cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium text-primary-ink transition-colors hover:bg-primary hover:text-on-primary"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className={cn(
              'inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors',
              toast.variant === 'danger'
                ? 'text-on-danger-container/75 hover:bg-danger/15 hover:text-on-danger-container'
                : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
            )}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Material 3 / Sonner-style toast viewport with smooth enter, exit,
 * height-collapsing stack reflow, and swipe-right dismissal.
 */
export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}) {
  const [entries, setEntries] = React.useState<ToastEntry[]>(() =>
    toasts.map((item) => ({ item, state: 'enter' }))
  )

  React.useEffect(() => {
    const now = Date.now()
    const reduced = prefersReducedMotion()
    setEntries((prev) => {
      const nextIds = new Set(toasts.map((t) => t.id))
      const prevById = new Map(prev.map((e) => [e.item.id, e]))

      const merged: ToastEntry[] = toasts.map((item) => {
        const before = prevById.get(item.id)
        return before && before.state !== 'exit' ? { ...before, item } : { item, state: 'enter' }
      })

      if (!reduced) {
        prev.forEach((e, i) => {
          if (!nextIds.has(e.item.id)) {
            merged.splice(Math.min(i, merged.length), 0, {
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
            e.item.id === prev[i].item.id &&
            e.state === prev[i].state &&
            exitTime(e) === exitTime(prev[i]) &&
            e.item === prev[i].item
        )
      ) {
        return prev
      }
      return merged
    })
  }, [toasts])

  React.useEffect(() => {
    let earliest = Infinity
    for (const e of entries) {
      if (e.state === 'exit') earliest = Math.min(earliest, e.exitAt + EXIT_MS)
    }
    if (earliest === Infinity) return
    const wait = Math.max(0, earliest - Date.now())
    const timer = window.setTimeout(() => {
      const cutoff = Date.now() + 8
      setEntries((prev) =>
        prev.filter((e) => e.state !== 'exit' || e.exitAt + EXIT_MS > cutoff)
      )
    }, wait)
    return () => window.clearTimeout(timer)
  }, [entries])

  if (entries.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-[60] flex w-[min(92vw,380px)] flex-col sm:right-5"
    >
      {entries.map(({ item, state }) => (
        <ToastCard key={item.id} toast={item} state={state} onDismiss={onDismiss} />
      ))}
    </div>
  )
}

import { useCallback, useMemo, useState } from 'react'

/**
 * App-level overlays (modal dialogs, palette). At most one is open:
 * the state is a single `Overlay | null`, so "two modals stacked" can't be
 * represented, and opening one closes the current one (close-then-open).
 * Modals outside this union (catalog demos) are kept single by the modal layer
 * in components/ui/modal-layer.tsx.
 */
export const OVERLAYS = ['settings', 'command', 'code', 'apiKey'] as const
export type Overlay = (typeof OVERLAYS)[number]

export type OverlayEvent =
  /** Explicit UI intent (a button, a menu item). Replaces whatever is open: Settings → API keys hands off in one step. */
  | { type: 'open'; overlay: Overlay }
  /** Only closes `overlay` if it is the one open, so a late close from a dialog's exit never closes its successor. */
  | { type: 'close'; overlay: Overlay }
  /** Global shortcut: closes the overlay if it's open, otherwise closes whatever is open and opens it. */
  | { type: 'toggle'; overlay: Overlay }

export function overlayTransition(current: Overlay | null, event: OverlayEvent): Overlay | null {
  switch (event.type) {
    case 'open':
      return event.overlay
    case 'close':
      return current === event.overlay ? null : current
    case 'toggle':
      return current === event.overlay ? null : event.overlay
    default: {
      const unhandled: never = event
      return unhandled
    }
  }
}

export function useOverlay() {
  const [active, setActive] = useState<Overlay | null>(null)
  const send = useCallback((event: OverlayEvent) => setActive((cur) => overlayTransition(cur, event)), [])
  /** Stable `onOpenChange` handlers, one per overlay. */
  const bind = useMemo(() => {
    const entries = OVERLAYS.map((overlay) => [
      overlay,
      (next: boolean) => send({ type: next ? 'open' : 'close', overlay }),
    ])
    return Object.fromEntries(entries) as Record<Overlay, (open: boolean) => void>
  }, [send])
  return { active, send, bind }
}

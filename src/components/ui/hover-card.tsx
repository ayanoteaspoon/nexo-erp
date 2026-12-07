import * as React from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import { cn } from '@/lib/utils'

/**
 * Rich preview for people, links and record IDs. Opens on whichever comes
 * first: a hover (mouse, or a stylus hovering above the screen like the S Pen; after
 * `openDelay`, the same 180ms as Tooltip) or a press (click, tap, Enter).
 * Touch has no hover, so mobile is just the press path of the same machine.
 *
 *   closed ──enter──▶ opening ──elapsed──▶ hovered ──leave──▶ closing ──elapsed──▶ closed
 *                        │ leave → closed      ▲ enter ─────────────┘
 *   press from any non-pinned state ──▶ pinned (leave doesn't close it)
 *   pinned ──press / dismiss──▶ closed;   dismiss (Escape, outside) closes from anywhere
 */
export type HoverCardState = 'closed' | 'opening' | 'hovered' | 'closing' | 'pinned'
export type HoverCardEvent = 'enter' | 'leave' | 'elapsed' | 'press' | 'dismiss'

export function hoverCardTransition(state: HoverCardState, event: HoverCardEvent): HoverCardState {
  switch (event) {
    case 'dismiss':
      return 'closed'
    case 'press':
      return state === 'pinned' ? 'closed' : 'pinned'
    case 'enter':
      return state === 'closed' ? 'opening' : state === 'closing' ? 'hovered' : state
    case 'leave':
      return state === 'opening' ? 'closed' : state === 'hovered' ? 'closing' : state
    case 'elapsed':
      return state === 'opening' ? 'hovered' : state === 'closing' ? 'closed' : state
    default: {
      const unhandled: never = event
      return unhandled
    }
  }
}

const isOpen = (state: HoverCardState) => state === 'hovered' || state === 'closing' || state === 'pinned'

interface HoverCardContextValue {
  state: HoverCardState
  send: (event: HoverCardEvent) => void
}

const HoverCardContext = React.createContext<HoverCardContextValue | null>(null)

function useHoverCard() {
  const ctx = React.useContext(HoverCardContext)
  if (!ctx) throw new Error('HoverCard parts must be rendered inside <HoverCard>.')
  return ctx
}

/**
 * Anything but a finger can hover: mouse, and pens that report hover above the screen
 * (S Pen, Apple Pencil hover). A finger's pointerenter only fires on contact, so touch
 * goes through the press path. Same rule as Tooltip.
 */
const hover = (handler: () => void) => (e: React.PointerEvent) => {
  if (e.pointerType !== 'touch') handler()
}

export interface HoverCardProps {
  openDelay?: number
  closeDelay?: number
  children: React.ReactNode
}

export function HoverCard({ openDelay = 180, closeDelay = 150, children }: HoverCardProps) {
  const [state, send] = React.useReducer(hoverCardTransition, 'closed')

  // The delay timers belong to the waiting states, so any other event cancels them.
  React.useEffect(() => {
    if (state !== 'opening' && state !== 'closing') return
    const timer = window.setTimeout(() => send('elapsed'), state === 'opening' ? openDelay : closeDelay)
    return () => window.clearTimeout(timer)
  }, [state, openDelay, closeDelay])

  const ctx = React.useMemo(() => ({ state, send }), [state])
  return (
    <HoverCardContext.Provider value={ctx}>
      <PopoverPrimitive.Root open={isOpen(state)} onOpenChange={(next) => !next && send('dismiss')}>
        {children}
      </PopoverPrimitive.Root>
    </HoverCardContext.Provider>
  )
}

export const HoverCardTrigger = React.forwardRef<
  React.ComponentRef<typeof PopoverPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Trigger>
>(({ onClick, onPointerEnter, onPointerLeave, ...props }, ref) => {
  const { send } = useHoverCard()
  return (
    <PopoverPrimitive.Trigger
      ref={ref}
      onPointerEnter={(e) => {
        onPointerEnter?.(e)
        hover(() => send('enter'))(e)
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e)
        hover(() => send('leave'))(e)
      }}
      onClick={(e) => {
        onClick?.(e)
        // Replaces Popover's own toggle (and a link's navigation) with the machine's press.
        e.preventDefault()
        send('press')
      }}
      {...props}
    />
  )
})
HoverCardTrigger.displayName = 'HoverCardTrigger'

export const HoverCardContent = React.forwardRef<
  React.ComponentRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = 'start', sideOffset = 8, onPointerEnter, onPointerLeave, ...props }, ref) => {
  const { state, send } = useHoverCard()
  const returnFocus = React.useRef(false)
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        // A hover preview never takes focus; a pressed card does, so keyboard users can reach its links.
        onOpenAutoFocus={(e) => {
          if (state !== 'pinned') e.preventDefault()
        }}
        onEscapeKeyDown={() => {
          returnFocus.current = true
        }}
        onCloseAutoFocus={(e) => {
          if (!returnFocus.current) e.preventDefault()
          returnFocus.current = false
        }}
        onPointerEnter={(e) => {
          onPointerEnter?.(e)
          hover(() => send('enter'))(e)
        }}
        onPointerLeave={(e) => {
          onPointerLeave?.(e)
          hover(() => send('leave'))(e)
        }}
        className={cn(
          'm3-pop z-50 w-72 rounded-2xl bg-surface-floating p-4 text-on-surface shadow-xl ring-1 ring-outline-variant outline-none',
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
})
HoverCardContent.displayName = 'HoverCardContent'

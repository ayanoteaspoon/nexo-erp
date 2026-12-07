import * as React from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

const DelayContext = React.createContext(180)
let lastClosedAt = 0
const SKIP_DELAY_MS = 100

export function TooltipProvider({
  children,
  delayDuration = 180,
}: {
  children: React.ReactNode
  delayDuration?: number
}) {
  return <DelayContext.Provider value={delayDuration}>{children}</DelayContext.Provider>
}

type Side = 'top' | 'right' | 'bottom' | 'left'

function computePosition(rect: DOMRect, side: Side, offset = 6): React.CSSProperties {
  const pad = 8
  const vw = window.innerWidth
  const vh = window.innerHeight
  if (side === 'right') {
    return {
      left: Math.min(vw - pad, rect.right + offset),
      top: Math.max(pad, Math.min(vh - pad, rect.top + rect.height / 2)),
      transform: 'translateY(-50%)',
    }
  }
  if (side === 'left') {
    return {
      left: Math.max(pad, rect.left - offset),
      top: Math.max(pad, Math.min(vh - pad, rect.top + rect.height / 2)),
      transform: 'translate(-100%, -50%)',
    }
  }
  if (side === 'bottom') {
    return {
      left: Math.max(pad, Math.min(vw - pad, rect.left + rect.width / 2)),
      top: Math.min(vh - pad, rect.bottom + offset),
      transform: 'translateX(-50%)',
    }
  }
  return {
    left: Math.max(pad, Math.min(vw - pad, rect.left + rect.width / 2)),
    top: Math.max(pad, rect.top - offset),
    transform: 'translate(-50%, -100%)',
  }
}

export function Tooltip({
  content,
  children,
  side = 'top',
}: {
  content: React.ReactNode
  children: React.ReactNode
  side?: Side
}) {
  const delayDuration = React.useContext(DelayContext)
  // Open always has a position: null is closed, a value is open at that spot.
  const [shown, setShown] = React.useState<{ pos: React.CSSProperties } | null>(null)
  const open = shown !== null
  const timerRef = React.useRef<number | null>(null)
  const tipId = React.useId()

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const show = (target: HTMLElement, immediate = false) => {
    clearTimer()
    const doOpen = () => {
      setShown({ pos: computePosition(target.getBoundingClientRect(), side) })
    }
    const skip = immediate || Date.now() - lastClosedAt < SKIP_DELAY_MS
    if (skip || delayDuration <= 0) doOpen()
    else timerRef.current = window.setTimeout(doOpen, delayDuration)
  }

  const hide = () => {
    clearTimer()
    setShown((was) => {
      if (was) lastClosedAt = Date.now()
      return null
    })
  }

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', hide, true)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', hide, true)
    }
  }, [open])

  React.useEffect(() => clearTimer, [])

  if (!React.isValidElement(children)) return <>{children}</>

  type TriggerProps = {
    onPointerEnter?: React.PointerEventHandler<HTMLElement>
    onPointerLeave?: React.PointerEventHandler<HTMLElement>
    onPointerDown?: React.PointerEventHandler<HTMLElement>
    onFocus?: React.FocusEventHandler<HTMLElement>
    onBlur?: React.FocusEventHandler<HTMLElement>
    'aria-describedby'?: string
  }
  const child = children as React.ReactElement<TriggerProps>
  const cp = child.props

  const trigger = React.cloneElement(child, {
    'aria-describedby': open ? tipId : cp['aria-describedby'],
    onPointerEnter: (e) => {
      cp.onPointerEnter?.(e)
      if (e.pointerType !== 'touch') show(e.currentTarget)
    },
    onPointerLeave: (e) => {
      cp.onPointerLeave?.(e)
      hide()
    },
    onPointerDown: (e) => {
      cp.onPointerDown?.(e)
      hide()
    },
    onFocus: (e) => {
      cp.onFocus?.(e)
      if (e.currentTarget.matches(':focus-visible')) show(e.currentTarget, true)
    },
    onBlur: (e) => {
      cp.onBlur?.(e)
      hide()
    },
  })

  return (
    <>
      {trigger}
      {shown &&
        createPortal(
          <span
            id={tipId}
            role={'tool' + 'tip'}
            data-state="open"
            style={shown.pos}
            className={cn(
              'm3-pop pointer-events-none fixed z-50 whitespace-nowrap rounded-lg bg-surface-floating px-2.5 py-1 text-xs font-medium text-on-surface shadow-md ring-1 ring-outline-variant'
            )}
          >
            {content}
          </span>,
          document.body
        )}
    </>
  )
}

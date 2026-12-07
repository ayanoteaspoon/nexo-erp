import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/lib/utils'

export const Tabs = TabsPrimitive.Root

interface PillRect {
  x: number
  y: number
  w: number
  h: number
}

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, children, ...props }, forwardedRef) => {
  const localRef = React.useRef<HTMLDivElement | null>(null)
  const pillRef = React.useRef<HTMLSpanElement | null>(null)
  const prevRectRef = React.useRef<PillRect | null>(null)
  const animRef = React.useRef<Animation | null>(null)
  const [pill, setPill] = React.useState<PillRect | null>(null)

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      localRef.current = node
      if (typeof forwardedRef === 'function') forwardedRef(node)
      else if (forwardedRef) forwardedRef.current = node
    },
    [forwardedRef]
  )

  const syncPill = React.useCallback((animate: boolean) => {
    const list = localRef.current
    if (!list) return
    const active = list.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
    if (!active) return
    const next: PillRect = {
      x: active.offsetLeft,
      y: active.offsetTop,
      w: active.offsetWidth,
      h: active.offsetHeight,
    }
    const prev = prevRectRef.current
    if (prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h) {
      return
    }
    prevRectRef.current = next
    setPill(next)

    const node = pillRef.current
    if (
      animate &&
      prev &&
      node &&
      typeof node.animate === 'function' &&
      !reducedMotion() &&
      next.w > 0 &&
      next.h > 0
    ) {
      animRef.current?.cancel()
      const dx = prev.x - next.x
      const dy = prev.y - next.y
      const sw = prev.w / next.w
      const sh = prev.h / next.h
      animRef.current = node.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sw}, ${sh})` },
          { transform: 'translate3d(0, 0, 0) scale(1, 1)' },
        ],
        { duration: 220, easing: 'cubic-bezier(0.2, 0, 0, 1)' }
      )
    }
  }, [])

  React.useLayoutEffect(() => {
    syncPill(false)
    const list = localRef.current
    if (!list) return

    const mo = new MutationObserver(() => syncPill(true))
    mo.observe(list, { subtree: true, attributes: true, attributeFilter: ['data-state'], childList: true })

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => syncPill(false)) : null
    ro?.observe(list)

    return () => {
      animRef.current?.cancel()
      mo.disconnect()
      ro?.disconnect()
    }
  }, [syncPill])

  return (
    <TabsPrimitive.List
      ref={setRefs}
      className={cn(
        'relative inline-flex items-center gap-1 rounded-full bg-surface-container-high p-1 text-on-surface-variant',
        className
      )}
      {...props}
    >
      {pill && (
        <span
          ref={pillRef}
          aria-hidden="true"
          style={{
            left: pill.x,
            top: pill.y,
            width: pill.w,
            height: pill.h,
            transformOrigin: '0 0',
          }}
          className="pointer-events-none absolute z-0 rounded-full bg-primary-container will-change-transform"
        />
      )}
      {children}
    </TabsPrimitive.List>
  )
})
TabsList.displayName = 'TabsList'

export const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'relative z-10 inline-flex h-(--tab-h) cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink',
      'data-[state=active]:text-on-primary-container',
      'data-[state=inactive]:hover:text-on-surface',
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = 'TabsTrigger'

export const TabsContent = TabsPrimitive.Content

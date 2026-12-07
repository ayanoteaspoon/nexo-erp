import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'
import { useModalLayer } from './modal-layer'

const DrawerCloseContext = React.createContext<(() => void) | null>(null)

export interface DrawerRootProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

/**
 * Bottom sheet / drawer designed for mobile & responsive flows: slides up from
 * the bottom edge, traps focus via Radix Dialog, and supports pointer
 * swipe-down-to-dismiss on the grab handle.
 */
export function DrawerRoot({ open, defaultOpen, onOpenChange, children }: DrawerRootProps) {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen ?? false)
  const isControlled = open !== undefined
  const resolvedOpen = isControlled ? open : internalOpen

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange]
  )

  const close = React.useCallback(() => handleOpenChange(false), [handleOpenChange])
  useModalLayer(resolvedOpen, close)

  return (
    <DrawerCloseContext.Provider value={close}>
      <DialogPrimitive.Root open={resolvedOpen} onOpenChange={handleOpenChange}>
        {children}
      </DialogPrimitive.Root>
    </DrawerCloseContext.Provider>
  )
}

export const DrawerTrigger = DialogPrimitive.Trigger
export const DrawerClose = DialogPrimitive.Close

export interface DrawerContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  /** Hide the top drag handle bar when not desired. */
  hideHandle?: boolean
}

export const DrawerContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  DrawerContentProps
>(({ className, children, hideHandle = false, style, ...props }, ref) => {
  const close = React.useContext(DrawerCloseContext)
  const [dragY, setDragY] = React.useState(0)
  const draggingRef = React.useRef(false)
  const startYRef = React.useRef(0)

  const onPointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
    draggingRef.current = true
    startYRef.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (!draggingRef.current) return
    const delta = e.clientY - startYRef.current
    // Rubber-band slightly upward, 1:1 downward.
    setDragY(delta < 0 ? Math.max(-18, delta * 0.15) : delta)
  }

  const endDrag = () => {
    if (!draggingRef.current) return
    draggingRef.current = false
    if (dragY > 88) {
      setDragY(0)
      close?.()
    } else {
      setDragY(0)
    }
  }

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="m3-overlay fixed inset-0 z-50 bg-black/55" />
      <DialogPrimitive.Content
        ref={ref}
        style={{
          ...style,
          ...(dragY !== 0 && {
            transform: `translateY(${dragY}px)`,
            transition: 'none',
          }),
        }}
        className={cn(
          'm3-drawer-bottom fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-3xl bg-surface-dialog text-on-surface shadow-2xl ring-1 ring-outline-variant focus:outline-none',
          'pb-[max(1rem,env(safe-area-inset-bottom))]',
          className
        )}
        {...props}
      >
        {!hideHandle && (
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="flex cursor-grab touch-none justify-center pt-3 pb-2 active:cursor-grabbing"
          >
            <span aria-hidden="true" className="h-1 w-10 rounded-full bg-outline-variant" />
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-2 pt-1">
          {children}
        </div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
})
DrawerContent.displayName = 'DrawerContent'

export function DrawerHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1 text-left', className)} {...props} />
}

export function DrawerTitle({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn('text-[17px] font-semibold tracking-[-0.01em] text-on-surface', className)}
      {...props}
    />
  )
}

export function DrawerDescription({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn('text-[13px] leading-relaxed text-on-surface-variant', className)}
      {...props}
    />
  )
}

export function DrawerFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex flex-wrap items-center justify-end gap-2 pt-2', className)} {...props} />
  )
}

export const Drawer = {
  Root: DrawerRoot,
  Trigger: DrawerTrigger,
  Content: DrawerContent,
  Header: DrawerHeader,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Footer: DrawerFooter,
  Close: DrawerClose,
}

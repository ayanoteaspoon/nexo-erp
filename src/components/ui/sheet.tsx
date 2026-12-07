import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'
import { Icon } from './icon'
import { LayeredDialogRoot } from './modal-layer'

export const Sheet = LayeredDialogRoot
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose = DialogPrimitive.Close

export const SheetContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    side?: 'right' | 'left'
    /** For panels that render their own close control. */
    hideClose?: boolean
  }
>(({ side = 'right', hideClose = false, className, children, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="m3-overlay fixed inset-0 z-50 bg-black/50" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'fixed inset-y-0 z-50 flex w-[min(92vw,420px)] flex-col bg-surface-container text-on-surface shadow-2xl ring-1 ring-outline-variant focus:outline-none',
        side === 'right'
          ? 'm3-sheet-right right-0 rounded-l-[28px]'
          : 'm3-sheet-left left-0 rounded-r-[28px]',
        className
      )}
      {...props}
    >
      {children}
      {!hideClose && (
      <DialogPrimitive.Close
        aria-label="Close panel"
        className="absolute right-4 top-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface focus:outline-none"
      >
        <Icon name="close" size={18} />
      </DialogPrimitive.Close>
      )}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
))
SheetContent.displayName = 'SheetContent'

export function SheetHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-col gap-1 border-b border-outline-variant px-6 py-5 pr-12', className)}
      {...props}
    />
  )
}

export const SheetTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('text-[16px] font-medium tracking-[-0.01em] text-on-surface', className)}
    {...props}
  />
))
SheetTitle.displayName = 'SheetTitle'

export const SheetDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-[13px] text-on-surface-variant', className)}
    {...props}
  />
))
SheetDescription.displayName = 'SheetDescription'

/** Accessible name for a sheet whose visible header is rendered elsewhere. */
export function SheetHiddenTitle({ children }: { children: React.ReactNode }) {
  return <DialogPrimitive.Title className="sr-only">{children}</DialogPrimitive.Title>
}

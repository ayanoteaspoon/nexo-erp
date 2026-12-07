import * as React from 'react'
import { Group, Panel, Separator, useDefaultLayout } from 'react-resizable-panels'
import { cn } from '@/lib/utils'

/**
 * Split panes on react-resizable-panels v4. Sizes: numbers are pixels,
 * unitless strings are percent ("30"), or pass explicit units ("240px").
 *
 *   <ResizablePanelGroup orientation="horizontal">
 *     <ResizablePanel id="list" defaultSize="35" minSize="240px" />
 *     <ResizableHandle><ResizableGrip /></ResizableHandle>
 *     <ResizablePanel id="detail" />
 *   </ResizablePanelGroup>
 *
 * Persist sizes with `useDefaultLayout({ id, storage })` and pass its
 * `defaultLayout` / `onLayoutChanged` to the group.
 */
export function ResizablePanelGroup({ className, ...props }: React.ComponentProps<typeof Group>) {
  return <Group className={cn('h-full w-full', className)} {...props} />
}

export const ResizablePanel = Panel

/**
 * A 1px rule with a wider invisible hit area (managed by the library:
 * 10px fine pointer, 20px touch). Turns into the ink color while hovered,
 * focused or dragged. Arrow keys resize when focused.
 */
export function ResizableHandle({ className, children, ...props }: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      className={cn(
        'group/handle relative flex shrink-0 items-center justify-center bg-outline-variant outline-none transition-colors duration-100',
        'aria-[orientation=vertical]:w-px aria-[orientation=horizontal]:h-px',
        'data-[separator=hover]:bg-primary-ink data-[separator=active]:bg-primary-ink data-[separator=focus]:bg-primary-ink',
        className
      )}
      {...props}
    >
      {children}
    </Separator>
  )
}

/** Visible grab affordance centred on a handle. */
export function ResizableGrip({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'z-10 flex items-center justify-center gap-[3px] rounded-full bg-surface-container-highest ring-1 ring-outline-variant',
        'group-aria-[orientation=vertical]/handle:h-7 group-aria-[orientation=vertical]/handle:w-2.5 group-aria-[orientation=vertical]/handle:flex-col',
        'group-aria-[orientation=horizontal]/handle:h-2.5 group-aria-[orientation=horizontal]/handle:w-7',
        className
      )}
    >
      <span className="h-[3px] w-[3px] rounded-full bg-on-surface-variant" />
      <span className="h-[3px] w-[3px] rounded-full bg-on-surface-variant" />
      <span className="h-[3px] w-[3px] rounded-full bg-on-surface-variant" />
    </span>
  )
}

export { useDefaultLayout }

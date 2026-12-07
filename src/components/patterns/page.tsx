import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cn } from '@/lib/utils'

/**
 * A workspace view: header with the tri-color signal underline, body regions,
 * and first-visit motion. Compose only the parts a view needs:
 *
 *   <Page.Root animateIn={useFirstVisit(section)}>
 *     <Page.Header>
 *       <Page.Leading><SidebarTrigger /><Page.Title>Library</Page.Title></Page.Leading>
 *       <Page.Actions><Button …/></Page.Actions>
 *     </Page.Header>
 *     <Page.Body scroll><Page.Stagger>…cards…</Page.Stagger></Page.Body>
 *   </Page.Root>
 *
 * `inset` values double as the workspace morph's padding bands (`data-ws-band`),
 * so a page's content glides correctly while the sidebar collapses or expands.
 */

/** True the first time `key` is seen in this session (per hook instance). */
export function useFirstVisit(key: string): boolean {
  const seen = React.useRef(new Set<string>())
  const first = !seen.current.has(key)
  React.useEffect(() => {
    seen.current.add(key)
  }, [key])
  return first
}

const ENTER_MS = 900

export interface PageRootProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Fade the page up and cascade its `Page.Stagger` children. Read once at mount:
   * motion is for a first visit, so revisits and filter changes stay instant.
   */
  animateIn?: boolean
}

function PageRoot({ animateIn = false, className, children, ...props }: PageRootProps) {
  const [animateOnMount] = React.useState(animateIn)
  const [entering, setEntering] = React.useState(animateIn)
  React.useEffect(() => {
    if (!animateOnMount) return
    const id = window.setTimeout(() => setEntering(false), ENTER_MS)
    return () => window.clearTimeout(id)
  }, [animateOnMount])
  return (
    <div
      className={cn('flex h-full min-h-0 flex-col', animateOnMount && 'view-enter', entering && 'is-entering', className)}
      {...props}
    >
      {children}
    </div>
  )
}

type HeaderInset = 'px-4' | 'px-5'

export interface PageHeaderProps extends React.HTMLAttributes<HTMLElement> {
  inset?: HeaderInset
}

function PageHeader({ inset = 'px-5', className, ...props }: PageHeaderProps) {
  return (
    <header
      data-ws-band={inset}
      className={cn(
        'view-header flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-outline-variant',
        inset,
        className
      )}
      {...props}
    />
  )
}

/** Start of the header: sidebar trigger, title, status badges. */
function PageLeading({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex min-w-0 items-center gap-2.5', className)} {...props} />
}

function PageTitle({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn('text-[15px] font-medium tracking-[-0.01em] text-on-surface', className)} {...props} />
}

/** End of the header: actions. */
function PageActions({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex items-center gap-2', className)} {...props} />
}

type BodyInset = 'px-4' | 'px-5' | 'p-6' | 'none'

export interface PageBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  inset?: BodyInset
}

function PageBody({ inset = 'px-5', className, ...props }: PageBodyProps) {
  return (
    <div
      data-ws-band={inset === 'none' ? '0' : inset}
      className={cn(inset !== 'none' && inset, className)}
      {...props}
    />
  )
}

/** Centered content column; stays centered while the workspace morphs. */
function PageCenter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-ws-center="" className={cn('mx-auto', className)} {...props} />
}

/**
 * Children cascade in on a first visit (`Page.Root animateIn`); render instantly otherwise.
 * `asChild` puts the cascade on its child (e.g. a `Page.Body` grid) instead of adding a wrapper.
 */
function PageStagger({
  asChild = false,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'div'
  return <Comp className={cn('stagger', className)} {...props} />
}

export const Page = {
  Root: PageRoot,
  Header: PageHeader,
  Leading: PageLeading,
  Title: PageTitle,
  Actions: PageActions,
  Body: PageBody,
  Center: PageCenter,
  Stagger: PageStagger,
}

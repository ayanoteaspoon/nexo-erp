import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Sheet, SheetContent, SheetHiddenTitle } from '@/components/ui/sheet'
import { useTheme } from '@/components/patterns/theme'
import { useOpenedOnce } from '@/lib/lazy'
import { MEDIA, useMediaQuery } from '@/lib/use-media-query'
import { cn } from '@/lib/utils'
import {
  MORPH_EASE,
  MORPH_MS,
  SIDEBAR_DELTA_W,
  SIDEBAR_EXPANDED_W,
  SidebarMorphProvider,
  useSidebarMorphActions,
  useSidebarMorphState,
  type MorphParticipant,
  type SidebarMorphState,
} from '@/lib/sidebar-morph'

/**
 * The app frame, as regions you arrange. Leave out the regions an app doesn't need:
 *
 *   <AppShell.Provider>
 *     <AppShell.Root>
 *       <AppShell.Rail><MySidebar /></AppShell.Rail>            // tablet + desktop
 *       <AppShell.TopBar><AppShell.DrawerTrigger />…</AppShell.TopBar>  // phone
 *       <AppShell.Drawer><MySidebarDrawer /></AppShell.Drawer>  // phone
 *       <AppShell.Main>…pages…</AppShell.Main>
 *       <AppShell.Inspector label="Details">…</AppShell.Inspector>
 *     </AppShell.Root>
 *   </AppShell.Provider>
 *
 * Each region shows itself for the layouts it belongs to, so the arrangement is the
 * same JSX on every screen. The shell owns the responsive layout, the rail's
 * collapse (button, Ctrl/Cmd+B) and its choreography: `Sidebar.Root` and
 * `AppShell.Main` animate together as one morph.
 *
 * Main's morph contract (what a page provides so its content glides correctly):
 *   - `.view-header`: the page header; its first child and `::after` stripe glide.
 *   - `[data-ws-band]`: horizontal padding bands, held at their final width during expand.
 *   - `[data-ws-center]`: centered columns that glide with the sheet.
 * `Page.Header`, `Page.Body` and `Page.Center` set these; a page built from `Page`
 * parts never needs to know about them.
 */

/* ── State ─────────────────────────────────────────────────────────────── */

export type ShellLayout = 'narrow' | 'compact' | 'wide'

/** Narrow screens (phones) have a drawer, never a rail; tablets and desktops have a rail, never a drawer. */
export type AppShellState =
  | { layout: 'narrow'; drawerOpen: boolean; inspectorOpen: boolean }
  | { layout: 'compact' | 'wide'; collapsed: boolean; inspectorOpen: boolean }

export type AppShellEvent =
  | { type: 'layout'; layout: ShellLayout }
  | { type: 'collapse'; collapsed: boolean }
  | { type: 'drawer'; open: boolean }
  | { type: 'inspector'; open: boolean }

/** Each layout's resting state: compact screens start with the rail collapsed and the inspector closed. */
export function initialShellState(layout: ShellLayout): AppShellState {
  return layout === 'narrow'
    ? { layout, drawerOpen: false, inspectorOpen: false }
    : { layout, collapsed: layout === 'compact', inspectorOpen: layout === 'wide' }
}

/** Pure transition. Events that don't apply to the current layout are ignored. */
export function appShellTransition(state: AppShellState, event: AppShellEvent): AppShellState {
  switch (event.type) {
    case 'layout':
      return state.layout === event.layout ? state : initialShellState(event.layout)
    case 'collapse':
      return state.layout === 'narrow' || state.collapsed === event.collapsed ? state : { ...state, collapsed: event.collapsed }
    case 'drawer':
      return state.layout !== 'narrow' || state.drawerOpen === event.open ? state : { ...state, drawerOpen: event.open }
    case 'inspector':
      return state.inspectorOpen === event.open ? state : { ...state, inspectorOpen: event.open }
    default: {
      const unhandled: never = event
      return unhandled
    }
  }
}

function readLayout(): ShellLayout {
  if (typeof window === 'undefined') return 'wide'
  if (window.matchMedia(MEDIA.phone).matches) return 'narrow'
  return window.matchMedia(MEDIA.compact).matches ? 'compact' : 'wide'
}

interface ShellStore {
  get: () => AppShellState
  subscribe: (listener: () => void) => () => void
  send: (event: AppShellEvent) => void
}

function createShellStore(initial: AppShellState): ShellStore {
  let state = initial
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    send: (event) => {
      const next = appShellTransition(state, event)
      if (next === state) return
      state = next
      listeners.forEach((l) => l())
    },
  }
}

export interface AppShellActions {
  setCollapsed: (collapsed: boolean) => void
  toggleCollapsed: () => void
  setDrawerOpen: (open: boolean) => void
  openDrawer: () => void
  closeDrawer: () => void
  setInspectorOpen: (open: boolean) => void
  toggleInspector: () => void
}

const StoreContext = React.createContext<ShellStore | null>(null)
const ActionsContext = React.createContext<AppShellActions | null>(null)

const noSubscribe = () => () => {}

/**
 * Read a slice of the shell state. Components re-render only when their slice
 * changes, so toggling the rail never re-renders a view that reads `inspectorOpen`.
 */
export function useAppShell<T>(select: (state: AppShellState) => T): T {
  const store = React.useContext(StoreContext)
  if (!store) throw new Error('useAppShell must be used inside <AppShell.Provider>')
  return React.useSyncExternalStore(store.subscribe, () => select(store.get()))
}

/** Like `useAppShell`, but returns `fallback` outside a shell (parts that also work standalone). */
export function useOptionalAppShell<T>(select: (state: AppShellState) => T, fallback: T): T {
  const store = React.useContext(StoreContext)
  return React.useSyncExternalStore(store ? store.subscribe : noSubscribe, () => (store ? select(store.get()) : fallback))
}

export function useAppShellActions(): AppShellActions {
  const actions = React.useContext(ActionsContext)
  if (!actions) throw new Error('useAppShellActions must be used inside <AppShell.Provider>')
  return actions
}

export function useOptionalAppShellActions(): AppShellActions | null {
  return React.useContext(ActionsContext)
}

/** Selectors for the common slices. */
export const selectLayout = (s: AppShellState) => s.layout
export const selectCollapsed = (s: AppShellState) => (s.layout === 'narrow' ? false : s.collapsed)
export const selectInspectorOpen = (s: AppShellState) => s.inspectorOpen
export const selectDrawerOpen = (s: AppShellState) => (s.layout === 'narrow' ? s.drawerOpen : false)

/** `collapsed` for a rail inside a shell; `undefined` outside one. */
export function useShellCollapsed(): boolean | undefined {
  return useOptionalAppShell((s) => (s.layout === 'narrow' ? undefined : s.collapsed), undefined)
}

function ShellStateProvider({ children }: { children: React.ReactNode }) {
  const morph = useSidebarMorphActions()
  const [store] = React.useState(() => createShellStore(initialShellState(readLayout())))

  const isPhone = useMediaQuery(MEDIA.phone)
  const isCompact = useMediaQuery(MEDIA.compact)
  const layout: ShellLayout = isPhone ? 'narrow' : isCompact ? 'compact' : 'wide'
  React.useEffect(() => {
    if (store.get().layout === layout) return
    morph?.cancelMorph()
    store.send({ type: 'layout', layout })
  }, [layout, morph, store])

  const actions = React.useMemo<AppShellActions>(() => {
    const setCollapsed = (collapsed: boolean) => {
      const s = store.get()
      if (s.layout === 'narrow' || s.collapsed === collapsed) return
      // Participants snapshot their geometry before the new state commits.
      morph?.triggerToggle(collapsed)
      store.send({ type: 'collapse', collapsed })
    }
    const setDrawerOpen = (open: boolean) => store.send({ type: 'drawer', open })
    const setInspectorOpen = (open: boolean) => store.send({ type: 'inspector', open })
    return {
      setCollapsed,
      toggleCollapsed: () => setCollapsed(!selectCollapsed(store.get())),
      setDrawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      setInspectorOpen,
      toggleInspector: () => setInspectorOpen(!store.get().inspectorOpen),
    }
  }, [morph, store])

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b' && store.get().layout !== 'narrow') {
        e.preventDefault()
        actions.toggleCollapsed()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actions, store])

  return (
    <StoreContext.Provider value={store}>
      <ActionsContext.Provider value={actions}>{children}</ActionsContext.Provider>
    </StoreContext.Provider>
  )
}

function AppShellProvider({ children }: { children: React.ReactNode }) {
  return (
    <SidebarMorphProvider>
      <ShellStateProvider>{children}</ShellStateProvider>
    </SidebarMorphProvider>
  )
}

/* ── Regions ───────────────────────────────────────────────────────────── */

function AppShellRoot({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  const narrow = useAppShell(selectLayout) === 'narrow'
  return (
    <div
      className={cn(
        'app-shell topo flex h-dvh w-screen overflow-hidden bg-surface-dim text-on-surface',
        narrow && 'flex-col',
        className
      )}
      {...props}
    />
  )
}

/** Navigation rail for tablets and desktops. A `Sidebar.Root` inside it follows the shell's collapse. */
function AppShellRail({ children }: { children: React.ReactNode }) {
  return useAppShell(selectLayout) === 'narrow' ? null : <>{children}</>
}

/** Phone top app bar. */
function AppShellTopBar({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  if (useAppShell(selectLayout) !== 'narrow') return null
  return (
    <header
      className={cn(
        'hybrid-dark flex h-14 shrink-0 items-center gap-1 px-1.5 pt-[env(safe-area-inset-top)] text-on-surface',
        className
      )}
      {...props}
    />
  )
}

/** Opens the phone navigation drawer. */
function AppShellDrawerTrigger({ label = 'Open navigation' }: { label?: string }) {
  const { openDrawer } = useAppShellActions()
  return (
    <Button variant="ghost" size="icon" aria-label={label} onClick={openDrawer} className="h-[44px] w-[44px]">
      <Icon name="menu" size={26} />
    </Button>
  )
}

/**
 * Phone navigation drawer. Its content mounts on first open, then stays mounted so
 * the close animation can play.
 */
function AppShellDrawer({ label = 'Navigation', children }: { label?: string; children: React.ReactNode }) {
  const narrow = useAppShell(selectLayout) === 'narrow'
  const open = useAppShell(selectDrawerOpen)
  const { setDrawerOpen } = useAppShellActions()
  const opened = useOpenedOnce(open)
  if (!narrow || !opened) return null
  return (
    <Sheet open={open} onOpenChange={setDrawerOpen}>
      <SheetContent
        side="left"
        hideClose
        className="hybrid-dark w-[min(86vw,300px)] overflow-hidden rounded-r-3xl bg-surface-dim text-on-surface"
      >
        <SheetHiddenTitle>{label}</SheetHiddenTitle>
        {children}
      </SheetContent>
    </Sheet>
  )
}

type InspectorPresentation = 'docked' | 'sheet'
const InspectorContext = React.createContext<{ presentation: InspectorPresentation; close: () => void } | null>(null)

/**
 * Side panel for settings or details: docked beside Main on wide screens, a sheet
 * on compact screens and phones. Open state lives in the shell (`toggleInspector`).
 */
function AppShellInspector({ label, children }: { label: string; children: React.ReactNode }) {
  const layout = useAppShell(selectLayout)
  const open = useAppShell(selectInspectorOpen)
  const { setInspectorOpen } = useAppShellActions()
  const presentation: InspectorPresentation = layout === 'wide' ? 'docked' : 'sheet'
  const value = React.useMemo(() => ({ presentation, close: () => setInspectorOpen(false) }), [presentation, setInspectorOpen])
  if (!open) return null
  const body = <InspectorContext.Provider value={value}>{children}</InspectorContext.Provider>
  if (presentation === 'docked') {
    return (
      <aside
        aria-label={label}
        className="hybrid-dark m3-panel-right-in flex h-full w-[300px] shrink-0 flex-col border-l border-outline-variant bg-surface-dim text-on-surface"
      >
        {body}
      </aside>
    )
  }
  return (
    <Sheet open={open} onOpenChange={setInspectorOpen}>
      <SheetContent side="right" hideClose className="hybrid-dark w-[min(92vw,360px)] bg-surface-dim text-on-surface">
        <SheetHiddenTitle>{label}</SheetHiddenTitle>
        <aside aria-label={label} className="hybrid-dark flex h-full w-full shrink-0 flex-col text-on-surface">
          {body}
        </aside>
      </SheetContent>
    </Sheet>
  )
}

/** Close button for the inspector; shown only when the inspector is a sheet (docked panels close from their trigger). */
function AppShellInspectorClose({ label = 'Close' }: { label?: string }) {
  const ctx = React.useContext(InspectorContext)
  if (!ctx || ctx.presentation !== 'sheet') return null
  return (
    <Button variant="ghost" size="icon-sm" onClick={ctx.close} aria-label={label}>
      <Icon name="close" size={18} />
    </Button>
  )
}

/* ── Main: the elevated workspace sheet and its half of the morph ──────── */

interface WorkspaceSnapshot {
  /** Visual offset of the sheet's left edge from the collapsed origin (0..SIDEBAR_DELTA_W). */
  edgeOffset: number
  headerLeftX: number | null
  visibleBlocks: Map<HTMLElement, DOMRect>
}

interface ReadPlan {
  fromShift: number
  toShift: number
  header: HTMLElement | null
  headerLeft: HTMLElement | null
  dxHeader: number
  blockDeltas: Array<{ el: HTMLElement; dx: number }>
}

/**
 * Centered columns that glide with the sheet. Very tall containers (the catalog
 * grid) are skipped so Chromium never promotes or repaints `content-visibility`
 * cards or `.topo-fade` mask layers at the start and end of the morph.
 */
function collectCompactCenterTargets(main: HTMLElement): HTMLElement[] {
  const mainRect = main.getBoundingClientRect()
  const targets: HTMLElement[] = []
  main.querySelectorAll<HTMLElement>('[data-ws-center]').forEach((center) => {
    if (center.getBoundingClientRect().height <= mainRect.height * 1.6) targets.push(center)
  })
  return targets
}

/**
 * The workspace sheet (`<main>`). During the rail morph `<main>` never transforms:
 *  - it stays at its final geometry (one layout at t=0, none per frame), with its
 *    right edge, scrollbar and docked inspector pinned;
 *  - a 248px curtain with concave corners (below the rail) slides across the gap;
 *  - on expand, `.ws-band-pad` goes on the few `[data-ws-band]` elements only, so
 *    `<main>` commits its final width once without restyling every descendant;
 *  - the header's first child, its `::after` stripe and visible centered columns
 *    glide back with WAAPI `translate3d`.
 */
function AppShellMain({ children }: { children?: React.ReactNode }) {
  const narrow = useAppShell(selectLayout) === 'narrow'
  const hybrid = useTheme().theme === 'hybrid'
  const morph = useSidebarMorphState()
  const actions = useSidebarMorphActions()
  const activeMorph = narrow ? null : morph

  const mainRef = React.useRef<HTMLElement | null>(null)
  const curtainRef = React.useRef<HTMLDivElement | null>(null)
  const snapshotRef = React.useRef<WorkspaceSnapshot | null>(null)
  const readPlanRef = React.useRef<ReadPlan | null>(null)
  const animsRef = React.useRef<Animation[]>([])
  const paddedBandsRef = React.useRef<HTMLElement[]>([])

  React.useLayoutEffect(() => {
    const clearBandPad = () => {
      for (const el of paddedBandsRef.current) el.classList.remove('ws-band-pad')
      paddedBandsRef.current = []
    }
    clearBandPad()
    if (activeMorph?.dir === 'expanding' && mainRef.current) {
      const bands = Array.from(mainRef.current.querySelectorAll<HTMLElement>('[data-ws-band]'))
      for (const el of bands) el.classList.add('ws-band-pad')
      paddedBandsRef.current = bands
    }
    return clearBandPad
  }, [activeMorph])

  React.useEffect(() => {
    if (!actions || narrow) return

    const readCurrentEdgeOffset = (): number | null => {
      const curtain = curtainRef.current
      if (curtain) {
        const left = curtain.getBoundingClientRect().left
        return Math.max(0, Math.min(SIDEBAR_DELTA_W, SIDEBAR_DELTA_W + left))
      }
      const main = mainRef.current
      if (!main) return null
      return main.getBoundingClientRect().left > 148 ? SIDEBAR_DELTA_W : 0
    }
    actions.registerEdgeOffsetReader(readCurrentEdgeOffset)

    const participant: MorphParticipant = {
      capture: () => {
        const main = mainRef.current
        if (!main) return
        const edgeOffset = readCurrentEdgeOffset() ?? 0
        const headerLeft = main.querySelector<HTMLElement>('.view-header > :first-child')
        const headerLeftX = headerLeft ? headerLeft.getBoundingClientRect().left : null
        const visibleBlocks = new Map<HTMLElement, DOMRect>()
        for (const el of collectCompactCenterTargets(main)) visibleBlocks.set(el, el.getBoundingClientRect())
        snapshotRef.current = { edgeOffset, headerLeftX, visibleBlocks }
      },
      read: (m: SidebarMorphState) => {
        const snap = snapshotRef.current
        snapshotRef.current = null
        const main = mainRef.current
        if (!main) {
          readPlanRef.current = null
          return
        }
        const toEdge = m.dir === 'collapsing' ? 0 : SIDEBAR_DELTA_W
        const fromEdge = snap ? snap.edgeOffset : m.dir === 'collapsing' ? SIDEBAR_DELTA_W : 0

        const header = main.querySelector<HTMLElement>('.view-header')
        const first = header?.firstElementChild
        const headerLeft = first instanceof HTMLElement ? first : null
        const dxHeader =
          header && headerLeft
            ? snap && snap.headerLeftX !== null
              ? snap.headerLeftX - headerLeft.getBoundingClientRect().left
              : fromEdge - toEdge
            : 0

        const blockDeltas: Array<{ el: HTMLElement; dx: number }> = []
        snap?.visibleBlocks.forEach((before, el) => {
          if (!el.isConnected || typeof el.animate !== 'function') return
          const after = el.getBoundingClientRect()
          const dx = before.left + before.width / 2 - (after.left + after.width / 2)
          if (Math.abs(dx) >= 0.5) blockDeltas.push({ el, dx })
        })

        readPlanRef.current = {
          fromShift: SIDEBAR_DELTA_W - fromEdge,
          toShift: SIDEBAR_DELTA_W - toEdge,
          header,
          headerLeft,
          dxHeader,
          blockDeltas,
        }
      },
      write: () => {
        const plan = readPlanRef.current
        readPlanRef.current = null
        const curtain = curtainRef.current
        if (!plan || !curtain || typeof curtain.animate !== 'function') return

        const opts: KeyframeAnimationOptions = { duration: MORPH_MS, easing: MORPH_EASE, fill: 'both' }
        const glideBack = (dx: number) => [{ transform: `translate3d(${dx}px, 0, 0)` }, { transform: 'translate3d(0, 0, 0)' }]
        const anims: Animation[] = []

        const curtainAnim = curtain.animate(
          [
            { transform: `translate3d(${-plan.fromShift}px, 0, 0)` },
            { transform: `translate3d(${-plan.toShift}px, 0, 0)` },
          ],
          opts
        )
        anims.push(curtainAnim)

        if (plan.header && plan.headerLeft && typeof plan.headerLeft.animate === 'function' && Math.abs(plan.dxHeader) > 0.5) {
          anims.push(plan.headerLeft.animate(glideBack(plan.dxHeader), opts))
          try {
            anims.push(plan.header.animate(glideBack(plan.dxHeader), { ...opts, pseudoElement: '::after' }))
          } catch {
            // Pseudo-element WAAPI unsupported: the stripe snaps instead of gliding.
          }
        }

        for (const { el, dx } of plan.blockDeltas) anims.push(el.animate(glideBack(dx), opts))

        animsRef.current = anims
        return curtainAnim
      },
      cancel: () => {
        for (const a of animsRef.current) {
          try {
            a.cancel()
          } catch {
            // Already finished.
          }
        }
        animsRef.current = []
      },
    }
    const unregister = actions.registerParticipant(participant)
    return () => {
      unregister()
      actions.registerEdgeOffsetReader(null)
    }
  }, [actions, narrow])

  return (
    <>
      <main
        ref={mainRef}
        className={cn(
          'hybrid-workspace relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface',
          !hybrid && 'ring-1 ring-outline-variant',
          narrow ? 'rounded-t-3xl pb-[env(safe-area-inset-bottom)]' : 'my-2 mr-2 rounded-3xl',
          activeMorph && 'ws-morph-main'
        )}
      >
        {children}
      </main>
      {activeMorph && <MorphCurtain ref={curtainRef} hybrid={hybrid} />}
    </>
  )
}

/** The sliding backdrop (rendered only during the morph) with the sheet's concave corners. */
const MorphCurtain = React.forwardRef<HTMLDivElement, { hybrid: boolean }>(function MorphCurtain({ hybrid }, ref) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="hybrid-dark pointer-events-none fixed inset-y-0 left-0 z-20 will-change-transform"
      style={{ width: SIDEBAR_EXPANDED_W + 16 }}
    >
      <div className="absolute inset-y-0 left-0 bg-surface-dim" style={{ width: SIDEBAR_EXPANDED_W }} />
      {hybrid ? (
        <>
          <svg viewBox="0 0 10 10" className="absolute hidden md:block" style={{ left: SIDEBAR_EXPANDED_W, top: 4, width: 10, height: 10 }}>
            <path d="M 0 0 H 10 A 10 10 0 0 0 0 10 Z" fill="var(--surface-dim)" />
          </svg>
          <svg
            viewBox="0 0 10 10"
            className="absolute hidden scale-y-[-1] md:block"
            style={{ left: SIDEBAR_EXPANDED_W, bottom: 4, width: 10, height: 10 }}
          >
            <path d="M 0 0 H 10 A 10 10 0 0 0 0 10 Z" fill="var(--surface-dim)" />
          </svg>
          <svg
            viewBox="0 0 14 14"
            className="absolute md:hidden"
            style={{ left: SIDEBAR_EXPANDED_W, top: '0.5rem', width: '1rem', height: '1rem' }}
          >
            <path d="M 0 0 H 14 A 14 14 0 0 0 0 14 Z" fill="var(--surface-dim)" />
          </svg>
          <svg
            viewBox="0 0 14 14"
            className="absolute scale-y-[-1] md:hidden"
            style={{ left: SIDEBAR_EXPANDED_W, bottom: '0.5rem', width: '1rem', height: '1rem' }}
          >
            <path d="M 0 0 H 14 A 14 14 0 0 0 0 14 Z" fill="var(--surface-dim)" />
          </svg>
        </>
      ) : (
        <>
          <div
            className="absolute w-px bg-outline-variant"
            style={{
              left: SIDEBAR_EXPANDED_W - 1,
              top: 'calc(0.5rem + var(--radius-3xl))',
              bottom: 'calc(0.5rem + var(--radius-3xl))',
            }}
          />
          <CurtainCorner edge="top" />
          <CurtainCorner edge="bottom" />
        </>
      )}
    </div>
  )
})

function CurtainCorner({ edge }: { edge: 'top' | 'bottom' }) {
  return (
    <svg
      viewBox="0 0 15 15"
      className={cn('absolute', edge === 'bottom' && 'scale-y-[-1]')}
      style={{
        left: SIDEBAR_EXPANDED_W - 1,
        [edge]: 'calc(0.5rem - 1px)',
        width: 'calc(var(--radius-3xl) + 1px)',
        height: 'calc(var(--radius-3xl) + 1px)',
      }}
    >
      <path d="M 0 0 H 15 V 1 A 14 14 0 0 0 1 15 H 0 Z" fill="var(--surface-dim)" />
      <path d="M 0.5 15 A 14.5 14.5 0 0 1 15 0.5" fill="none" stroke="var(--outline-variant)" strokeWidth="1" />
    </svg>
  )
}

export const AppShell = {
  Provider: AppShellProvider,
  Root: AppShellRoot,
  Rail: AppShellRail,
  TopBar: AppShellTopBar,
  DrawerTrigger: AppShellDrawerTrigger,
  Drawer: AppShellDrawer,
  Main: AppShellMain,
  Inspector: AppShellInspector,
  InspectorClose: AppShellInspectorClose,
}

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/ui/icon'
import { Tooltip } from '@/components/ui/tooltip'
import {
  MORPH_EASE,
  MORPH_MS,
  SIDEBAR_DELTA_W,
  SIDEBAR_EXPANDED_W,
  useSidebarMorphActions,
  useSidebarMorphState,
  type MorphParticipant,
  type SidebarMorphState,
} from '@/lib/sidebar-morph'
import { THEME_ICONS, THEME_LABELS, THEME_OPTIONS, nextThemeMode } from '@/data/theme'
import { useTheme, useThemeActions } from './theme'
import { selectCollapsed, useOptionalAppShell, useOptionalAppShellActions, useShellCollapsed } from './app-shell'

/**
 * App sidebar as composable parts. Order, separators, labels, badges and
 * sub-menus are plain JSX; the motion (drill-down slide, collapse/expand morph,
 * scroll that survives the morph, shared-element footer icons) lives in the
 * parts, so any arrangement gets it.
 *
 *   <Sidebar.Root>   // inside AppShell.Rail it follows the shell's collapse
 *     <Sidebar.Body>
 *       <Sidebar.Header><Sidebar.Brand label="Acme" mark={<Logo />}>Acme</Sidebar.Brand></Sidebar.Header>
 *       <Sidebar.Action icon="add" onSelect={create}>New</Sidebar.Action>
 *       <Sidebar.Menus openMenu={menu}>
 *         <Sidebar.Menu label="Main">
 *           <Sidebar.Item icon="widgets" label="Overview" active onSelect={…} />
 *           <Sidebar.Separator />
 *           <Sidebar.Label>Projects</Sidebar.Label>
 *           …
 *         </Sidebar.Menu>
 *         <Sidebar.SubMenu id="projects" label="Projects">
 *           <Sidebar.Back onSelect={closeMenu}>Projects</Sidebar.Back>
 *           <Sidebar.SubItem icon="folder" label="Alpha" active onSelect={…} />
 *         </Sidebar.SubMenu>
 *       </Sidebar.Menus>
 *     </Sidebar.Body>
 *     <Sidebar.Footer>…</Sidebar.Footer>
 *   </Sidebar.Root>
 *
 * `variant="drawer"` lays it out full-width for a phone nav sheet (no rail, no morph).
 */

// Root font-size is 14px (1rem = 14px), so px-2.5 (0.625rem × 2) = 17.5px horizontal padding.
const RAIL_INNER_W = SIDEBAR_EXPANDED_W - 17.5 // 214.5px (exact expanded inner width)
const COLLAPSED_INNER_W = 64 - 17.5 // 46.5px (exact collapsed inner width)
const PILL_CUT_X = 23 // Midpoint of 46.5px collapsed circle
const CARD_BORDER_OUTSET = 1 // Matches Tailwind ring-1 (1px outside border-box)
const CARD_PLATE_W = RAIL_INNER_W + CARD_BORDER_OUTSET * 2 // 216.5px
const CARD_PLATE_H = 280 // Fixed constant > max deck height across all densities (zero layout mutation in useLayoutEffect)
const CARD_CUT = PILL_CUT_X + CARD_BORDER_OUTSET // 24px

const ROW_BASE =
  'relative flex h-(--nav-row-h) w-full shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full text-[13.5px] font-medium'
const ICON_SLOT = 'relative z-10 inline-flex h-full w-[44px] shrink-0 items-center justify-center'
const DECK_ICON_SLOT = 'inline-flex h-full w-[36px] shrink-0 items-center justify-center'
const ROW_IDLE = 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
/** Active rows: graphite plate (light) / raised graphite (dark) with terrain lines. */
const ROW_ACTIVE_PLATE = 'topo topo-inverse bg-nav-active [--topo-size:420px]'
const ROW_ACTIVE = `${ROW_ACTIVE_PLATE} text-on-nav-active`
const CTA_PLATE = 'bg-primary-container inset-ring inset-ring-primary-container-edge'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* -------------------------------------------------------------------------- */
/* Context                                                                     */
/* -------------------------------------------------------------------------- */

/** DOM handles the morph engine reads; parts fill them in as they mount. */
interface SidebarDom {
  aside: HTMLElement | null
  upperClip: HTMLDivElement | null
  upperCounter: HTMLDivElement | null
  bottomCard: HTMLDivElement | null
  cardBr: HTMLDivElement | null
  cardTl: HTMLDivElement | null
  cardTr: HTMLDivElement | null
  deckClip: HTMLDivElement | null
  deckCounter: HTMLDivElement | null
  mainNav: HTMLElement | null
  subNavs: Map<string, HTMLElement>
  /** Sub-menu currently shown (or last shown, while it slides out). */
  shownMenuId: string | null
  menuOpen: boolean
}

interface SidebarContextValue {
  collapsed: boolean
  morphing: boolean
  drawer: boolean
  /** Footer labels "bloom" in only on a user expand, never on first paint. */
  bloom: string | undefined
  rowIdleClass: string
  rowActiveClass: string
  labelSlot: string
  dom: React.RefObject<SidebarDom>
}

const SidebarContext = React.createContext<SidebarContextValue | null>(null)

function useSidebarParts() {
  const ctx = React.useContext(SidebarContext)
  if (!ctx) throw new Error('Sidebar parts must be rendered inside <Sidebar.Root>.')
  return ctx
}

/** Shows `label` as a tooltip only while the rail is collapsed (labels are hidden then). */
function RailTooltip({ label, children }: { label: string; children: React.ReactElement }) {
  const { collapsed } = useSidebarParts()
  return collapsed ? (
    <Tooltip content={label} side="right">
      {children}
    </Tooltip>
  ) : (
    children
  )
}

/**
 * Non-overlapping 2-part GPU telescoping pill plate rendered ONLY during the 380ms morph.
 * Left half [0, 22px] stays pinned; right half [22px, 212px] glides via translate3d(-δ, 0, 0)
 * so semicircular caps, borders, inset-rings, and topo masks stay razor-sharp with zero reflow
 * and zero double-alpha seams.
 */
function TelescopingPillPlate({ plateClass }: { plateClass: string }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-0 block" style={{ width: RAIL_INNER_W }}>
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: PILL_CUT_X }}>
        <span className={cn('block h-full rounded-full', plateClass)} style={{ width: RAIL_INNER_W }} />
      </span>
      <span className="absolute inset-y-0 overflow-hidden" style={{ left: PILL_CUT_X, width: RAIL_INNER_W - PILL_CUT_X }}>
        <span
          data-pill-right
          className={cn('block h-full rounded-full will-change-transform', plateClass)}
          style={{ width: RAIL_INNER_W, marginLeft: -PILL_CUT_X }}
        />
      </span>
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* Root: aside + collapse/expand morph engine                                  */
/* -------------------------------------------------------------------------- */

interface FlipSnapshot {
  rects: Map<string, DOMRect>
  cardHeight: number | null
  edgeOffset: number
}

interface SidebarReadPlan {
  fromEdge: number
  toEdge: number
  fromShift: number
  toShift: number
  firstCardH: number | null
  lastCardH: number | null
  flipEntries: Array<{ el: HTMLElement; first: DOMRect; last: DOMRect }>
  isCollapsed: boolean
}

export interface SidebarRootProps {
  /** Defaults to the shell's collapse state inside `AppShell`; pass it to drive a standalone rail. */
  collapsed?: boolean
  /** `rail`: desktop/tablet column that collapses to icons. `drawer`: full-width inside a phone nav sheet. */
  variant?: 'rail' | 'drawer'
  children: React.ReactNode
}

function SidebarRoot({ collapsed: collapsedProp, variant = 'rail', children }: SidebarRootProps) {
  const drawer = variant === 'drawer'
  const shellCollapsed = useShellCollapsed()
  const collapsed = drawer ? false : (collapsedProp ?? shellCollapsed ?? false)
  const morphState = useSidebarMorphState()
  const morphActions = useSidebarMorphActions()
  const morphing = Boolean(morphState && !drawer)

  const dom = React.useRef<SidebarDom>({
    aside: null,
    upperClip: null,
    upperCounter: null,
    bottomCard: null,
    cardBr: null,
    cardTl: null,
    cardTr: null,
    deckClip: null,
    deckCounter: null,
    mainNav: null,
    subNavs: new Map(),
    shownMenuId: null,
    menuOpen: false,
  })
  const flipSnapshotRef = React.useRef<FlipSnapshot | null>(null)
  const readPlanRef = React.useRef<SidebarReadPlan | null>(null)
  const collapsedRef = React.useRef(collapsed)
  collapsedRef.current = collapsed
  const animsRef = React.useRef<Animation[]>([])
  // Nav lists scroll at rest. During the collapse/expand morph they must paint past the
  // rail (overflow visible), so their scroll offsets are captured and held as a margin.
  const navScrollRef = React.useRef<{ main: number; sub: number } | null>(null)
  // How far the held offset had to shrink to fit the new layout; glided out during the morph.
  const navShiftRef = React.useRef<{ main: number; sub: number } | null>(null)

  const subNav = () => {
    const d = dom.current
    return d.shownMenuId ? (d.subNavs.get(d.shownMenuId) ?? null) : null
  }

  // Track expand/collapse direction so bloom-in only plays on user toggle, never on initial paint.
  const prevCollapsedRef = React.useRef(collapsed)
  const justExpanded = prevCollapsedRef.current && !collapsed
  prevCollapsedRef.current = collapsed
  const bloom = justExpanded ? 'sidebar-bloom-in' : undefined

  // Register coordinated capture/read/write/cancel hooks with SidebarMorphProvider so
  // Sidebar and WorkspaceSheet batch ALL reads before ALL writes (1 single layout flush at t=0!).
  React.useEffect(() => {
    if (!morphActions || drawer) return
    const participant: MorphParticipant = {
      capture: () => {
        const d = dom.current
        navScrollRef.current = { main: d.mainNav?.scrollTop ?? 0, sub: subNav()?.scrollTop ?? 0 }
        const aside = d.aside
        if (!aside) return
        const rects = new Map<string, DOMRect>()
        aside.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
          const id = el.dataset.flip
          if (id) rects.set(id, el.getBoundingClientRect())
        })

        let cardHeight: number | null = null
        const card = d.bottomCard
        if (card) {
          const cardRect = card.getBoundingClientRect()
          const tl = d.cardTl
          if (tl) {
            const liveTop = tl.getBoundingClientRect().top + CARD_BORDER_OUTSET
            cardHeight = Math.max(44, cardRect.bottom - liveTop)
          } else {
            cardHeight = cardRect.height
          }
        }

        const liveEdge = morphActions.getLiveEdgeOffset()
        const edgeOffset =
          liveEdge !== null ? liveEdge : aside.getBoundingClientRect().width > 148 ? SIDEBAR_DELTA_W : 0

        flipSnapshotRef.current = { rects, cardHeight, edgeOffset }
      },
      read: (m: SidebarMorphState) => {
        const d = dom.current
        const snap = flipSnapshotRef.current
        flipSnapshotRef.current = null
        const aside = d.aside
        if (!aside) {
          readPlanRef.current = null
          return
        }

        const toEdge = m.dir === 'collapsing' ? 0 : SIDEBAR_DELTA_W
        const fromEdge = snap ? snap.edgeOffset : m.dir === 'collapsing' ? SIDEBAR_DELTA_W : 0

        const flipEntries: Array<{ el: HTMLElement; first: DOMRect; last: DOMRect }> = []
        if (snap) {
          aside.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
            const id = el.dataset.flip
            if (!id || typeof el.animate !== 'function') return
            const first = snap.rects.get(id)
            if (!first) return
            flipEntries.push({ el, first, last: el.getBoundingClientRect() })
          })
        }

        const card = d.bottomCard
        const lastCardH = card ? card.getBoundingClientRect().height : null

        readPlanRef.current = {
          fromEdge,
          toEdge,
          fromShift: SIDEBAR_DELTA_W - fromEdge,
          toShift: SIDEBAR_DELTA_W - toEdge,
          firstCardH: snap?.cardHeight ?? lastCardH,
          lastCardH,
          flipEntries,
          isCollapsed: collapsedRef.current,
        }

        // The rail's scroll range differs between widths; hold an offset the new layout can show.
        const held = navScrollRef.current
        if (held) {
          const room = (el: HTMLElement | null) => (el ? Math.max(0, el.scrollHeight - el.clientHeight) : 0)
          const fit = { main: Math.min(held.main, room(d.mainNav)), sub: Math.min(held.sub, room(subNav())) }
          navShiftRef.current = { main: held.main - fit.main, sub: held.sub - fit.sub }
          navScrollRef.current = fit
        }
      },
      write: () => {
        const d = dom.current
        const held = navScrollRef.current
        if (held) {
          if (d.mainNav) d.mainNav.style.marginTop = `${-held.main}px`
          const sub = subNav()
          if (sub) sub.style.marginTop = `${-held.sub}px`
        }
        const plan = readPlanRef.current
        readPlanRef.current = null
        const aside = d.aside
        if (!plan || !aside) return

        const opts: KeyframeAnimationOptions = { duration: MORPH_MS, easing: MORPH_EASE, fill: 'both' }
        const anims: Animation[] = []

        // Glide the nav list from its old scroll position to the clamped one with the morph
        // (animates `translate`, so it composes with the menu slide's `transform`).
        const shift = navShiftRef.current
        navShiftRef.current = null
        if (shift) {
          // Only the visible list; hidden ones are parked off-canvas with `translate`.
          const el = d.menuOpen ? subNav() : d.mainNav
          const dy = d.menuOpen ? shift.sub : shift.main
          if (el && dy > 0 && typeof el.animate === 'function') {
            anims.push(el.animate([{ translate: `0 ${-dy}px` }, { translate: '0 0' }], { ...opts, fill: 'backwards' }))
          }
        }
        const { fromEdge, toEdge, fromShift, toShift, firstCardH, lastCardH, flipEntries, isCollapsed } = plan

        // 1. Single rectangular clip for top header + CTA + nav stack (free hardware scissor).
        const uClip = d.upperClip
        const uCounter = d.upperCounter
        if (uClip && uCounter && typeof uClip.animate === 'function') {
          anims.push(
            uClip.animate(
              [{ transform: `translate3d(${-fromShift}px, 0, 0)` }, { transform: `translate3d(${-toShift}px, 0, 0)` }],
              opts
            ),
            uCounter.animate(
              [{ transform: `translate3d(${fromShift}px, 0, 0)` }, { transform: `translate3d(${toShift}px, 0, 0)` }],
              opts
            )
          )
        }

        // 2. Telescoping pill right semicircular caps (Action + active rows).
        aside.querySelectorAll<HTMLElement>('[data-pill-right]').forEach((el) => {
          if (typeof el.animate !== 'function') return
          anims.push(
            el.animate(
              [{ transform: `translate3d(${-fromShift}px, 0, 0)` }, { transform: `translate3d(${-toShift}px, 0, 0)` }],
              opts
            )
          )
        })

        // 3. Separators scale horizontally (origin-left) with the rail width.
        const targetW = isCollapsed ? COLLAPSED_INNER_W : RAIL_INNER_W
        const fromScale = (COLLAPSED_INNER_W + fromEdge) / targetW
        const toScale = (COLLAPSED_INNER_W + toEdge) / targetW
        aside.querySelectorAll<HTMLElement>('[data-morph-divider]').forEach((divider) => {
          if (typeof divider.animate !== 'function') return
          anims.push(divider.animate([{ transform: `scaleX(${fromScale})` }, { transform: `scaleX(${toScale})` }], opts))
        })

        // 4. 4-quadrant GPU-composited morphing bottom deck (fixed H=280px -> zero layout mutation).
        const br = d.cardBr
        const tl = d.cardTl
        const tr = d.cardTr
        if (br && tl && tr && lastCardH !== null && firstCardH !== null) {
          const maxInnerH = CARD_PLATE_H - CARD_BORDER_OUTSET * 2
          const fromDY = maxInnerH - firstCardH
          const toDY = maxInnerH - lastCardH
          if (typeof br.animate === 'function') {
            anims.push(
              br.animate(
                [{ transform: `translate3d(${-fromShift}px, 0, 0)` }, { transform: `translate3d(${-toShift}px, 0, 0)` }],
                opts
              )
            )
          }
          if (typeof tl.animate === 'function') {
            anims.push(
              tl.animate([{ transform: `translate3d(0, ${fromDY}px, 0)` }, { transform: `translate3d(0, ${toDY}px, 0)` }], opts)
            )
          }
          if (typeof tr.animate === 'function') {
            anims.push(
              tr.animate(
                [
                  { transform: `translate3d(${-fromShift}px, ${fromDY}px, 0)` },
                  { transform: `translate3d(${-toShift}px, ${toDY}px, 0)` },
                ],
                opts
              )
            )
          }
        }

        // 5. Horizontal-only clip on expanded bottom-deck content so wide tracks stay inside the growing deck.
        const dClip = d.deckClip
        const dCounter = d.deckCounter
        if (dClip && dCounter && !isCollapsed && typeof dClip.animate === 'function') {
          anims.push(
            dClip.animate(
              [{ transform: `translate3d(${-fromShift}px, 0, 0)` }, { transform: `translate3d(${-toShift}px, 0, 0)` }],
              opts
            ),
            dCounter.animate(
              [{ transform: `translate3d(${fromShift}px, 0, 0)` }, { transform: `translate3d(${toShift}px, 0, 0)` }],
              opts
            )
          )
        }

        // 6. 2D shared-element FLIP for persistent footer icons ([data-flip]).
        for (const { el, first, last } of flipEntries) {
          const dx = first.left + first.width / 2 - (last.left + last.width / 2)
          const dy = first.top + first.height / 2 - (last.top + last.height / 2)
          const sx = last.width > 0 ? first.width / last.width : 1
          const sy = last.height > 0 ? first.height / last.height : 1
          if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.02) continue
          anims.push(
            el.animate(
              [{ transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` }, { transform: 'translate3d(0, 0, 0) scale(1, 1)' }],
              opts
            )
          )
        }

        animsRef.current = anims
      },
      cancel: () => {
        for (const a of animsRef.current) {
          try {
            a.cancel()
          } catch {
            // Ignore already-finished animation cleanup errors
          }
        }
        animsRef.current = []
      },
    }
    return morphActions.registerParticipant(participant)
  }, [drawer, morphActions])

  // After the morph: drop the held offsets and scroll the lists back to them.
  React.useLayoutEffect(() => {
    if (morphing) return
    const saved = navScrollRef.current
    navScrollRef.current = null
    if (!saved) return
    for (const [el, top] of [
      [dom.current.mainNav, saved.main],
      [subNav(), saved.sub],
    ] as const) {
      if (!el) continue
      el.style.marginTop = ''
      el.scrollTop = top
    }
  }, [morphing])

  const rowIdleClass = cn(ROW_BASE, !morphing && 'transition-colors duration-100', ROW_IDLE)
  const rowActiveClass = cn(ROW_BASE, morphing ? 'text-on-nav-active' : ROW_ACTIVE)
  // Absolute-positioned label slot inside each pill so labels glide & fade without
  // pushing the collapsed 44px circle wider or flickering ellipsis mid-glide.
  const labelSlot = cn(
    'pointer-events-none absolute inset-y-0 left-[44px] z-10 flex items-center gap-2 whitespace-nowrap transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)]',
    drawer ? 'right-3.5' : 'w-[156px]',
    collapsed ? '-translate-x-2 opacity-0 duration-180' : 'translate-x-0 opacity-100 delay-[70ms] duration-[280ms]'
  )

  const ctx = React.useMemo<SidebarContextValue>(
    () => ({ collapsed, morphing, drawer, bloom, rowIdleClass, rowActiveClass, labelSlot, dom }),
    [collapsed, morphing, drawer, bloom, rowIdleClass, rowActiveClass, labelSlot]
  )

  return (
    <SidebarContext.Provider value={ctx}>
      <aside
        ref={(el) => {
          dom.current.aside = el
        }}
        className={cn(
          'hybrid-dark relative flex h-full shrink-0 flex-col text-on-surface select-none',
          drawer
            ? 'w-full overflow-hidden bg-surface-dim pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))]'
            : morphing
              ? 'z-30 w-[64px] overflow-visible bg-transparent'
              : cn('overflow-hidden bg-surface-dim [contain:layout_style]', collapsed ? 'w-[64px]' : 'w-[232px]')
        )}
      >
        <div
          className={cn(
            'relative z-10 flex h-full shrink-0 flex-col px-2.5 py-2.5',
            drawer ? 'w-full' : collapsed ? 'w-[64px]' : 'w-[232px]'
          )}
        >
          {children}
        </div>
      </aside>
    </SidebarContext.Provider>
  )
}

/* -------------------------------------------------------------------------- */
/* Body (brand, action, menus) and header parts                                */
/* -------------------------------------------------------------------------- */

/** The upper region (header, action, menus). One clip during the morph, so it costs no extra layers. */
function SidebarBody({ children }: { children: React.ReactNode }) {
  const { morphing, collapsed, dom } = useSidebarParts()
  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', morphing && 'overflow-hidden')} style={morphing ? { width: RAIL_INNER_W } : undefined}>
      <div
        ref={(el) => {
          dom.current.upperClip = el
        }}
        className={cn('flex min-h-0 flex-1 flex-col', morphing && 'overflow-hidden will-change-transform')}
        style={morphing ? { width: RAIL_INNER_W } : undefined}
      >
        <div
          ref={(el) => {
            dom.current.upperCounter = el
          }}
          className={cn('flex min-h-0 flex-1 flex-col', morphing && 'will-change-transform')}
          style={morphing ? { width: collapsed ? COLLAPSED_INNER_W : RAIL_INNER_W } : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

function SidebarHeader({ children }: { children: React.ReactNode }) {
  return <div className="relative mb-3 flex h-9 items-center">{children}</div>
}

export interface SidebarBrandProps {
  /** Accessible name, used while the rail is collapsed and the name is hidden. */
  label: string
  /** The mark kept visible in the collapsed rail. */
  mark: React.ReactNode
  onSelect?: () => void
  children: React.ReactNode
}

/** Mark stays anchored in the 44px rail slot; the name fades with the rail. */
function SidebarBrand({ label, mark, onSelect, children }: SidebarBrandProps) {
  const { collapsed } = useSidebarParts()
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={collapsed ? label : undefined}
      className="relative flex h-9 w-full cursor-pointer items-center overflow-hidden rounded-full text-left focus:outline-none"
    >
      <span className={ICON_SLOT}>{mark}</span>
      <span
        aria-hidden={collapsed || undefined}
        className={cn(
          'pointer-events-none absolute inset-y-0 left-[44px] flex items-center whitespace-nowrap type-display text-[13.5px] uppercase text-on-surface transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)]',
          collapsed ? '-translate-x-2 opacity-0 duration-180' : 'translate-x-0 opacity-100 delay-[60ms] duration-[280ms]'
        )}
      >
        {children}
      </span>
    </button>
  )
}

/** Dim part of a brand name, e.g. the slash in PROTOCOL/APDS. */
function SidebarBrandMuted({ children }: { children: React.ReactNode }) {
  return <span className="text-on-surface-muted">{children}</span>
}

/** Close button for the drawer header. Inside `AppShell.Drawer` it closes the drawer by default. */
function SidebarClose({ onClose, label = 'Close navigation' }: { onClose?: () => void; label?: string }) {
  const shell = useOptionalAppShellActions()
  const close = onClose ?? shell?.closeDrawer
  return (
    <Tooltip content={label} side="right">
      <button
        type="button"
        onClick={close}
        aria-label={label}
        className="relative z-10 ml-auto mr-1 inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface"
      >
        <Icon name="close" size={19} />
      </button>
    </Tooltip>
  )
}

export interface SidebarActionProps {
  icon: string
  onSelect: () => void
  /** Tooltip; defaults to the label. */
  tooltip?: string
  children: string
}

/** Primary pill (e.g. "Create prompt"); telescopes with the rail during the morph. */
function SidebarAction({ icon, onSelect, tooltip, children }: SidebarActionProps) {
  const { collapsed, morphing } = useSidebarParts()
  return (
    <div className="mb-3">
      <Tooltip content={tooltip ?? children} side="right">
        <button
          type="button"
          onClick={onSelect}
          aria-label={collapsed ? children : undefined}
          className={cn(
            'group relative flex h-10 w-full cursor-pointer items-center whitespace-nowrap rounded-full text-[13.5px] font-medium text-on-primary-container',
            morphing ? 'overflow-visible' : 'overflow-hidden'
          )}
        >
          {morphing ? (
            <TelescopingPillPlate plateClass={CTA_PLATE} />
          ) : (
            <span
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute inset-0 z-0 rounded-full transition-colors duration-100 group-hover:bg-primary-container-hover',
                CTA_PLATE
              )}
            />
          )}
          <span className={ICON_SLOT}>
            <Icon name={icon} size={20} />
          </span>
          <span
            aria-hidden={collapsed || undefined}
            className={cn(
              'pointer-events-none absolute inset-y-0 left-[44px] z-10 flex w-[152px] items-center whitespace-nowrap transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)]',
              collapsed ? '-translate-x-2 opacity-0 duration-180' : 'translate-x-0 opacity-100 delay-[60ms] duration-[280ms]'
            )}
          >
            {children}
          </span>
        </button>
      </Tooltip>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Menus: main menu ⇄ drill-down sub-menus                                     */
/* -------------------------------------------------------------------------- */

interface MenusContextValue {
  menuOpen: boolean
  shownMenuId: string | null
  registerSubNav: (id: string, el: HTMLElement | null) => void
  registerMainNav: (el: HTMLElement | null) => void
  /** Called by a sub-item before it changes selection, so the active plate can glide (FLIP). */
  captureActivePlate: () => void
  navScrollClass: string | undefined
}

const MenusContext = React.createContext<MenusContextValue | null>(null)

function useMenus() {
  const ctx = React.useContext(MenusContext)
  if (!ctx) throw new Error('Sidebar menus must be rendered inside <Sidebar.Menus>.')
  return ctx
}

export interface SidebarMenusProps {
  /** Id of the open `Sidebar.SubMenu`, or null to show the main menu. */
  openMenu: string | null
  children: React.ReactNode
}

/**
 * Stack of the main menu and its sub-menus. Opening one slides the main menu
 * out and the sub-menu in as one interruptible GPU glide; every sub-menu stays
 * mounted (inert, off-canvas) so even the first open glides an existing layer.
 */
function SidebarMenus({ openMenu, children }: SidebarMenusProps) {
  const { morphing, dom } = useSidebarParts()
  const menuOpen = openMenu !== null
  // While closing, keep sliding out the sub-menu that was open.
  const lastMenuRef = React.useRef<string | null>(openMenu)
  if (openMenu) lastMenuRef.current = openMenu
  const shownMenuId = lastMenuRef.current
  dom.current.shownMenuId = shownMenuId
  dom.current.menuOpen = menuOpen

  // Unified, interruptible GPU-compositor WAAPI slide for Main nav ⇄ Submenu nav.
  const prevMenuOpenRef = React.useRef(menuOpen)
  const menuSlideRef = React.useRef<{
    dir: 'open' | 'close'
    mainFromX: number
    mainFromOp: number
    subFromX: number
    subFromOp: number
    mainAnim: Animation | null
    subAnim: Animation | null
  } | null>(null)

  React.useLayoutEffect(() => {
    const prevOpen = prevMenuOpenRef.current
    prevMenuOpenRef.current = menuOpen
    if (prevOpen === menuOpen) return

    const mainEl = dom.current.mainNav
    const subEl = shownMenuId ? (dom.current.subNavs.get(shownMenuId) ?? null) : null
    const prev = menuSlideRef.current

    // Compute live interpolated start state directly from WAAPI progress (ZERO layout/style flush!).
    let mainStartX = prevOpen ? -32 : 0
    let mainStartOp = prevOpen ? 0 : 1
    let subStartX = prevOpen ? 0 : 100
    let subStartOp = prevOpen ? 1 : 0

    if (prev) {
      const pRaw = prev.subAnim?.effect?.getComputedTiming().progress ?? prev.mainAnim?.effect?.getComputedTiming().progress
      const p = typeof pRaw === 'number' ? pRaw : 1
      const prevMainTargetX = prev.dir === 'open' ? -32 : 0
      const prevMainTargetOp = prev.dir === 'open' ? 0 : 1
      const prevSubTargetX = prev.dir === 'open' ? 0 : 100
      const prevSubTargetOp = prev.dir === 'open' ? 1 : 0
      mainStartX = prev.mainFromX + (prevMainTargetX - prev.mainFromX) * p
      mainStartOp = prev.mainFromOp + (prevMainTargetOp - prev.mainFromOp) * p
      subStartX = prev.subFromX + (prevSubTargetX - prev.subFromX) * p
      subStartOp = prev.subFromOp + (prevSubTargetOp - prev.subFromOp) * p
      try {
        prev.mainAnim?.cancel()
      } catch {
        /* ignore */
      }
      try {
        prev.subAnim?.cancel()
      } catch {
        /* ignore */
      }
      menuSlideRef.current = null
    }

    if (prefersReducedMotion()) return

    const dir: 'open' | 'close' = menuOpen ? 'open' : 'close'
    const mainEndX = menuOpen ? -32 : 0
    const mainEndOp = menuOpen ? 0 : 1
    const subEndX = menuOpen ? 0 : 100
    const subEndOp = menuOpen ? 1 : 0
    const opts: KeyframeAnimationOptions = { duration: 320, easing: MORPH_EASE, fill: 'both' }

    const mainAnim =
      mainEl && typeof mainEl.animate === 'function'
        ? mainEl.animate(
            [
              { transform: `translate3d(${mainStartX}%, 0, 0)`, opacity: mainStartOp },
              { transform: `translate3d(${mainEndX}%, 0, 0)`, opacity: mainEndOp },
            ],
            opts
          )
        : null
    const subAnim =
      subEl && typeof subEl.animate === 'function'
        ? subEl.animate(
            [
              { transform: `translate3d(${subStartX}%, 0, 0)`, opacity: subStartOp },
              { transform: `translate3d(${subEndX}%, 0, 0)`, opacity: subEndOp },
            ],
            opts
          )
        : null

    const record = { dir, mainFromX: mainStartX, mainFromOp: mainStartOp, subFromX: subStartX, subFromOp: subStartOp, mainAnim, subAnim }
    menuSlideRef.current = record
    const primary = subAnim ?? mainAnim
    if (primary) {
      primary.onfinish = () => {
        if (menuSlideRef.current !== record) return
        menuSlideRef.current = null
        try {
          mainAnim?.cancel()
        } catch {
          /* ignore */
        }
        try {
          subAnim?.cancel()
        } catch {
          /* ignore */
        }
      }
    }
  }, [menuOpen, shownMenuId, dom])

  React.useEffect(
    () => () => {
      const cur = menuSlideRef.current
      if (!cur) return
      try {
        cur.mainAnim?.cancel()
      } catch {
        /* ignore */
      }
      try {
        cur.subAnim?.cancel()
      } catch {
        /* ignore */
      }
      menuSlideRef.current = null
    },
    []
  )

  // Vertical FLIP for the active sub-item plate: the old position is captured in the click
  // handler, so opening/closing a sub-menu never forces a layout flush.
  const pendingFlipRef = React.useRef<{ menuId: string; top: number } | null>(null)
  const captureActivePlate = React.useCallback(() => {
    const id = dom.current.shownMenuId
    const nav = id ? dom.current.subNavs.get(id) : undefined
    if (!id || !nav || morphing) return
    const plate = nav.querySelector<HTMLElement>('[data-submenu-active-plate]')
    if (!plate) return
    pendingFlipRef.current = { menuId: id, top: plate.getBoundingClientRect().top - nav.getBoundingClientRect().top }
  }, [dom, morphing])

  React.useLayoutEffect(() => {
    const pending = pendingFlipRef.current
    pendingFlipRef.current = null
    if (!pending || !menuOpen || morphing || pending.menuId !== shownMenuId || prefersReducedMotion()) return
    const nav = dom.current.subNavs.get(pending.menuId)
    const plate = nav?.querySelector<HTMLElement>('[data-submenu-active-plate]')
    if (!nav || !plate || typeof plate.animate !== 'function') return
    const dy = pending.top - (plate.getBoundingClientRect().top - nav.getBoundingClientRect().top)
    if (Math.abs(dy) >= 1) {
      plate.animate([{ transform: `translate3d(0, ${dy}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }], {
        duration: 240,
        easing: MORPH_EASE,
      })
    }
  })

  const registerSubNav = React.useCallback(
    (id: string, el: HTMLElement | null) => {
      if (el) dom.current.subNavs.set(id, el)
      else dom.current.subNavs.delete(id)
    },
    [dom]
  )
  const registerMainNav = React.useCallback(
    (el: HTMLElement | null) => {
      dom.current.mainNav = el
    },
    [dom]
  )

  const ctx = React.useMemo<MenusContextValue>(
    () => ({
      menuOpen,
      shownMenuId,
      registerSubNav,
      registerMainNav,
      captureActivePlate,
      navScrollClass: morphing ? undefined : 'nav-scroll -mx-2.5 px-2.5',
    }),
    [menuOpen, shownMenuId, registerSubNav, registerMainNav, captureActivePlate, morphing]
  )

  return (
    <MenusContext.Provider value={ctx}>
      <div
        className={cn(
          'relative -mx-2.5 grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] px-2.5',
          morphing ? 'overflow-x-visible overflow-y-clip' : 'overflow-hidden'
        )}
      >
        {children}
      </div>
    </MenusContext.Provider>
  )
}

const NAV_LIST = 'flex min-h-0 min-w-0 flex-col gap-0.5 [contain:layout_style] will-change-[transform,opacity] [grid-area:1/1]'

/** The main menu: visible unless a sub-menu is open. */
function SidebarMenu({ label, children }: { label: string; children: React.ReactNode }) {
  const { menuOpen, registerMainNav, navScrollClass } = useMenus()
  return (
    <nav
      ref={registerMainNav}
      aria-label={label}
      inert={menuOpen}
      className={cn(
        NAV_LIST,
        navScrollClass,
        menuOpen ? 'pointer-events-none -translate-x-[32%] opacity-0' : 'translate-x-0 opacity-100'
      )}
    >
      {children}
    </nav>
  )
}

export interface SidebarSubMenuProps {
  id: string
  label: string
  children: React.ReactNode
}

/** A drill-down menu, shown while `Sidebar.Menus openMenu` equals its `id`. */
function SidebarSubMenu({ id, label, children }: SidebarSubMenuProps) {
  const { menuOpen, shownMenuId, registerSubNav, navScrollClass } = useMenus()
  const open = menuOpen && shownMenuId === id
  const ref = React.useCallback((el: HTMLElement | null) => registerSubNav(id, el), [id, registerSubNav])
  return (
    <nav
      ref={ref}
      aria-label={label}
      inert={!open}
      className={cn(
        NAV_LIST,
        navScrollClass,
        open ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-full opacity-0'
      )}
    >
      {children}
    </nav>
  )
}

/* -------------------------------------------------------------------------- */
/* Rows                                                                        */
/* -------------------------------------------------------------------------- */

const ItemActiveContext = React.createContext(false)

export interface SidebarItemProps {
  /** Material Symbols name (filled while active), or a custom icon node. */
  icon: string | React.ReactNode
  /** Row text; also the collapsed-rail tooltip and accessible name. */
  label: string
  active?: boolean
  onSelect: () => void
  /** A tooltip shown in every state (otherwise the label shows only in the collapsed rail). */
  tooltip?: string
  /** `sm`: denser rows for long lists (history, recents). */
  size?: 'md' | 'sm'
  /** Trailing parts: `Sidebar.Badge`, `Sidebar.Count`, `Sidebar.Dot`, `NotifyDot`, `Sidebar.Chevron`. */
  children?: React.ReactNode
}

function RowIcon({ icon, active, size }: { icon: string | React.ReactNode; active: boolean; size: number }) {
  if (typeof icon !== 'string') return <>{icon}</>
  return <Icon name={icon} size={size} filled={active} className={active ? 'text-nav-active-icon' : undefined} />
}

function SidebarItem({ icon, label, active = false, onSelect, tooltip, size = 'md', children }: SidebarItemProps) {
  const { collapsed, morphing, rowIdleClass, rowActiveClass, labelSlot } = useSidebarParts()
  const row = (
    <button
      type="button"
      onClick={onSelect}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? 'page' : undefined}
      className={cn(active ? rowActiveClass : rowIdleClass, morphing ? 'overflow-visible' : 'overflow-hidden')}
    >
      {morphing && active && <TelescopingPillPlate plateClass={ROW_ACTIVE_PLATE} />}
      <span className={ICON_SLOT}>
        <RowIcon icon={icon} active={active} size={size === 'sm' ? 18 : 19} />
      </span>
      <span aria-hidden={collapsed || undefined} className={labelSlot}>
        <span className={cn('flex-1 truncate text-left', size === 'sm' && 'text-[13px]')}>{label}</span>
        <ItemActiveContext.Provider value={active}>{children}</ItemActiveContext.Provider>
      </span>
    </button>
  )
  return tooltip ? (
    <Tooltip content={tooltip} side="right">
      {row}
    </Tooltip>
  ) : (
    <RailTooltip label={label}>{row}</RailTooltip>
  )
}

/** A sub-menu row. Its active plate glides between rows when the selection changes. */
export interface SidebarSubItemProps {
  icon: string | React.ReactNode
  label: string
  active?: boolean
  onSelect: () => void
  /** Trailing parts, e.g. `Sidebar.Count`. */
  children?: React.ReactNode
}

function SidebarSubItem({ icon, label, active = false, onSelect, children }: SidebarSubItemProps) {
  const { collapsed, morphing, rowIdleClass, labelSlot } = useSidebarParts()
  const { captureActivePlate } = useMenus()
  return (
    <RailTooltip label={label}>
      <button
        type="button"
        onClick={() => {
          captureActivePlate()
          onSelect()
        }}
        aria-label={collapsed ? label : undefined}
        aria-current={active ? 'true' : undefined}
        className={cn(active ? cn(ROW_BASE, 'text-on-nav-active') : rowIdleClass, 'overflow-visible')}
      >
        {active &&
          (morphing ? (
            <TelescopingPillPlate plateClass={ROW_ACTIVE_PLATE} />
          ) : (
            <span aria-hidden="true" data-submenu-active-plate="" className="pointer-events-none absolute inset-0 z-0 will-change-transform">
              <span className={cn('block h-full w-full rounded-full', ROW_ACTIVE_PLATE)} />
            </span>
          ))}
        <span className={ICON_SLOT}>
          <RowIcon icon={icon} active={active} size={18} />
        </span>
        <span aria-hidden={collapsed || undefined} className={labelSlot}>
          <span className="flex-1 truncate text-left">{label}</span>
          <ItemActiveContext.Provider value={active}>{children}</ItemActiveContext.Provider>
        </span>
      </button>
    </RailTooltip>
  )
}

/** Back row at the top of a sub-menu. */
function SidebarBack({ onSelect, children }: { onSelect: () => void; children: string }) {
  const { collapsed, morphing, rowIdleClass, labelSlot } = useSidebarParts()
  return (
    <RailTooltip label="Back to main menu">
      <button
        type="button"
        onClick={onSelect}
        aria-label={collapsed ? 'Back to main menu' : undefined}
        className={cn(rowIdleClass, 'mb-1', morphing ? 'overflow-visible' : 'overflow-hidden')}
      >
        <span className={ICON_SLOT}>
          <Icon name="arrow_back" size={19} />
        </span>
        <span aria-hidden={collapsed || undefined} className={labelSlot}>
          <span className="flex-1 truncate text-left text-[14px] text-on-surface">{children}</span>
        </span>
      </button>
    </RailTooltip>
  )
}

/** Hairline between groups; scales with the rail during the morph. */
function SidebarSeparator() {
  const { morphing } = useSidebarParts()
  return (
    <div
      data-morph-divider={morphing ? '' : undefined}
      className={cn('my-2.5 h-px shrink-0 origin-left bg-outline-variant/70', morphing && 'will-change-transform')}
    />
  )
}

/** Group heading. Fades in the collapsed rail but keeps its height, so collapsing never shifts rows. */
function SidebarLabel({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebarParts()
  return (
    <span
      aria-hidden={collapsed || undefined}
      className={cn(
        'shrink-0 overflow-hidden whitespace-nowrap px-3.5 pb-1 pt-3 type-label text-on-surface-muted transition-opacity duration-180',
        collapsed ? 'opacity-0' : 'opacity-100'
      )}
    >
      {children}
    </span>
  )
}

/** Pill after a row label ("63", "Live"); solid on the active plate. */
function SidebarBadge({ children }: { children: React.ReactNode }) {
  const active = React.useContext(ItemActiveContext)
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-[10px] font-medium',
        active ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'
      )}
    >
      {children}
    </span>
  )
}

/** Tabular count after a sub-item label. */
function SidebarCount({ children }: { children: React.ReactNode }) {
  const active = React.useContext(ItemActiveContext)
  return (
    <span className={cn('font-mono text-[11px] tabular-nums', active ? 'text-on-nav-active/70' : 'text-on-surface-muted')}>
      {children}
    </span>
  )
}

/** Small status dot (e.g. "live API connected"). */
function SidebarDot({ label }: { label: string }) {
  return <span className="h-2 w-2 rounded-full bg-tertiary" title={label} />
}

/** Marks a row that opens a sub-menu. */
function SidebarChevron() {
  const active = React.useContext(ItemActiveContext)
  return <Icon name="chevron_right" size={16} className={cn('-mr-1', active ? 'text-on-nav-active/80' : 'text-on-surface-muted')} />
}

/* -------------------------------------------------------------------------- */
/* Footer deck                                                                 */
/* -------------------------------------------------------------------------- */

/** Bottom card. Its four-quadrant plate morphs with the rail; its icons FLIP between layouts. */
function SidebarFooter({ children }: { children: React.ReactNode }) {
  const { morphing, collapsed, dom } = useSidebarParts()
  const set = <K extends keyof SidebarDom>(key: K) => (el: SidebarDom[K]) => {
    dom.current[key] = el
  }
  return (
    <div className="mt-auto pt-2">
      <div
        ref={set('bottomCard')}
        className={cn(
          'relative flex w-full flex-col justify-end gap-0.5 rounded-2xl',
          morphing ? 'bg-transparent ring-0' : 'bg-surface-container/70 ring-1 ring-outline-variant/70',
          collapsed ? 'p-1' : 'p-1.5'
        )}
      >
        {/* Morph-only 4-quadrant non-overlapping GPU rounded deck (fixed H=280px -> zero layout mutation!) */}
        {morphing && (
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-px -left-px z-0" style={{ width: CARD_PLATE_W, height: CARD_PLATE_H }}>
            {/* Bottom-Left (static) */}
            <div className="absolute bottom-0 left-0 overflow-hidden" style={{ width: CARD_CUT, height: CARD_CUT }}>
              <div className="sidebar-card-surface absolute bottom-0 left-0" style={{ width: CARD_PLATE_W, height: CARD_PLATE_H }} />
            </div>
            {/* Bottom-Right (slides horizontally -δX) */}
            <div className="absolute bottom-0 overflow-hidden" style={{ left: CARD_CUT, width: CARD_PLATE_W - CARD_CUT, height: CARD_CUT }}>
              <div
                ref={set('cardBr')}
                className="sidebar-card-surface absolute bottom-0 will-change-transform"
                style={{ left: -CARD_CUT, width: CARD_PLATE_W, height: CARD_PLATE_H }}
              />
            </div>
            {/* Top-Left (slides vertically +δY) */}
            <div className="absolute top-0 left-0 overflow-hidden" style={{ width: CARD_CUT, bottom: CARD_CUT }}>
              <div
                ref={set('cardTl')}
                className="sidebar-card-surface absolute top-0 left-0 will-change-transform"
                style={{ width: CARD_PLATE_W, height: CARD_PLATE_H }}
              />
            </div>
            {/* Top-Right (slides -δX, +δY) */}
            <div className="absolute top-0 overflow-hidden" style={{ left: CARD_CUT, width: CARD_PLATE_W - CARD_CUT, bottom: CARD_CUT }}>
              <div
                ref={set('cardTr')}
                className="sidebar-card-surface absolute top-0 will-change-transform"
                style={{ left: -CARD_CUT, width: CARD_PLATE_W, height: CARD_PLATE_H }}
              />
            </div>
          </div>
        )}

        {/* Inner deck items: horizontal-only clip on expand so wide tracks never poke out while vertical FLIPs stay unclipped */}
        <div className={cn('relative z-10 flex w-full flex-col justify-end gap-0.5', morphing && !collapsed && 'overflow-x-clip overflow-y-visible')}>
          <div
            ref={set('deckClip')}
            className={cn('flex w-full flex-col justify-end gap-0.5', morphing && !collapsed && 'overflow-x-clip overflow-y-visible will-change-transform')}
          >
            <div ref={set('deckCounter')} className={cn('flex w-full flex-col justify-end gap-0.5', morphing && !collapsed && 'will-change-transform')}>
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Decoration shown only in the expanded footer (e.g. a HUD rail); blooms in on expand. */
function SidebarFooterDecor({ children }: { children: React.ReactNode }) {
  const { collapsed, bloom } = useSidebarParts()
  if (collapsed) return null
  return <div className={cn('overflow-hidden', bloom)}>{children}</div>
}

/** Theme switch: segmented when expanded, a single cycle button in the rail. Reads ThemeProvider. */
function SidebarThemeSwitch() {
  const { collapsed, rowIdleClass, bloom } = useSidebarParts()
  const { theme } = useTheme()
  const { setTheme } = useThemeActions()
  if (collapsed) {
    return (
      <Tooltip content={`Theme: ${THEME_LABELS[theme]} (click to switch)`} side="right">
        <button
          type="button"
          onClick={() => setTheme(nextThemeMode(theme))}
          aria-label={`Switch theme, current ${THEME_LABELS[theme]}`}
          className={cn(rowIdleClass, 'overflow-visible px-0')}
        >
          <span className={DECK_ICON_SLOT}>
            <span data-flip="theme-icon" className="inline-flex items-center justify-center">
              <Icon name={THEME_ICONS[theme]} size={18} />
            </span>
          </span>
        </button>
      </Tooltip>
    )
  }
  return (
    <div role="radiogroup" aria-label="Theme mode" className="mb-1 grid grid-cols-3 rounded-full bg-surface-dim/80 p-0.5 ring-1 ring-outline-variant/60">
      {THEME_OPTIONS.map((opt) => {
        const selected = opt.mode === theme
        return (
          <button
            key={opt.mode}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(opt.mode)}
            className={cn(
              'inline-flex h-7 cursor-pointer items-center justify-center gap-1 rounded-full text-[11.5px] font-medium transition-colors duration-100',
              selected ? 'bg-surface-container-highest text-on-surface shadow-xs' : 'text-on-surface-muted hover:text-on-surface'
            )}
          >
            <span data-flip={selected ? 'theme-icon' : undefined} className="inline-flex items-center justify-center">
              <Icon name={THEME_ICONS[opt.mode]} size={14} className={selected ? 'text-primary-ink' : undefined} />
            </span>
            <span className={bloom}>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export interface SidebarFooterLinkProps {
  href: string
  icon: string
  /** Shared-element id so the icon glides between the rail and expanded layouts. */
  flipId?: string
  tooltip?: string
  children: string
}

function SidebarFooterLink({ href, icon, flipId, tooltip, children }: SidebarFooterLinkProps) {
  const { collapsed, rowIdleClass, bloom } = useSidebarParts()
  return (
    <Tooltip content={tooltip ?? children} side="right">
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={collapsed ? children : undefined}
        className={cn(rowIdleClass, 'overflow-visible px-0 text-[13px]')}
      >
        <span className={DECK_ICON_SLOT}>
          <span data-flip={flipId ?? `link-${icon}`} className="inline-flex shrink-0 items-center justify-center">
            <Icon name={icon} size={18} />
          </span>
        </span>
        {!collapsed && <span className={cn('truncate pr-2.5', bloom)}>{children}</span>}
      </a>
    </Tooltip>
  )
}

export interface SidebarProfileProps {
  name: string
  role: string
  /** Avatar at the given pixel size (28 in the rail, 30 expanded). */
  avatar: (size: number) => React.ReactNode
  onOpenSettings: () => void
}

/** Signed-in user row with a settings button; collapses to stacked icons in the rail. */
function SidebarProfile({ name, role, avatar, onOpenSettings }: SidebarProfileProps) {
  const { collapsed, rowIdleClass, bloom } = useSidebarParts()
  if (collapsed) {
    return (
      <>
        <Tooltip content="Settings" side="right">
          <button type="button" onClick={onOpenSettings} aria-label="Settings" className={cn(rowIdleClass, 'overflow-visible px-0')}>
            <span className={DECK_ICON_SLOT}>
              <span data-flip="settings-gear" className="inline-flex items-center justify-center">
                <Icon name="settings" size={19} />
              </span>
            </span>
          </button>
        </Tooltip>
        <div className="mx-1 my-1 h-px bg-outline-variant/70" />
        <Tooltip content={`${name} · Settings`} side="right">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={`${name}, open settings`}
            className="inline-flex h-(--nav-row-h) w-full cursor-pointer items-center overflow-visible rounded-full hover:bg-surface-container-high"
          >
            <span className={DECK_ICON_SLOT}>
              <span data-flip="profile-avatar" className="inline-flex items-center justify-center">
                {avatar(28)}
              </span>
            </span>
          </button>
        </Tooltip>
      </>
    )
  }
  return (
    <>
      <div className="mx-1 my-1 h-px bg-outline-variant/70" />
      <div className="flex items-center gap-1.5">
        <span className={DECK_ICON_SLOT}>
          <span data-flip="profile-avatar" className="inline-flex shrink-0 items-center justify-center">
            {avatar(30)}
          </span>
        </span>
        <span className={cn('flex min-w-0 flex-1 flex-col leading-tight', bloom)}>
          <span className="truncate text-[13px] font-semibold text-on-surface">{name}</span>
          <span className="truncate text-[11.5px] text-on-surface-muted">{role}</span>
        </span>
        <Tooltip content="Settings" side="right">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="inline-flex h-(--nav-row-h) w-(--nav-row-h) shrink-0 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface"
          >
            <span data-flip="settings-gear" className="inline-flex items-center justify-center">
              <Icon name="settings" size={19} />
            </span>
          </button>
        </Tooltip>
      </div>
    </>
  )
}

/**
 * Workspace-header sidebar collapse/expand button (shadcn/ui docs & Apple Split
 * View pattern): sits inline with the view title + subtle vertical divider,
 * with a generous 36px desktop / 40px touch target. Reads toggle state from
 * context so toggling never re-renders memoized workspace views.
 */
export const SidebarTrigger = React.memo(function SidebarTrigger() {
  const collapsed = useOptionalAppShell(selectCollapsed, false)
  const { toggleCollapsed: toggle } = useOptionalAppShellActions() ?? {}
  if (!toggle) return null
  return (
    <span className="hidden sm:inline-flex items-center gap-2 -ml-1.5 shrink-0">
      <Tooltip content={collapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'} side="bottom">
        <button
          type="button"
          onClick={toggle}
          aria-label="Toggle sidebar"
          aria-expanded={!collapsed}
          className="inline-flex h-[36px] w-[36px] [@media(pointer:coarse)]:h-[40px] [@media(pointer:coarse)]:w-[40px] cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
        >
          <Icon name={collapsed ? 'dock_to_right' : 'dock_to_left'} size={19} />
        </button>
      </Tooltip>
      <span aria-hidden="true" className="h-4 w-px bg-outline-variant" />
    </span>
  )
})

export const Sidebar = {
  Root: SidebarRoot,
  Body: SidebarBody,
  Header: SidebarHeader,
  Brand: SidebarBrand,
  BrandMuted: SidebarBrandMuted,
  Close: SidebarClose,
  Action: SidebarAction,
  Menus: SidebarMenus,
  Menu: SidebarMenu,
  SubMenu: SidebarSubMenu,
  Item: SidebarItem,
  SubItem: SidebarSubItem,
  Back: SidebarBack,
  Separator: SidebarSeparator,
  Label: SidebarLabel,
  Badge: SidebarBadge,
  Count: SidebarCount,
  Dot: SidebarDot,
  Chevron: SidebarChevron,
  Footer: SidebarFooter,
  FooterDecor: SidebarFooterDecor,
  ThemeSwitch: SidebarThemeSwitch,
  FooterLink: SidebarFooterLink,
  Profile: SidebarProfile,
}

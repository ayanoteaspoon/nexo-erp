import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

/**
 * Progressive, never-evicting catalog preloader:
 *
 *  - Above-the-fold cards on first commit → mount synchronously so first paint
 *    commits immediately (~20ms) without waiting on off-screen lazy chunks.
 *  - On user scroll → anything within 1200px of the viewport mounts immediately
 *    (no fling-blocking, no blank skeletons while scrolling fast).
 *  - After a short grace period so above-the-fold Suspense resolves cleanly →
 *    an idle drainer mounts the remaining cards one per idle slice until the
 *    entire catalog is warm. Uses independent updates (not entangled transitions)
 *    so off-screen lazy chunks never delay visible Suspense boundaries.
 *  - Never evicts mounted cards; CSS `content-visibility: auto` on `.catalog-card`
 *    skips off-screen layout/paint while preserving real heights.
 */

interface Registry {
  root: Element
  approach: IntersectionObserver
  entries: Map<Element, () => void>
  scrolled: boolean
  onScroll: () => void
}

const registries = new WeakMap<Element, Registry>()
const mountedIds = new Set<string>()

const idleQueue = new Set<() => void>()
let idleScheduled = false
let idleWarmupStarted = false
let idleWarmupTimer: number | null = null

const IDLE_GRACE_MS = 380

/** Clear per-visit mounted cache when ComponentCatalogView unmounts so returning
 *  to UI Catalog mounts only above-the-fold cards synchronously (~4ms instead of
 *  a 550ms 37-card commit) and refills the rest after the sidebar slide settles. */
export function resetDeferredMounts() {
  mountedIds.clear()
  idleQueue.clear()
  idleScheduled = false
  idleWarmupStarted = false
  if (idleWarmupTimer !== null) {
    window.clearTimeout(idleWarmupTimer)
    idleWarmupTimer = null
  }
}

function runIdleSlice() {
  idleScheduled = false
  if (idleQueue.size === 0) return

  const next = idleQueue.values().next()
  if (next.done) return
  const fn = next.value
  idleQueue.delete(fn)
  fn()

  if (idleQueue.size > 0) scheduleIdleDrain()
}

function scheduleIdleDrain() {
  if (idleScheduled || idleQueue.size === 0) return
  if (!idleWarmupStarted) {
    if (idleWarmupTimer === null && typeof window !== 'undefined') {
      idleWarmupTimer = window.setTimeout(() => {
        idleWarmupTimer = null
        idleWarmupStarted = true
        scheduleIdleDrain()
      }, IDLE_GRACE_MS)
    }
    return
  }
  idleScheduled = true
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(runIdleSlice, { timeout: 120 })
  } else {
    setTimeout(runIdleSlice, 16)
  }
}

function registryFor(root: Element): Registry {
  let reg = registries.get(root)
  if (!reg) {
    const entries = new Map<Element, () => void>()
    const approach = new IntersectionObserver(
      (list) => {
        if (!reg!.scrolled) return
        for (const e of list) {
          if (!e.isIntersecting) continue
          const mount = entries.get(e.target)
          if (mount) {
            entries.delete(e.target)
            approach.unobserve(e.target)
            mount()
          }
        }
      },
      { root, rootMargin: '1200px 0px' }
    )
    const onScroll = () => {
      if (!reg || reg.scrolled) return
      if (root.scrollTop > 0) {
        reg.scrolled = true
        // Re-check any elements already inside the 1200px lookahead band.
        const r = root.getBoundingClientRect()
        for (const [el, mount] of Array.from(entries.entries())) {
          const b = el.getBoundingClientRect()
          if (b.bottom >= r.top - 1200 && b.top <= r.bottom + 1200) {
            entries.delete(el)
            approach.unobserve(el)
            mount()
          }
        }
      }
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    reg = { root, approach, entries, scrolled: root.scrollTop > 0, onScroll }
    registries.set(root, reg)
  }
  return reg
}

function isInViewport(root: Element, el: Element): boolean {
  const r = root.getBoundingClientRect()
  const b = el.getBoundingClientRect()
  return b.bottom >= r.top && b.top < r.bottom + 120
}

export function useViewportWindow(
  ref: RefObject<HTMLElement | null>,
  id: string,
  defaultMinHeight = 220
): { active: boolean; minHeight: number } {
  const [active, setActive] = useState(() => mountedIds.has(id))
  const activeRef = useRef(active)
  activeRef.current = active

  useLayoutEffect(() => {
    if (activeRef.current) return
    const el = ref.current
    const root = el?.closest('[data-deferred-root]')
    if (!el || !root || typeof IntersectionObserver === 'undefined') {
      mountedIds.add(id)
      activeRef.current = true
      setActive(true)
      return
    }
    if (isInViewport(root, el)) {
      mountedIds.add(id)
      activeRef.current = true
      setActive(true)
      return
    }

    const reg = registryFor(root)
    let queuedFn: (() => void) | null = null

    const mountNow = () => {
      if (queuedFn) {
        idleQueue.delete(queuedFn)
        queuedFn = null
      }
      reg.entries.delete(el)
      reg.approach.unobserve(el)
      if (activeRef.current) return
      mountedIds.add(id)
      activeRef.current = true
      setActive(true)
    }

    queuedFn = mountNow
    reg.entries.set(el, mountNow)
    reg.approach.observe(el)
    idleQueue.add(queuedFn)
    scheduleIdleDrain()

    return () => {
      if (queuedFn) {
        idleQueue.delete(queuedFn)
        queuedFn = null
      }
      reg.entries.delete(el)
      reg.approach.unobserve(el)
    }
  }, [id, ref])

  return { active, minHeight: defaultMinHeight }
}

/** Backwards-compatible wrapper for progressive background mounting. */
export function DeferredMount({
  children,
  minHeight = 160,
  id = 'deferred',
}: {
  children: ReactNode
  minHeight?: number
  id?: string
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const { active, minHeight: h } = useViewportWindow(ref, id, minHeight)
  return (
    <div ref={ref} style={active ? undefined : { minHeight: h }}>
      {active ? children : null}
    </div>
  )
}

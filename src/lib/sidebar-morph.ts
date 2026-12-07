import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

export const SIDEBAR_EXPANDED_W = 232
export const SIDEBAR_COLLAPSED_W = 64
export const SIDEBAR_DELTA_W = SIDEBAR_EXPANDED_W - SIDEBAR_COLLAPSED_W // 168px
export const MORPH_MS = 380
export const MORPH_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

export type MorphDirection = 'collapsing' | 'expanding'

export interface SidebarMorphState {
  dir: MorphDirection
  seq: number
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** In-memory flag checked by ECharts ResizeObserver without touching <html> attributes (zero full-doc restyle). */
let morphActiveFlag = false
export function isSidebarMorphing(): boolean {
  return morphActiveFlag
}

export interface MorphParticipant {
  /** Called synchronously right BEFORE React commits the next collapsed state. */
  capture: () => void
  /** Phase 1 of useLayoutEffect: read final DOM geometry (all participants read before any writes). */
  read: (morph: SidebarMorphState) => void
  /** Phase 2 of useLayoutEffect: launch GPU WAAPI animations. May return a primary Animation to drive finish. */
  write: (morph: SidebarMorphState) => Animation | void
  /** Cancel any active WAAPI animations and clean up transient inline styles. */
  cancel: () => void
}

interface SidebarMorphActionsValue {
  triggerToggle: (nextCollapsed: boolean) => void
  cancelMorph: () => void
  getLiveEdgeOffset: () => number | null
  registerEdgeOffsetReader: (reader: (() => number | null) | null) => void
  registerParticipant: (p: MorphParticipant) => () => void
}

const SidebarMorphStateContext = createContext<SidebarMorphState | null>(null)
const SidebarMorphActionsContext = createContext<SidebarMorphActionsValue | null>(null)

/**
 * Isolated morph state provider: `morph` state changes (start & 380ms settle) ONLY
 * re-render subscribers of `useSidebarMorphState()` (`Sidebar` and `WorkspaceSheet`),
 * never `App`, `ComponentCatalogView`, or `ChatWorkbenchView`.
 */
export function SidebarMorphProvider({ children }: { children: ReactNode }) {
  const [morph, setMorph] = useState<SidebarMorphState | null>(null)
  const seqRef = useRef(0)
  const fallbackTimerRef = useRef<number | null>(null)
  const participantsRef = useRef(new Set<MorphParticipant>())
  const edgeReaderRef = useRef<(() => number | null) | null>(null)

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current)
      fallbackTimerRef.current = null
    }
  }, [])

  const finishMorph = useCallback(
    (seq: number) => {
      if (seq !== seqRef.current) return
      clearFallbackTimer()
      morphActiveFlag = false
      setMorph(null)
    },
    [clearFallbackTimer]
  )

  const cancelMorph = useCallback(() => {
    seqRef.current += 1
    clearFallbackTimer()
    morphActiveFlag = false
    participantsRef.current.forEach((p) => p.cancel())
    setMorph(null)
  }, [clearFallbackTimer])

  const triggerToggle = useCallback(
    (nextCollapsed: boolean) => {
      if (prefersReducedMotion()) {
        cancelMorph()
        return
      }
      // Snapshot live visual coordinates across Sidebar + WorkspaceSheet BEFORE React commits.
      participantsRef.current.forEach((p) => p.capture())
      const nextSeq = seqRef.current + 1
      seqRef.current = nextSeq
      clearFallbackTimer()
      morphActiveFlag = true
      setMorph({ dir: nextCollapsed ? 'collapsing' : 'expanding', seq: nextSeq })
      fallbackTimerRef.current = window.setTimeout(() => {
        if (seqRef.current === nextSeq) {
          fallbackTimerRef.current = null
          morphActiveFlag = false
          setMorph(null)
        }
      }, MORPH_MS + 90)
    },
    [cancelMorph, clearFallbackTimer]
  )

  // Single coordinated 2-phase useLayoutEffect across ALL participants:
  //   1) cancel old anims
  //   2) ALL participants read target rects (1 single layout flush total!)
  //   3) ALL participants start WAAPI transform animations together
  useLayoutEffect(() => {
    participantsRef.current.forEach((p) => p.cancel())
    if (!morph) return

    const list = Array.from(participantsRef.current)
    for (const p of list) p.read(morph)

    let primaryAnim: Animation | null = null
    for (const p of list) {
      const anim = p.write(morph)
      if (anim) primaryAnim = anim
    }

    const currentSeq = morph.seq
    if (primaryAnim) {
      primaryAnim.onfinish = () => finishMorph(currentSeq)
    } else {
      finishMorph(currentSeq)
    }

    return () => {
      participantsRef.current.forEach((p) => p.cancel())
    }
  }, [finishMorph, morph])

  // Abort cleanly if the viewport resizes mid-morph so layout never gets stuck.
  useEffect(() => {
    if (!morph || typeof ResizeObserver === 'undefined') return
    let initial = true
    const ro = new ResizeObserver(() => {
      if (initial) {
        initial = false
        return
      }
      cancelMorph()
    })
    ro.observe(document.documentElement)
    return () => ro.disconnect()
  }, [cancelMorph, morph])

  useEffect(
    () => () => {
      clearFallbackTimer()
      morphActiveFlag = false
    },
    [clearFallbackTimer]
  )

  const registerParticipant = useCallback((p: MorphParticipant) => {
    participantsRef.current.add(p)
    return () => {
      participantsRef.current.delete(p)
    }
  }, [])

  const registerEdgeOffsetReader = useCallback((reader: (() => number | null) | null) => {
    edgeReaderRef.current = reader
  }, [])

  const getLiveEdgeOffset = useCallback(() => {
    return edgeReaderRef.current ? edgeReaderRef.current() : null
  }, [])

  const actions = useMemo<SidebarMorphActionsValue>(
    () => ({
      triggerToggle,
      cancelMorph,
      getLiveEdgeOffset,
      registerEdgeOffsetReader,
      registerParticipant,
    }),
    [cancelMorph, getLiveEdgeOffset, registerEdgeOffsetReader, registerParticipant, triggerToggle]
  )

  return createElement(
    SidebarMorphActionsContext.Provider,
    { value: actions },
    createElement(SidebarMorphStateContext.Provider, { value: morph }, children)
  )
}

export function useSidebarMorphState(): SidebarMorphState | null {
  return useContext(SidebarMorphStateContext)
}

export function useSidebarMorphActions(): SidebarMorphActionsValue | null {
  return useContext(SidebarMorphActionsContext)
}

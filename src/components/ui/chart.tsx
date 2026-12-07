import * as React from 'react'
import type { EChartsCoreOption, EChartsType } from 'echarts/core'
import { cn } from '@/lib/utils'
import { isSidebarMorphing } from '@/lib/sidebar-morph'

/** ECharts is ~600 kB; it loads on the first chart mount, not with the app. */
const loadEngine = () => import('./chart-engine')

export interface SignalChartTheme {
  fontFamily: string
  text: string
  textVariant: string
  textMuted: string
  grid: string
  surface: string
  tooltipBg: string
  control: string
  series: string[]
  good: string
  danger: string
}

function readTheme(): SignalChartTheme {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return {
    fontFamily: v('--font-sans') || 'sans-serif',
    text: v('--on-surface'),
    textVariant: v('--on-surface-variant'),
    textMuted: v('--on-surface-muted'),
    grid: v('--outline-variant'),
    surface: v('--surface-container'),
    tooltipBg: v('--surface-container-high'),
    control: v('--control'),
    series: [v('--chart-1'), v('--chart-2'), v('--chart-3'), v('--chart-4'), v('--chart-5')],
    good: v('--tertiary'),
    danger: v('--danger'),
  }
}

/* Single shared MutationObserver across all charts so theme switches read getComputedStyle once. */
let cachedTheme: SignalChartTheme | null = null
const themeListeners = new Set<() => void>()
let themeObserver: MutationObserver | null = null

function getChartThemeSnapshot(): SignalChartTheme {
  return (cachedTheme ??= readTheme())
}

function subscribeChartTheme(listener: () => void): () => void {
  themeListeners.add(listener)
  if (!themeObserver && typeof MutationObserver !== 'undefined') {
    themeObserver = new MutationObserver(() => {
      cachedTheme = readTheme()
      for (const fn of themeListeners) fn()
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-accent'],
    })
  }
  return () => {
    themeListeners.delete(listener)
    if (themeListeners.size === 0 && themeObserver) {
      themeObserver.disconnect()
      themeObserver = null
    }
  }
}

/** Live Signal tokens; updates when the theme/accent on <html> changes. */
export function useChartTheme(): SignalChartTheme {
  return React.useSyncExternalStore(subscribeChartTheme, getChartThemeSnapshot)
}

export interface ChartProps {
  option: EChartsCoreOption
  height?: number | string
  ariaLabel: string
  className?: string
}

/**
 * Canvas ECharts host: resizes with its container, re-applies options
 * without re-creating the instance, and disposes on unmount.
 */
export function Chart({ option, height = 280, ariaLabel, className }: ChartProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [chart, setChart] = React.useState<EChartsType | null>(null)

  React.useEffect(() => {
    let disposed = false
    let instance: EChartsType | undefined
    let ro: ResizeObserver | undefined
    let resizeTimer: number | null = null
    let lastW = 0
    let lastH = 0
    loadEngine().then(({ echarts }) => {
      if (disposed || !ref.current) return
      const el = ref.current
      const initIfSized = () => {
        if (disposed || instance || el.clientWidth === 0 || el.clientHeight === 0) return
        lastW = el.clientWidth
        lastH = el.clientHeight
        instance = echarts.init(el, undefined, { renderer: 'canvas' })
        setChart(instance)
      }
      ro = new ResizeObserver(() => {
        if (!instance) {
          initIfSized()
          return
        }
        const w = el.clientWidth
        const h = el.clientHeight
        if (w === 0 || h === 0 || (w === lastW && h === lastH)) return
        if (resizeTimer !== null) window.clearTimeout(resizeTimer)
        const delay = isSidebarMorphing() ? 480 : 120
        resizeTimer = window.setTimeout(() => {
          resizeTimer = null
          if (disposed || !instance) return
          const nw = el.clientWidth
          const nh = el.clientHeight
          if (nw > 0 && nh > 0 && (nw !== lastW || nh !== lastH)) {
            lastW = nw
            lastH = nh
            instance.resize()
          }
        }, delay)
      })
      ro.observe(el)
      initIfSized()
    })
    return () => {
      disposed = true
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
      ro?.disconnect()
      instance?.dispose()
    }
  }, [])

  React.useEffect(() => {
    chart?.setOption({ aria: { enabled: true, label: { description: ariaLabel } }, ...option }, { notMerge: true })
  }, [chart, option, ariaLabel])

  return <div ref={ref} role="img" aria-label={ariaLabel} className={cn('w-full', className)} style={{ height }} />
}

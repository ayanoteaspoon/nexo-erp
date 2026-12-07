import * as React from 'react'
import type { EChartsCoreOption } from 'echarts/core'
import { cn } from '@/lib/utils'
import { Chart, useChartTheme, type SignalChartTheme } from './chart'
import { Icon } from './icon'

/*
 * Signal charts — the chart rules live here so every app draws the same way:
 *   - one series → the control color (yellow on dark, graphite on light)
 *   - 2–5 series → rarity order gold › blue › green › purple › coral (--chart-1…5);
 *     a 6th folds into "Other" (neutral gray, Endfield's lowest rarity)
 *   - 2px lines, markers only on hover, recessive dashed grid, no dual axes
 *   - legend for ≥2 series; crosshair tooltip on line/area, per-mark on bar/donut
 *   - text wears text tokens, never the series color
 *   - big series (≥ 5k points) switch to LTTB sampling + zoom automatically
 */

export interface Series {
  name: string
  data: number[]
}

const LARGE = 5000

function seriesColors(t: SignalChartTheme, count: number) {
  return count === 1 ? [t.control] : t.series
}

function tooltipBase(t: SignalChartTheme) {
  return {
    backgroundColor: t.tooltipBg,
    borderColor: t.grid,
    borderWidth: 1,
    padding: [8, 12],
    textStyle: { color: t.text, fontSize: 12, fontFamily: t.fontFamily },
    extraCssText: 'border-radius:12px;box-shadow:0 10px 28px rgba(0,0,0,.22);',
  }
}

function axes(t: SignalChartTheme, categories: (string | number)[], valueFormatter?: (v: number) => string) {
  return {
    xAxis: {
      type: 'category',
      data: categories,
      boundaryGap: true,
      axisLine: { lineStyle: { color: t.grid } },
      axisTick: { show: false },
      axisLabel: { color: t.textMuted, fontSize: 11, fontFamily: t.fontFamily, hideOverlap: true },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: t.grid, type: 'dashed' } },
      axisLabel: { color: t.textMuted, fontSize: 11, fontFamily: t.fontFamily, formatter: valueFormatter },
    },
  }
}

function legend(t: SignalChartTheme, show: boolean) {
  return show
    ? {
        // One row that scrolls on narrow cards instead of wrapping onto the plot.
        type: 'scroll',
        pageIconColor: t.textVariant,
        pageIconInactiveColor: t.grid,
        pageTextStyle: { color: t.textMuted, fontSize: 11 },
        top: 0,
        left: 0,
        right: 0,
        icon: 'roundRect',
        itemWidth: 10,
        itemHeight: 10,
        itemGap: 16,
        textStyle: { color: t.textVariant, fontSize: 12, fontFamily: t.fontFamily },
      }
    : { show: false }
}

const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 })
export const formatCompact = (v: number) => compact.format(v)

export interface LineChartProps {
  categories: (string | number)[]
  series: Series[]
  /** Fill under the line. With one series the fill stays faint so yellow never turns olive. */
  area?: boolean
  stacked?: boolean
  height?: number
  ariaLabel: string
  valueFormatter?: (v: number) => string
  className?: string
}

export function LineChart({ categories, series, area, stacked, height = 280, ariaLabel, valueFormatter = formatCompact, className }: LineChartProps) {
  const t = useChartTheme()
  const option = React.useMemo<EChartsCoreOption>(() => {
    const multi = series.length > 1
    const large = categories.length >= LARGE
    const colors = seriesColors(t, series.length)
    return {
      animation: !large,
      color: colors,
      textStyle: { fontFamily: t.fontFamily },
      grid: { left: 4, right: 12, top: multi ? 36 : 12, bottom: large ? 44 : 4, containLabel: true },
      legend: legend(t, multi),
      tooltip: {
        trigger: 'axis',
        ...tooltipBase(t),
        axisPointer: { type: 'line', lineStyle: { color: t.textMuted, width: 1, type: 'dashed' } },
        valueFormatter: (v: unknown) => (typeof v === 'number' ? v.toLocaleString() : String(v)),
      },
      ...axes(t, categories, valueFormatter),
      ...(large && {
        dataZoom: [
          { type: 'inside', throttle: 50 },
          {
            type: 'slider',
            height: 22,
            bottom: 6,
            borderColor: t.grid,
            fillerColor: 'transparent',
            backgroundColor: 'transparent',
            dataBackground: { lineStyle: { color: t.textMuted, width: 1 }, areaStyle: { color: 'transparent' } },
            selectedDataBackground: { lineStyle: { color: t.text, width: 1 }, areaStyle: { color: 'transparent' } },
            handleStyle: { color: t.control, borderColor: t.control },
            moveHandleStyle: { color: t.grid },
            textStyle: { color: t.textMuted, fontSize: 10 },
          },
        ],
      }),
      series: series.map((s, i) => ({
        name: s.name,
        type: 'line',
        data: s.data,
        stack: stacked ? 'total' : undefined,
        smooth: false,
        showSymbol: false,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { width: 2 },
        itemStyle: { borderColor: t.surface, borderWidth: 2 },
        emphasis: { focus: multi ? 'series' : 'none', scale: true },
        // Single-series fill is a neutral tint: faint yellow over graphite reads olive.
        ...(area && { areaStyle: multi ? { opacity: 0.14, color: colors[i] } : { opacity: 0.07, color: t.text } }),
        ...(large && { sampling: 'lttb', progressive: 4000, progressiveThreshold: LARGE }),
      })),
    }
  }, [area, categories, series, stacked, t, valueFormatter])
  return <Chart option={option} height={height} ariaLabel={ariaLabel} className={className} />
}

export interface BarChartProps {
  categories: (string | number)[]
  series: Series[]
  stacked?: boolean
  horizontal?: boolean
  height?: number
  ariaLabel: string
  valueFormatter?: (v: number) => string
  className?: string
}

export function BarChart({ categories, series, stacked, horizontal, height = 280, ariaLabel, valueFormatter = formatCompact, className }: BarChartProps) {
  const t = useChartTheme()
  const option = React.useMemo<EChartsCoreOption>(() => {
    const multi = series.length > 1
    const { xAxis, yAxis } = axes(t, categories, valueFormatter)
    const valueAxis = { ...yAxis }
    const catAxis = { ...xAxis, axisLine: { show: false } }
    const last = series.length - 1
    return {
      color: seriesColors(t, series.length),
      textStyle: { fontFamily: t.fontFamily },
      grid: { left: 4, right: 12, top: multi ? 36 : 12, bottom: 4, containLabel: true },
      legend: legend(t, multi),
      tooltip: {
        trigger: 'axis',
        ...tooltipBase(t),
        axisPointer: { type: 'shadow', shadowStyle: { color: t.grid } },
        valueFormatter: (v: unknown) => (typeof v === 'number' ? v.toLocaleString() : String(v)),
      },
      xAxis: horizontal ? valueAxis : catAxis,
      yAxis: horizontal ? { ...catAxis, inverse: true } : valueAxis,
      series: series.map((s, i) => {
        // Rounded 4px data-end only on the outermost segment; 2px surface gap between fills.
        const r = !stacked || i === last ? 4 : 0
        return {
          name: s.name,
          type: 'bar',
          data: s.data,
          stack: stacked ? 'total' : undefined,
          barMaxWidth: 28,
          barGap: '18%',
          itemStyle: {
            borderRadius: horizontal ? [0, r, r, 0] : [r, r, 0, 0],
            borderColor: t.surface,
            borderWidth: stacked ? 1 : 0,
          },
          emphasis: { focus: multi ? 'series' : 'none' },
          ...(s.data.length >= LARGE && { large: true }),
        }
      }),
    }
  }, [categories, horizontal, series, stacked, t, valueFormatter])
  return <Chart option={option} height={height} ariaLabel={ariaLabel} className={className} />
}

export interface DonutChartProps {
  data: Array<{ name: string; value: number }>
  /** Label under the total in the middle. */
  centerLabel?: string
  height?: number
  ariaLabel: string
  className?: string
}

/**
 * Parts of one whole: at most 4 named slices + a gray "Other". A ring wraps
 * its last slice next to its first, and slot 5 (coral) would then touch
 * slot 1 (gold) — a pair red-green colorblind readers can't tell apart.
 */
/** Width of an element, tracked with ResizeObserver. */
function useWidth<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  const [width, setWidth] = React.useState(0)
  React.useLayoutEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

export function DonutChart({ data, centerLabel = 'Total', height = 240, ariaLabel, className }: DonutChartProps) {
  const t = useChartTheme()
  // Narrow cards stack the ring over the legend; side-by-side needs ~460px.
  const [wrapRef, width] = useWidth<HTMLDivElement>()
  const stacked = width > 0 && width < 460
  const option = React.useMemo<EChartsCoreOption>(() => {
    const sorted = [...data].sort((a, b) => b.value - a.value)
    const slices =
      sorted.length > 4
        ? [...sorted.slice(0, 4), { name: 'Other', value: sorted.slice(4).reduce((s, d) => s + d.value, 0) }]
        : sorted
    const total = slices.reduce((s, d) => s + d.value, 0)
    return {
      color: [...t.series.slice(0, slices.length - (slices.at(-1)?.name === 'Other' ? 1 : 0)), t.textMuted],
      textStyle: { fontFamily: t.fontFamily },
      tooltip: {
        trigger: 'item',
        ...tooltipBase(t),
        formatter: (p: { marker: string; name: string; value: number; percent: number }) =>
          `${p.marker}${p.name}<br/><b>${p.value.toLocaleString()}</b> · ${p.percent}%`,
      },
      legend: {
        ...legend(t, true),
        type: 'plain',
        ...(stacked
          ? { orient: 'horizontal', top: undefined, bottom: 0, left: 'center', right: undefined, itemGap: 12 }
          : { orient: 'vertical', top: 'middle', left: '58%', right: undefined, itemGap: 10 }),
        formatter: (name: string) => {
          const d = slices.find((s) => s.name === name)
          return d ? `${name}  ${Math.round((d.value / total) * 100)}%` : name
        },
      },
      title: {
        text: formatCompact(total),
        subtext: centerLabel,
        left: stacked ? '50%' : '28%',
        top: stacked ? '34%' : 'middle',
        textAlign: 'center',
        itemGap: 2,
        textStyle: { color: t.text, fontSize: 22, fontWeight: 800, fontFamily: 'Archivo Variable' },
        subtextStyle: { color: t.textMuted, fontSize: 11, fontFamily: t.fontFamily },
      },
      series: [
        {
          type: 'pie',
          radius: stacked ? ['50%', '70%'] : ['58%', '80%'],
          center: stacked ? ['50%', '42%'] : ['28%', '50%'],
          padAngle: 2,
          itemStyle: { borderRadius: 4 },
          label: { show: false },
          emphasis: { scale: true, scaleSize: 4 },
          data: slices,
        },
      ],
    }
  }, [centerLabel, data, stacked, t])
  return (
    <div ref={wrapRef} className="w-full">
      <Chart option={option} height={stacked ? Math.max(height, 300) : height} ariaLabel={ariaLabel} className={className} />
    </div>
  )
}

export interface SparklineProps {
  data: number[]
  height?: number
  ariaLabel: string
  className?: string
}

/** Trend-only line for KPI tiles and table cells: no axes, crosshair on hover. */
export function Sparkline({ data, height = 40, ariaLabel, className }: SparklineProps) {
  const t = useChartTheme()
  const option = React.useMemo<EChartsCoreOption>(
    () => ({
      animation: false,
      grid: { left: 2, right: 2, top: 4, bottom: 4 },
      xAxis: { type: 'category', show: false, data: data.map((_, i) => i), boundaryGap: false },
      yAxis: { type: 'value', show: false, scale: true },
      tooltip: {
        trigger: 'axis',
        ...tooltipBase(t),
        padding: [4, 8],
        formatter: (p: Array<{ value: number }>) => `<b>${p[0].value.toLocaleString()}</b>`,
        axisPointer: { type: 'line', lineStyle: { color: t.textMuted, width: 1, type: 'dashed' } },
      },
      series: [
        {
          type: 'line',
          data,
          color: t.control,
          showSymbol: false,
          symbolSize: 6,
          lineStyle: { width: 2 },
          areaStyle: { opacity: 0.07, color: t.text },
        },
      ],
    }),
    [data, t]
  )
  return <Chart option={option} height={height} ariaLabel={ariaLabel} className={className} />
}

export interface KpiTileProps {
  label: string
  value: string
  /** Relative change, e.g. 0.124 for +12.4%. */
  delta?: number
  deltaLabel?: string
  /** Whether a rise is good (revenue) or bad (costs, error rate). */
  goodWhen?: 'up' | 'down'
  trend?: number[]
  className?: string
}

/**
 * Stat tile: label · hero value (Archivo display) · delta with icon + words
 * (never color alone) · optional sparkline.
 */
export function KpiTile({ label, value, delta, deltaLabel = 'vs previous period', goodWhen = 'up', trend, className }: KpiTileProps) {
  const up = (delta ?? 0) >= 0
  const good = delta === undefined || delta === 0 ? null : up === (goodWhen === 'up')
  const pct = delta === undefined ? '' : `${up ? '+' : '−'}${Math.abs(delta * 100).toFixed(1)}%`
  return (
    <div className={cn('flex min-w-0 flex-col gap-2 rounded-2xl bg-surface-container p-4', className)}>
      <span className="truncate text-[12.5px] font-medium text-on-surface-variant">{label}</span>
      <div className="flex items-end justify-between gap-3">
        <span className="type-display text-[28px] whitespace-nowrap text-on-surface">{value}</span>
        {trend && <Sparkline data={trend} ariaLabel={`${label} trend`} className="max-w-[110px]" height={36} />}
      </div>
      {delta !== undefined && (
        <span className="flex items-center gap-1 text-[12px]">
          <span
            className={cn(
              'inline-flex items-center gap-0.5 font-semibold tabular-nums',
              good === null ? 'text-on-surface-variant' : good ? 'text-tertiary' : 'text-danger'
            )}
          >
            <Icon name={delta === 0 ? 'trending_flat' : up ? 'trending_up' : 'trending_down'} size={16} />
            {pct}
          </span>
          <span className="text-on-surface-muted">{deltaLabel}</span>
        </span>
      )}
    </div>
  )
}

export interface ChartCardProps {
  title: string
  description?: string
  actions?: React.ReactNode
  /** Same data as a table — every chart has one (accessibility + exact values). */
  table?: { columns: string[]; rows: Array<Array<string | number>> }
  children: React.ReactNode
  className?: string
}

/** Chart container with a Chart ⇄ Table switch. */
export function ChartCard({ title, description, actions, table, children, className }: ChartCardProps) {
  const [view, setView] = React.useState<'chart' | 'table'>('chart')
  return (
    <section className={cn('flex min-w-0 flex-col gap-3 rounded-2xl bg-surface-container p-4', className)}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[14px] font-semibold text-on-surface">{title}</h3>
          {description && <p className="text-[12px] text-on-surface-muted">{description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {actions}
          {table && (
            <div role="group" aria-label="View as" className="flex rounded-full bg-surface-container-high p-0.5">
              {(['chart', 'table'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  aria-label={v === 'chart' ? 'Chart view' : 'Table view'}
                  onClick={() => setView(v)}
                  className={cn(
                    'inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-full transition-colors duration-100',
                    view === v ? 'bg-surface text-on-surface shadow-sm' : 'text-on-surface-muted hover:text-on-surface'
                  )}
                >
                  <Icon name={v === 'chart' ? 'monitoring' : 'table_rows'} size={16} />
                </button>
              ))}
            </div>
          )}
        </div>
      </header>
      {view === 'chart' || !table ? (
        children
      ) : (
        <div className="max-h-[280px] overflow-auto rounded-xl ring-1 ring-outline-variant">
          <table className="w-full border-separate border-spacing-0 text-[12.5px]">
            <thead>
              <tr>
                {table.columns.map((c, i) => (
                  <th
                    key={c}
                    scope="col"
                    className={cn(
                      'sticky top-0 border-b border-outline-variant bg-surface-container-high px-3 py-2 text-left font-semibold text-on-surface-variant',
                      i > 0 && 'text-right'
                    )}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((cell, ci) => (
                    <td key={ci} className={cn('border-b border-outline-variant/60 px-3 py-1.5 text-on-surface', ci > 0 && 'text-right tabular-nums')}>
                      {typeof cell === 'number' ? cell.toLocaleString() : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

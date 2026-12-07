import * as React from 'react'
import { Button } from '@/components/ui/button'
import { BarChart, ChartCard, DonutChart, KpiTile, LineChart } from '@/components/ui/charts'
import { rng } from '@/components/catalog/sample-data'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function walk(seed: number, n: number, start: number, vol: number, drift = 0) {
  const r = rng(seed)
  let v = start
  return Array.from({ length: n }, () => {
    v = Math.max(0, v + (r() - 0.5) * vol + drift)
    return Math.round(v)
  })
}

export function KpiDemo() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KpiTile label="Revenue" value="$2.48M" delta={0.124} trend={walk(1, 24, 80, 18, 2)} />
      <KpiTile label="Orders shipped" value="18,406" delta={0.031} trend={walk(2, 24, 600, 90, 6)} />
      <KpiTile label="Avg. fulfillment time" value="2.6 d" delta={-0.082} goodWhen="down" trend={walk(3, 24, 40, 6, -0.4)} />
      <KpiTile label="Return rate" value="3.9%" delta={0.006} goodWhen="down" trend={walk(4, 24, 30, 5, 0.2)} />
    </div>
  )
}

const REGIONS = [
  { name: 'Valley IV', data: walk(11, 12, 420, 70, 18) },
  { name: 'Wuling', data: walk(12, 12, 300, 60, 12) },
  { name: 'Outposts', data: walk(13, 12, 150, 40, 6) },
]

export function LineDemo() {
  return (
    <ChartCard
      title="Revenue by region"
      description="Thousands of USD, monthly"
      table={{ columns: ['Month', ...REGIONS.map((s) => s.name)], rows: MONTHS.map((m, i) => [m, ...REGIONS.map((s) => s.data[i])]) }}
    >
      <LineChart categories={MONTHS} series={REGIONS} ariaLabel="Monthly revenue for Valley IV, Wuling and Outposts" />
    </ChartCard>
  )
}

const DAYS = Array.from({ length: 30 }, (_, i) => `${i + 1}`)
const THROUGHPUT = walk(21, 30, 5200, 900, 30)

export function AreaDemo() {
  return (
    <ChartCard
      title="Daily throughput"
      description="Units processed · single series uses the control color"
      table={{ columns: ['Day', 'Units'], rows: DAYS.map((d, i) => [d, THROUGHPUT[i]]) }}
    >
      <LineChart area categories={DAYS} series={[{ name: 'Units', data: THROUGHPUT }]} ariaLabel="Daily units processed over 30 days" />
    </ChartCard>
  )
}

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4']
const CHANNELS = [
  { name: 'Direct', data: [420, 480, 510, 590] },
  { name: 'Distributors', data: [310, 290, 340, 360] },
  { name: 'Marketplace', data: [120, 180, 230, 260] },
  { name: 'Contracts', data: [90, 95, 110, 140] },
]

export function StackedBarDemo() {
  return (
    <ChartCard
      title="Orders by channel"
      description="Stacked, quarterly"
      table={{ columns: ['Quarter', ...CHANNELS.map((c) => c.name)], rows: QUARTERS.map((q, i) => [q, ...CHANNELS.map((c) => c.data[i])]) }}
    >
      <BarChart stacked categories={QUARTERS} series={CHANNELS} ariaLabel="Quarterly orders stacked by channel" />
    </ChartCard>
  )
}

const VALUE_BY_CATEGORY = [
  { name: 'Ore', value: 1_240_000 },
  { name: 'Components', value: 860_000 },
  { name: 'Electronics', value: 540_000 },
  { name: 'Plants', value: 310_000 },
  { name: 'Consumables', value: 120_000 },
  { name: 'Tools', value: 64_000 },
  { name: 'Hazardous', value: 22_000 },
]

export function DonutDemo() {
  return (
    <ChartCard
      title="Inventory value by category"
      description="Top 4 + Other"
      table={{ columns: ['Category', 'Value (USD)'], rows: VALUE_BY_CATEGORY.map((d) => [d.name, d.value]) }}
    >
      <DonutChart data={VALUE_BY_CATEGORY} centerLabel="Total value" ariaLabel="Inventory value split by category" />
    </ChartCard>
  )
}

export function BigDataDemo() {
  const [n, setN] = React.useState(100_000)
  const [ms, setMs] = React.useState<number | null>(null)
  const { categories, series } = React.useMemo(() => {
    const t0 = performance.now()
    const r = rng(n)
    const a = new Array<number>(n)
    const b = new Array<number>(n)
    const cats = new Array<number>(n)
    let x = 500
    let y = 420
    for (let i = 0; i < n; i++) {
      x += (r() - 0.5) * 12 + Math.sin(i / 900) * 0.6
      y += (r() - 0.5) * 10 + Math.cos(i / 1300) * 0.5
      a[i] = Math.round(x * 10) / 10
      b[i] = Math.round(y * 10) / 10
      cats[i] = i
    }
    queueMicrotask(() => setMs(Math.round(performance.now() - t0)))
    return { categories: cats, series: [{ name: 'Sensor A', data: a }, { name: 'Sensor B', data: b }] }
  }, [n])
  return (
    <ChartCard
      title={`${n.toLocaleString()} points per series`}
      description="Canvas + LTTB downsampling + zoom (scroll or drag the slider)"
      actions={
        <div className="flex items-center gap-1">
          {[10_000, 100_000, 500_000].map((v) => (
            <Button key={v} variant={n === v ? 'tonal' : 'ghost'} size="sm" onClick={() => setN(v)}>
              {v >= 1000 ? `${v / 1000}k` : v}
            </Button>
          ))}
        </div>
      }
    >
      <LineChart categories={categories} series={series} height={300} ariaLabel={`Two sensor series with ${n} readings each`} valueFormatter={(v) => v.toFixed(0)} />
      {ms !== null && <span className="type-label text-on-surface-muted">Data generated in {ms} ms · rendered on canvas</span>}
    </ChartCard>
  )
}

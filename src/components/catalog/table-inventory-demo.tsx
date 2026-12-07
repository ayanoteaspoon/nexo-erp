import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'
import { rng } from '@/components/catalog/sample-data'

const ITEMS = [
  ['FE', 'Ferrium Ore', 'Ore'],
  ['CU', 'Cuprium Ore', 'Ore'],
  ['AM', 'Amethyst Ore', 'Ore'],
  ['OR', 'Originium Ore', 'Ore'],
  ['BF', 'Buckflower', 'Plant'],
  ['JC', 'Jincao', 'Plant'],
  ['RR', 'Reed Rye', 'Plant'],
  ['CG', 'Coolant Gel', 'Component'],
  ['CD', 'Cast Die', 'Component'],
  ['HD', 'Heavy Cast Die', 'Component'],
  ['QF', 'Quadrant Fitting Fluid', 'Component'],
  ['TL', 'Tachyon Screening Lattice', 'Electronics'],
  ['CC', 'Cognitive Carrier', 'Electronics'],
  ['PT', 'Photoemission Tube', 'Electronics'],
] as const
const WAREHOUSES = ['Valley IV — North', 'Valley IV — South', 'Wuling Depot', 'Outpost 7']

type StockStatus = 'In stock' | 'Low' | 'Out'
export interface InventoryRow {
  id: string
  sku: string
  item: string
  category: string
  warehouse: string
  qty: number
  unitCost: number
  updated: Date
}

function makeInventory(n: number): InventoryRow[] {
  const r = rng(42)
  const now = Date.now()
  return Array.from({ length: n }, (_, i) => {
    const [code, item, category] = ITEMS[Math.floor(r() * ITEMS.length)]
    const qty = r() < 0.08 ? 0 : Math.floor(r() < 0.18 ? r() * 40 : 40 + r() * 2400)
    return {
      id: `row-${i}`,
      sku: `${code}-${String(1000 + i).padStart(4, '0')}`,
      item,
      category,
      warehouse: WAREHOUSES[Math.floor(r() * WAREHOUSES.length)],
      qty,
      unitCost: Math.round((4 + r() * 180) * 100) / 100,
      updated: new Date(now - Math.floor(r() * 45) * 86_400_000),
    }
  })
}

const statusOf = (qty: number): StockStatus => (qty === 0 ? 'Out' : qty < 40 ? 'Low' : 'In stock')
const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' })
const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

function StatusBadge({ qty }: { qty: number }) {
  const s = statusOf(qty)
  const map = {
    'In stock': ['success', 'check_circle'],
    Low: ['warning', 'error'],
    Out: ['danger', 'block'],
  } as const
  const [variant, icon] = map[s]
  return (
    <Badge variant={variant}>
      <Icon name={icon} size={13} />
      {s}
    </Badge>
  )
}

export function InventoryTableDemo({ notify }: CatalogItemContext) {
  const [data, setData] = React.useState(() => makeInventory(240))
  const columns = React.useMemo<DataTableColumn<InventoryRow>[]>(
    () => [
      { accessorKey: 'sku', header: 'SKU', size: 110, meta: { mono: true } },
      { accessorKey: 'item', header: 'Item', size: 210, meta: { editable: 'text' } },
      { accessorKey: 'category', header: 'Category', size: 120 },
      { accessorKey: 'warehouse', header: 'Warehouse', size: 170 },
      { accessorKey: 'qty', header: 'Qty', size: 96, meta: { align: 'right', editable: 'number' }, cell: (c) => c.getValue<number>().toLocaleString() },
      { accessorKey: 'unitCost', header: 'Unit cost', size: 112, meta: { align: 'right' }, cell: (c) => money.format(c.getValue<number>()) },
      {
        id: 'value',
        header: 'Value',
        size: 124,
        accessorFn: (r) => r.qty * r.unitCost,
        meta: { align: 'right' },
        cell: (c) => money.format(c.getValue<number>()),
      },
      { id: 'status', header: 'Status', size: 116, accessorFn: (r) => statusOf(r.qty), cell: (c) => <StatusBadge qty={c.row.original.qty} /> },
      { accessorKey: 'updated', header: 'Updated', size: 104, sortFn: 'datetime', cell: (c) => shortDate.format(c.getValue<Date>()) },
      {
        id: 'actions',
        size: 56,
        enableSorting: false,
        enableResizing: false,
        enableHiding: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: (c) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${c.row.original.sku}`}>
                <Icon name="more_vert" size={17} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => notify({ title: `Transfer started for ${c.row.original.sku}` })}>Transfer stock</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => notify({ title: `Reorder queued for ${c.row.original.sku}` })}>Reorder</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [notify]
  )

  return (
    <DataTable
      caption="Inventory"
      columns={columns}
      data={data}
      getRowId={(r) => r.id}
      selectable
      pinStart={['sku']}
      pinEnd={['actions']}
      initialSorting={[{ id: 'updated', desc: true }]}
      searchPlaceholder="Search SKU, item, warehouse…"
      maxHeight={440}
      onCellEdit={(row, columnId, value) => {
        setData((prev) => prev.map((r) => (r.id === row.id ? { ...r, [columnId]: value } : r)))
        notify({ title: `${row.sku} · ${columnId} updated`, variant: 'success' })
      }}
      toolbar={
        <Button variant="filled" size="md" onClick={() => notify({ title: 'Export started' })}>
          <Icon name="download" size={17} />
          Export
        </Button>
      }
      bulkActions={(rows, clear) => (
        <>
          <Button variant="filled" size="sm" onClick={() => { notify({ title: `Reorder queued for ${rows.length} items` }); clear() }}>
            Reorder
          </Button>
          <ConfirmDialog
            tone="danger"
            trigger={<Button variant="ghost" size="sm" className="text-on-primary-container hover:bg-on-primary-container/10 hover:text-on-primary-container">Delete</Button>}
            title={`Delete ${rows.length} items?`}
            description="Stock history for these SKUs is removed. This can't be undone."
            confirmLabel="Delete"
            onConfirm={() => {
              const ids = new Set(rows.map((r) => r.id))
              setData((prev) => prev.filter((r) => !ids.has(r.id)))
              clear()
              notify({ title: `${rows.length} items deleted` })
            }}
          />
        </>
      )}
    />
  )
}

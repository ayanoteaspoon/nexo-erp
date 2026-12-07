import * as React from 'react'
import {
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type CellData,
  type Column,
  type ColumnDef,
  type RowData,
  type SortingState,
  type TableFeatures,
} from '@tanstack/react-table'
import { cn } from '@/lib/utils'
import { Button } from './button'
import { Checkbox } from './checkbox'
import { EmptyState } from './empty-state'
import { Icon } from './icon'
import { Input } from './input'
import { Pagination } from './pagination'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from './dropdown-menu'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<in out TFeatures extends TableFeatures, in out TData extends RowData, TValue extends CellData = CellData> {
    /** Numbers right-align with tabular figures. */
    align?: 'left' | 'right' | 'center'
    /** Enables inline editing for the cell (double-click or Enter). */
    editable?: 'text' | 'number'
    /** Name in the column-visibility menu when the header isn't a string. */
    label?: string
    /** IDs, SKUs, codes. */
    mono?: boolean
  }
}

/*
 * TanStack Table v9: features are declared once, outside any component, and
 * everything not listed is tree-shaken out. Global search needs column
 * filtering registered too. Sort functions are registered by name.
 */
const features = tableFeatures({
  columnFilteringFeature,
  columnOrderingFeature, // provides getIsFirstColumn / getIsLastColumn for pinned edges
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnResizingFeature,
  columnVisibilityFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text, basic: sortFn_basic, datetime: sortFn_datetime },
})

export type DataTableFeatures = typeof features
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DataTableColumn<T extends RowData> = ColumnDef<DataTableFeatures, T, any>
/** Typed column builder for DataTable: `const col = dataTableColumns<Row>()`. */
export const dataTableColumns = <T extends RowData>() => createColumnHelper<DataTableFeatures, T>()

export interface DataTableProps<T extends RowData> {
  /** Accessible name for the table. */
  caption: string
  columns: DataTableColumn<T>[]
  data: T[]
  getRowId?: (row: T, index: number) => string
  /** Adds a checkbox column and the selection bar. */
  selectable?: boolean
  /** Actions shown in the selection bar while rows are selected. */
  bulkActions?: (rows: T[], clearSelection: () => void) => React.ReactNode
  /** Extra controls on the right of the toolbar (filters, export, create). */
  toolbar?: React.ReactNode
  searchPlaceholder?: string
  initialPageSize?: number
  initialSorting?: SortingState
  /** Column ids pinned to the start / end edge (left / right in LTR, mirrored in RTL). */
  pinStart?: string[]
  pinEnd?: string[]
  /** Called when an editable cell commits a new value. */
  onCellEdit?: (row: T, columnId: string, value: string | number) => void
  emptyState?: React.ReactNode
  /** Scroll height for the body; the header stays sticky. */
  maxHeight?: number | string
  className?: string
}

const SELECT_ID = '__select'

type DTColumn<T extends RowData> = Column<DataTableFeatures, T>

/*
 * Column widths and sticky offsets are CSS variables written straight onto
 * the <table> from a store subscription (TanStack's "performant resizing"
 * pattern), so dragging a column edge never re-renders React.
 */
const sizeVar = (id: string) => `calc(var(--col-${id}-size) * 1px)`

function pinStyle<T extends RowData>(column: DTColumn<T>): React.CSSProperties {
  const pinned = column.getIsPinned()
  return {
    width: sizeVar(column.id),
    ...(pinned && {
      position: 'sticky',
      insetInlineStart: pinned === 'start' ? `calc(var(--col-${column.id}-start) * 1px)` : undefined,
      insetInlineEnd: pinned === 'end' ? `calc(var(--col-${column.id}-after) * 1px)` : undefined,
    }),
  }
}

function pinEdge<T extends RowData>(column: DTColumn<T>) {
  const pinned = column.getIsPinned()
  if (pinned === 'start' && column.getIsLastColumn('start')) return 'shadow-[inset_-1px_0_0_var(--outline-variant)]'
  if (pinned === 'end' && column.getIsFirstColumn('end')) return 'shadow-[inset_1px_0_0_var(--outline-variant)]'
  return ''
}

function EditableCell({
  value,
  type,
  align,
  onCommit,
  children,
}: {
  value: unknown
  type: 'text' | 'number'
  align?: 'left' | 'right' | 'center'
  onCommit: (value: string | number) => void
  children: React.ReactNode
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState('')
  const cellRef = React.useRef<HTMLDivElement>(null)

  const start = () => {
    setDraft(value == null ? '' : String(value))
    setEditing(true)
  }
  const finish = (commit: boolean) => {
    setEditing(false)
    if (commit) {
      const next = type === 'number' ? Number(draft) : draft
      if (type === 'number' && Number.isNaN(next)) return
      if (next !== value) onCommit(next)
    }
    requestAnimationFrame(() => cellRef.current?.focus())
  }

  if (editing) {
    return (
      <input
        autoFocus
        type={type === 'number' ? 'number' : 'text'}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') finish(true)
          if (e.key === 'Escape') finish(false)
        }}
        className={cn(
          '-mx-1.5 h-[calc(var(--row-h)-10px)] w-[calc(100%+0.75rem)] rounded-lg bg-surface px-1.5 text-(length:--cell-text) text-on-surface ring-2 ring-primary-ink outline-none tabular-nums',
          align === 'right' && 'text-right'
        )}
      />
    )
  }
  return (
    <div
      ref={cellRef}
      tabIndex={0}
      role="button"
      aria-label="Edit cell"
      onDoubleClick={start}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === 'F2') {
          e.preventDefault()
          start()
        }
      }}
      className={cn(
        'group/edit -mx-1.5 flex min-h-6 cursor-text items-center gap-1 rounded-md px-1.5 outline-none hover:bg-on-surface/5 focus-visible:ring-2 focus-visible:ring-primary-ink',
        align === 'right' && 'justify-end'
      )}
    >
      <span className="truncate">{children}</span>
      <Icon name="edit" size={13} className="shrink-0 text-on-surface-muted opacity-0 group-hover/edit:opacity-100 [@media(pointer:coarse)]:opacity-60" />
    </div>
  )
}

/**
 * Data table (TanStack Table v9): sorting, global search, selection with
 * bulk actions, column resize, left/right pinning, column visibility,
 * inline editing, density-aware rows, pagination and an empty state.
 */
export function DataTable<T extends RowData>({
  caption,
  columns,
  data,
  getRowId,
  selectable = false,
  bulkActions,
  toolbar,
  searchPlaceholder = 'Search…',
  initialPageSize = 10,
  initialSorting = [],
  pinStart = [],
  pinEnd = [],
  onCellEdit,
  emptyState,
  maxHeight = 520,
  className,
}: DataTableProps<T>) {
  const tableRef = React.useRef<HTMLTableElement>(null)

  const allColumns = React.useMemo<DataTableColumn<T>[]>(() => {
    if (!selectable) return columns
    const select: DataTableColumn<T> = {
      id: SELECT_ID,
      size: 44,
      enableResizing: false,
      enableSorting: false,
      enableHiding: false,
      header: ({ table }) => (
        <Checkbox
          aria-label="Select all rows on this page"
          // v9: getIsSomePageRowsSelected() is true whenever ≥1 is selected, so check "all" first.
          checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(v === true)}
        />
      ),
      // getToggleSelectedHandler gives Shift-click range selection. It reads the
      // next value from event.target.checked, which Radix's button checkbox lacks.
      cell: ({ row }) => (
        <Checkbox
          aria-label="Select row"
          checked={row.getIsSelected()}
          onClick={(e) => row.getToggleSelectedHandler()({ shiftKey: e.shiftKey, target: { checked: !row.getIsSelected() } })}
        />
      ),
    }
    return [select, ...columns]
  }, [columns, selectable])

  const table = useTable(
    {
    features,
    data,
    columns: allColumns,
    getRowId,
    // The table owns its state (v9 store); we subscribe to the slices we draw.
    initialState: {
      sorting: initialSorting,
      columnPinning: { start: [...(selectable ? [SELECT_ID] : []), ...pinStart], end: pinEnd },
      pagination: { pageIndex: 0, pageSize: initialPageSize },
    },
    autoResetPageIndex: false,
    enableRowSelection: selectable,
    columnResizeMode: 'onChange',
    globalFilterFn: 'includesString',
    defaultColumn: { size: 150, minSize: 64, maxSize: 640 },
    },
    // Re-render only for what the markup shows. Column sizing/resizing are left
    // out on purpose: widths reach the DOM as CSS variables (below), so dragging
    // a column edge never re-renders React.
    (state) => ({
      sorting: state.sorting,
      rowSelection: state.rowSelection,
      globalFilter: state.globalFilter as string | undefined,
      columnVisibility: state.columnVisibility,
      columnPinning: state.columnPinning,
      pagination: state.pagination,
    })
  )
  const { globalFilter = '', columnPinning, columnVisibility, pagination } = table.state
  const setSearch = (value: string) => {
    table.setGlobalFilter(value)
    table.setPageIndex(0)
  }

  React.useLayoutEffect(() => {
    const write = () => {
      const el = tableRef.current
      if (!el) return
      for (const col of table.getAllLeafColumns()) {
        el.style.setProperty(`--col-${col.id}-size`, String(col.getSize()))
        const pinned = col.getIsPinned()
        if (pinned === 'start') el.style.setProperty(`--col-${col.id}-start`, String(col.getStart('start')))
        if (pinned === 'end') el.style.setProperty(`--col-${col.id}-after`, String(col.getAfter('end')))
      }
      el.style.width = `${table.getTotalSize()}px`
    }
    write()
    const { unsubscribe } = table.atoms.columnSizing.subscribe(write)
    return () => unsubscribe()
  }, [table, columnPinning, columnVisibility])

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original)
  const clearSelection = () => table.setRowSelection({})
  const rows = table.getRowModel().rows
  const filteredCount = table.getFilteredRowModel().rows.length
  const hideable = table.getAllLeafColumns().filter((c) => c.getCanHide())

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {/* Toolbar ⇄ selection bar */}
      {selectable && selectedRows.length > 0 ? (
        <div
          role="region"
          aria-label="Selection"
          className="flex h-(--control-h) items-center justify-between gap-3 rounded-xl bg-primary-container px-3 text-on-primary-container inset-ring inset-ring-primary-container-edge"
        >
          <span className="flex items-center gap-2 text-[13px] font-semibold">
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-control px-1.5 text-[11px] tabular-nums text-on-control">
              {selectedRows.length}
            </span>
            selected
          </span>
          <div className="flex items-center gap-1.5">
            {bulkActions?.(selectedRows, clearSelection)}
            <Button variant="ghost" size="sm" onClick={clearSelection} className="text-on-primary-container hover:bg-on-primary-container/10 hover:text-on-primary-container">
              Clear
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full max-w-xs">
            <Input
              leadingIcon="search"
              value={globalFilter}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={`Search ${caption}`}
            />
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            {toolbar}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="surface" size="md">
                  <Icon name="view_column" size={17} />
                  Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[12rem]">
                <DropdownMenuLabel>Visible columns</DropdownMenuLabel>
                {hideable.map((c) => (
                  <DropdownMenuCheckboxItem
                    key={c.id}
                    checked={c.getIsVisible()}
                    onCheckedChange={(v) => c.toggleVisibility(v === true)}
                    onSelect={(e) => e.preventDefault()}
                  >
                    {c.columnDef.meta?.label ?? (typeof c.columnDef.header === 'string' ? c.columnDef.header : c.id)}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="overflow-auto rounded-2xl bg-surface-container ring-1 ring-outline-variant" style={{ maxHeight }}>
        <table
          ref={tableRef}
          aria-label={caption}
          aria-rowcount={filteredCount}
          className="border-separate border-spacing-0 text-(length:--cell-text)"
          style={{ minWidth: '100%', tableLayout: 'fixed' }}
        >
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const col = header.column
                  const sorted = col.getIsSorted()
                  const align = col.columnDef.meta?.align
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                      style={{ ...pinStyle(col), zIndex: col.getIsPinned() ? 4 : 2 }}
                      className={cn(
                        'group/th sticky top-0 z-[2] h-(--row-h) border-b border-outline-variant bg-surface-container px-(--cell-px) text-left text-[11.5px] font-semibold whitespace-nowrap text-on-surface-variant',
                        col.getIsPinned() && 'z-[4]',
                        pinEdge(col),
                        align === 'right' && 'text-right',
                        align === 'center' && 'text-center'
                      )}
                    >
                      {header.isPlaceholder ? null : col.getCanSort() ? (
                        <button
                          type="button"
                          onClick={col.getToggleSortingHandler()}
                          className={cn(
                            'inline-flex max-w-full cursor-pointer items-center gap-1 rounded-md outline-none hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary-ink',
                            align === 'right' && 'flex-row-reverse',
                            sorted && 'text-on-surface'
                          )}
                        >
                          <span className="truncate">
                            <table.FlexRender header={header} />
                          </span>
                          <Icon
                            name={sorted === 'asc' ? 'arrow_upward' : sorted === 'desc' ? 'arrow_downward' : 'swap_vert'}
                            size={14}
                            className={cn(!sorted && 'opacity-0 group-hover/th:opacity-60')}
                          />
                        </button>
                      ) : (
                        <span className={cn('inline-flex', col.id === SELECT_ID && 'translate-y-[3px]')}>
                          <table.FlexRender header={header} />
                        </span>
                      )}
                      {col.getCanResize() && (
                        <table.Subscribe selector={(state) => state.columnResizing.isResizingColumn === col.id}>
                          {(resizing) => (
                        <div
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={`Resize ${col.columnDef.meta?.label ?? col.id}`}
                          onMouseDown={header.getResizeHandler()}
                          onTouchStart={header.getResizeHandler()}
                          onDoubleClick={() => col.resetSize()}
                          className={cn(
                            'absolute top-2 right-0 bottom-2 w-1 cursor-col-resize touch-none rounded-full transition-colors select-none',
                            resizing ? 'bg-control' : 'bg-transparent group-hover/th:bg-outline [@media(pointer:coarse)]:bg-outline-variant'
                          )}
                        />
                          )}
                        </table.Subscribe>
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={table.getVisibleLeafColumns().length} className="p-0">
                  <div className="sticky left-0">
                    {emptyState ?? (
                      <EmptyState
                        size="sm"
                        icon={globalFilter ? 'search_off' : 'inbox'}
                        title={globalFilter ? `No results for “${globalFilter}”` : 'Nothing here yet'}
                        description={globalFilter ? 'Try a different search, or clear it to see every row.' : undefined}
                        action={
                          globalFilter && (
                            <Button variant="surface" size="sm" onClick={() => setSearch('')}>
                              Clear search
                            </Button>
                          )
                        }
                      />
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} data-selected={row.getIsSelected() || undefined} className="group/tr">
                  {row.getVisibleCells().map((cell) => {
                    const col = cell.column
                    const meta = col.columnDef.meta
                    const content = <table.FlexRender cell={cell} />
                    return (
                      <td
                        key={cell.id}
                        style={{ ...pinStyle(col), zIndex: col.getIsPinned() ? 1 : undefined }}
                        className={cn(
                          'h-(--row-h) truncate border-b border-outline-variant/70 px-(--cell-px) align-middle text-on-surface transition-colors duration-75',
                          'bg-surface-container group-hover/tr:bg-surface-container-high group-data-[selected]/tr:bg-surface-container-highest',
                          pinEdge(col),
                          meta?.align === 'right' && 'text-right tabular-nums',
                          meta?.align === 'center' && 'text-center',
                          meta?.mono && 'font-mono text-[0.95em]'
                        )}
                      >
                        {meta?.editable && onCellEdit ? (
                          <EditableCell
                            value={cell.getValue()}
                            type={meta.editable}
                            align={meta.align}
                            onCommit={(v) => onCellEdit(row.original, col.id, v)}
                          >
                            {content}
                          </EditableCell>
                        ) : col.id === SELECT_ID ? (
                          <span className="inline-flex translate-y-[3px]">{content}</span>
                        ) : (
                          content
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        pageIndex={pagination.pageIndex}
        pageCount={table.getPageCount()}
        pageSize={pagination.pageSize}
        totalRows={filteredCount}
        onPageChange={(i) => table.setPageIndex(i)}
        onPageSizeChange={(n) => table.setPagination({ pageIndex: 0, pageSize: n })}
      />
    </div>
  )
}

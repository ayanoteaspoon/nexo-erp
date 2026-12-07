import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'

export function ConfirmDemo({ notify }: CatalogItemContext) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ConfirmDialog
        trigger={<Button variant="filled"><Icon name="task_alt" size={17} />Approve order</Button>}
        title="Approve PO-2026-01482?"
        description="The supplier is notified and 1,204 units of Ferrium Ore are reserved at Valley IV — North."
        confirmLabel="Approve"
        onConfirm={() => new Promise<void>((r) => setTimeout(() => { notify({ title: 'Order approved', variant: 'success' }); r() }, 700))}
      />
      <ConfirmDialog
        tone="danger"
        trigger={<Button variant="danger"><Icon name="delete" size={16} />Delete 3 items</Button>}
        title="Delete 3 inventory items?"
        description="Stock history for these SKUs is removed. This can't be undone."
        confirmLabel="Delete items"
        onConfirm={() => notify({ title: '3 items deleted' })}
      />
    </div>
  )
}

export function EmptyStateDemo() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-2xl bg-surface-container-low">
        <EmptyState
          icon="inventory_2"
          title="No purchase orders yet"
          description="Orders you create or import show up here, grouped by supplier."
          action={
            <>
              <Button variant="filled" size="md"><Icon name="add" size={17} />New order</Button>
              <Button variant="surface" size="md">Import CSV</Button>
            </>
          }
        />
      </div>
      <div className="rounded-2xl bg-surface-container-low">
        <EmptyState size="sm" icon="search_off" title="No results for “tachyon”" description="Check the spelling or search by SKU." />
      </div>
    </div>
  )
}

export function PaginationDemo() {
  const [page, setPage] = React.useState(5)
  const [size, setSize] = React.useState(25)
  const total = 1_482
  return (
    <Pagination
      pageIndex={page}
      pageCount={Math.ceil(total / size)}
      pageSize={size}
      totalRows={total}
      onPageChange={setPage}
      onPageSizeChange={(n) => {
        setSize(n)
        setPage(0)
      }}
    />
  )
}

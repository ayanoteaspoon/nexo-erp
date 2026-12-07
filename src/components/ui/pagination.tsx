import { cn } from '@/lib/utils'
import { Button } from './button'
import { Icon } from './icon'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'

export interface PaginationProps {
  /** Zero-based. */
  pageIndex: number
  pageCount: number
  pageSize: number
  totalRows: number
  onPageChange: (pageIndex: number) => void
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: number[]
  className?: string
}

/** 1 … 4 5 [6] 7 8 … 20 — always 7 slots so the control never changes width. */
function pageWindow(current: number, count: number): Array<number | 'gap'> {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i)
  if (current < 4) return [0, 1, 2, 3, 4, 'gap', count - 1]
  if (current > count - 5) return [0, 'gap', count - 5, count - 4, count - 3, count - 2, count - 1]
  return [0, 'gap', current - 1, current, current + 1, 'gap', count - 1]
}

export function Pagination({
  pageIndex,
  pageCount,
  pageSize,
  totalRows,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  className,
}: PaginationProps) {
  const count = Math.max(pageCount, 1)
  const from = totalRows === 0 ? 0 : pageIndex * pageSize + 1
  const to = Math.min(totalRows, (pageIndex + 1) * pageSize)
  const fmt = (n: number) => n.toLocaleString()

  return (
    <nav aria-label="Pagination" className={cn('flex flex-wrap items-center justify-between gap-3 text-[12.5px]', className)}>
      <div className="flex items-center gap-3 text-on-surface-variant">
        {onPageSizeChange && (
          <label className="flex items-center gap-2">
            <span>Rows per page</span>
            <Select value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
              <SelectTrigger className="h-8 w-[76px] py-0 text-[12.5px]" aria-label="Rows per page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="min-w-[5rem]">
                {pageSizeOptions.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        )}
        <span className="tabular-nums" aria-live="polite">
          {fmt(from)}–{fmt(to)} of {fmt(totalRows)}
        </span>
      </div>

      <div className="flex items-center gap-0.5">
        <Button variant="ghost" size="icon-sm" className="rounded-lg" aria-label="Previous page" disabled={pageIndex === 0} onClick={() => onPageChange(pageIndex - 1)}>
          <Icon name="chevron_left" size={18} />
        </Button>
        {pageWindow(pageIndex, count).map((p, i) =>
          p === 'gap' ? (
            <span key={`gap-${i}`} className="w-7 text-center text-on-surface-muted" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-label={`Page ${p + 1}`}
              aria-current={p === pageIndex ? 'page' : undefined}
              className={cn(
                'h-(--btn-sm) min-w-(--btn-sm) cursor-pointer rounded-lg px-1.5 text-[12.5px] font-medium tabular-nums transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink',
                p === pageIndex
                  ? 'bg-primary-container text-on-primary-container inset-ring inset-ring-primary-container-edge'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              )}
            >
              {p + 1}
            </button>
          )
        )}
        <Button variant="ghost" size="icon-sm" className="rounded-lg" aria-label="Next page" disabled={pageIndex >= count - 1} onClick={() => onPageChange(pageIndex + 1)}>
          <Icon name="chevron_right" size={18} />
        </Button>
      </div>
    </nav>
  )
}

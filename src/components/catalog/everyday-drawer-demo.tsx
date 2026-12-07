import * as React from 'react'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'
import { Button } from '@/components/ui/button'
import { CopyField } from '@/components/ui/copy-button'
import { Drawer } from '@/components/ui/drawer'
import { Icon } from '@/components/ui/icon'
import { SegmentedControl } from '@/components/ui/segmented-control'

export function BottomDrawerDemo({ notify }: CatalogItemContext) {
  const [open, setOpen] = React.useState(false)
  const [exportFmt, setExportFmt] = React.useState<'csv' | 'json' | 'parquet'>('csv')

  return (
    <div className="space-y-3">
      <p className="text-xs text-on-surface-variant">
        Mobile-first bottom sheet with grab handle, pointer swipe-down dismissal, safe-area inset padding, and Radix Dialog focus trapping.
      </p>
      <Drawer.Root open={open} onOpenChange={setOpen}>
        <Drawer.Trigger asChild>
          <Button variant="surface">
            <Icon name="bottom_sheets" size={17} />
            Open bottom drawer
          </Button>
        </Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Export telemetry snapshot</Drawer.Title>
            <Drawer.Description>
              Swipe the handle downward or press Escape to dismiss.
            </Drawer.Description>
          </Drawer.Header>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <span className="type-label block text-on-surface-muted">Format</span>
              <SegmentedControl
                value={exportFmt}
                onChange={setExportFmt}
                options={[
                  { value: 'csv', label: 'CSV' },
                  { value: 'json', label: 'JSON' },
                  { value: 'parquet', label: 'Parquet' },
                ]}
              />
            </div>
            <CopyField value={`curl -s https://api.signal.dev/v1/export?format=${exportFmt}`} />
          </div>

          <Drawer.Footer>
            <Drawer.Close asChild>
              <Button variant="neutral">Cancel</Button>
            </Drawer.Close>
            <Button
              variant="filled"
              onClick={() => {
                setOpen(false)
                notify({ title: `Exporting ${exportFmt.toUpperCase()} snapshot…`, variant: 'success' })
              }}
            >
              <Icon name="download" size={16} />
              Export {exportFmt.toUpperCase()}
            </Button>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
    </div>
  )
}

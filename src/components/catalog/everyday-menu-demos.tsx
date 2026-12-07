import * as React from 'react'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Icon } from '@/components/ui/icon'

interface FileRow {
  id: string
  name: string
  icon: string
  size: string
}

const FILES: FileRow[] = [
  { id: 'q3', name: 'q3-forecast.xlsx', icon: 'table_chart', size: '184 KB' },
  { id: 'spec', name: 'reactor-spec.pdf', icon: 'picture_as_pdf', size: '2.1 MB' },
  { id: 'log', name: 'shift-log-1129.txt', icon: 'description', size: '12 KB' },
]

const FOLDERS = ['Operations', 'Engineering', 'Archive']

export function ContextMenuDemo({ notify }: CatalogItemContext) {
  const [pinned, setPinned] = React.useState<Set<string>>(() => new Set(['q3']))

  return (
    <div className="space-y-3">
      <p className="text-xs text-on-surface-variant">Right-click a row (long-press on touch). Same rows and surface as the dropdown menu.</p>
      <ul className="overflow-hidden rounded-2xl ring-1 ring-outline-variant">
        {FILES.map((f) => (
          <ContextMenu key={f.id}>
            <ContextMenuTrigger asChild>
              <li className="flex cursor-context-menu select-none items-center gap-3 border-b border-outline-variant px-3.5 py-2.5 last:border-b-0 hover:bg-surface-container-high data-[state=open]:bg-surface-container-high">
                <Icon name={f.icon} size={18} className="text-on-surface-variant" />
                <span className="min-w-0 flex-1 truncate text-[13px] text-on-surface">{f.name}</span>
                {pinned.has(f.id) && <Icon name="keep" size={15} className="text-primary-ink" />}
                <span className="font-mono text-[11px] text-on-surface-muted">{f.size}</span>
              </li>
            </ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuLabel>{f.name}</ContextMenuLabel>
              <ContextMenuItem onSelect={() => notify({ title: `Opened ${f.name}` })}>
                <Icon name="open_in_new" size={16} /> Open
                <ContextMenuShortcut>↵</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuItem onSelect={() => notify({ title: `Renaming ${f.name}` })}>
                <Icon name="edit" size={16} /> Rename
                <ContextMenuShortcut>F2</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuItem onSelect={() => notify({ title: `Duplicated ${f.name}` })}>
                <Icon name="content_copy" size={16} /> Duplicate
                <ContextMenuShortcut>Ctrl D</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <Icon name="drive_file_move" size={16} /> Move to
                </ContextMenuSubTrigger>
                <ContextMenuSubContent>
                  {FOLDERS.map((folder) => (
                    <ContextMenuItem key={folder} onSelect={() => notify({ title: `Moved ${f.name} to ${folder}`, variant: 'success' })}>
                      <Icon name="folder" size={16} /> {folder}
                    </ContextMenuItem>
                  ))}
                </ContextMenuSubContent>
              </ContextMenuSub>
              <ContextMenuCheckboxItem
                checked={pinned.has(f.id)}
                onCheckedChange={(on) =>
                  setPinned((prev) => {
                    const next = new Set(prev)
                    if (on) next.add(f.id)
                    else next.delete(f.id)
                    return next
                  })
                }
              >
                Pin to top
              </ContextMenuCheckboxItem>
              <ContextMenuSeparator />
              <ContextMenuItem destructive onSelect={() => notify({ title: `Deleted ${f.name}`, variant: 'danger' })}>
                <Icon name="delete" size={16} /> Delete
                <ContextMenuShortcut>Del</ContextMenuShortcut>
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ))}
      </ul>
    </div>
  )
}

const PEOPLE = {
  perlica: { name: 'Perlica Vance', initials: 'PV', role: 'Shift supervisor · Valley IV', status: 'On site', open: 12, closed: 148 },
  chen: { name: 'Chen Okafor', initials: 'CO', role: 'Logistics lead · Outpost 7', status: 'Remote', open: 4, closed: 96 },
} as const

function PersonCard({ id }: { id: keyof typeof PEOPLE }) {
  const p = PEOPLE[id]
  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <button
          type="button"
          className="cursor-pointer rounded font-medium text-primary-ink underline decoration-primary-ink/40 underline-offset-2 hover:decoration-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
        >
          @{p.name.split(' ')[0]}
        </button>
      </HoverCardTrigger>
      <HoverCardContent>
        <div className="flex gap-3">
          <Avatar className="h-10 w-10">
            <AvatarFallback>{p.initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-on-surface">{p.name}</p>
            <p className="text-xs text-on-surface-variant">{p.role}</p>
            <Badge variant="surface" className="mt-1.5">
              {p.status}
            </Badge>
          </div>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-outline-variant pt-3">
          <div>
            <dt className="type-label text-on-surface-muted">Open tickets</dt>
            <dd className="type-display text-lg text-on-surface">{p.open}</dd>
          </div>
          <div>
            <dt className="type-label text-on-surface-muted">Closed</dt>
            <dd className="type-display text-lg text-on-surface">{p.closed}</dd>
          </div>
        </dl>
      </HoverCardContent>
    </HoverCard>
  )
}

export function HoverCardDemo() {
  return (
    <div className="space-y-3">
      <p className="text-xs text-on-surface-variant">Hover or press a mention or record ID, whichever comes first. A press pins the card until you press again, tap outside or hit Escape.</p>
      <p className="rounded-2xl bg-surface-container-high px-4 py-3 text-[13px] leading-relaxed text-on-surface">
        <PersonCard id="perlica" /> approved the coolant swap on{' '}
        <HoverCard>
          <HoverCardTrigger asChild>
            <button
              type="button"
              className="cursor-pointer rounded font-mono text-[12px] text-primary-ink underline decoration-primary-ink/40 underline-offset-2 hover:decoration-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
            >
              WO-4471
            </button>
          </HoverCardTrigger>
          <HoverCardContent className="w-64">
            <p className="type-label text-on-surface-muted">Work order</p>
            <p className="mt-0.5 text-[14px] font-semibold text-on-surface">Coolant loop B swap</p>
            <p className="mt-1 text-xs text-on-surface-variant">Scheduled Dec 02 · 02:00–04:00 · Reactor hall 3</p>
            <div className="mt-2.5 flex gap-1.5">
              <Badge variant="success">Approved</Badge>
              <Badge variant="surface">Priority 2</Badge>
            </div>
          </HoverCardContent>
        </HoverCard>{' '}
        and handed the follow-up to <PersonCard id="chen" />.
      </p>
    </div>
  )
}

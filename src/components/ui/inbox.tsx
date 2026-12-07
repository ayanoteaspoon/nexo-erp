import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

/* -------------------------------------------------------------------------- */
/* { state, actions, meta } contract                                           */
/*                                                                             */
/* Inbox parts only read this. Where notifications live (local state, a        */
/* websocket feed, a server query) is decided by whoever renders the Provider. */
/* -------------------------------------------------------------------------- */

export type InboxTone = 'default' | 'success' | 'warning' | 'danger'

export interface InboxItem {
  id: string
  title: string
  body?: string
  /** Display string, e.g. "2m" or "Yesterday". */
  time: string
  icon?: string
  tone?: InboxTone
  read: boolean
  /** Section heading the item is listed under, e.g. "Today". */
  group?: string
}

export interface InboxState {
  items: InboxItem[]
}

export interface InboxActions {
  markRead: (id: string, read?: boolean) => void
  markAllRead: () => void
  dismiss: (id: string) => void
  /** Called when an item is activated (click/Enter). Marks it read first. */
  open?: (item: InboxItem) => void
}

export interface InboxMeta {
  /** Accessible name and header title. */
  title?: string
}

interface InboxView {
  filter: 'all' | 'unread'
  setFilter: (f: 'all' | 'unread') => void
}

const StateContext = React.createContext<InboxState | null>(null)
const ActionsContext = React.createContext<InboxActions | null>(null)
const MetaContext = React.createContext<InboxMeta>({})
const ViewContext = React.createContext<InboxView | null>(null)

function useRequired<T>(ctx: React.Context<T | null>): T {
  const v = React.useContext(ctx)
  if (!v) throw new Error('Inbox parts must be rendered inside <Inbox.Provider>.')
  return v
}

export function useInbox() {
  return {
    state: useRequired(StateContext),
    actions: useRequired(ActionsContext),
    meta: React.useContext(MetaContext),
  }
}

/** Ephemeral in-memory backend. Swap for any hook returning the same shape. */
export function useLocalInbox(initial: InboxItem[] | (() => InboxItem[]), onOpen?: (item: InboxItem) => void) {
  const [items, setItems] = React.useState(initial)
  const onOpenRef = React.useRef(onOpen)
  onOpenRef.current = onOpen
  const actions = React.useMemo<InboxActions>(
    () => ({
      markRead: (id, read = true) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, read } : x))),
      markAllRead: () => setItems((xs) => (xs.some((x) => !x.read) ? xs.map((x) => ({ ...x, read: true })) : xs)),
      dismiss: (id) => setItems((xs) => xs.filter((x) => x.id !== id)),
      open: (item) => onOpenRef.current?.(item),
    }),
    []
  )
  const state = React.useMemo(() => ({ items }), [items])
  return { state, actions, setItems }
}

export interface InboxProviderProps {
  state: InboxState
  actions: InboxActions
  meta?: InboxMeta
  children: React.ReactNode
}

function InboxProvider({ state, actions, meta, children }: InboxProviderProps) {
  const [filter, setFilter] = React.useState<'all' | 'unread'>('all')
  const view = React.useMemo(() => ({ filter, setFilter }), [filter])
  const stableMeta = React.useMemo(() => meta ?? {}, [meta])
  return (
    <MetaContext.Provider value={stableMeta}>
      <ActionsContext.Provider value={actions}>
        <StateContext.Provider value={state}>
          <ViewContext.Provider value={view}>{children}</ViewContext.Provider>
        </StateContext.Provider>
      </ActionsContext.Provider>
    </MetaContext.Provider>
  )
}

function useUnreadCount() {
  const { items } = useRequired(StateContext)
  return React.useMemo(() => items.reduce((n, x) => n + (x.read ? 0 : 1), 0), [items])
}

/* -------------------------------------------------------------------------- */
/* Popover shell (optional: the panel parts also work in a page or Sheet)      */
/* -------------------------------------------------------------------------- */

const InboxPopover = Popover

function InboxTrigger({ className, label = 'Notifications' }: { className?: string; label?: string }) {
  const unread = useUnreadCount()
  return (
    <PopoverTrigger
      aria-label={unread ? `${label}, ${unread} unread` : label}
      className={cn(
        'relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-highest hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink data-[state=open]:bg-surface-container-highest data-[state=open]:text-on-surface',
        className
      )}
    >
      <Icon name="notifications" size={20} filled={unread > 0} />
      <InboxUnreadBadge className="absolute -right-0.5 -top-0.5" />
    </PopoverTrigger>
  )
}

function InboxUnreadBadge({ className }: { className?: string }) {
  const unread = useUnreadCount()
  if (!unread) return null
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 font-mono text-[10.5px] font-bold tabular-nums text-on-primary ring-2 ring-surface',
        className
      )}
    >
      {unread > 99 ? '99+' : unread}
    </span>
  )
}

function InboxPanel({ className, ...props }: React.ComponentPropsWithoutRef<typeof PopoverContent>) {
  const { title = 'Notifications' } = React.useContext(MetaContext)
  return (
    <PopoverContent
      align="end"
      collisionPadding={8}
      aria-label={title}
      className={cn('flex max-h-[min(32rem,var(--radix-popover-content-available-height,80dvh))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden p-0', className)}
      {...props}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* Panel parts                                                                 */
/* -------------------------------------------------------------------------- */

function InboxHeader({ className, children }: { className?: string; children?: React.ReactNode }) {
  const { title = 'Notifications' } = React.useContext(MetaContext)
  return (
    <div className={cn('flex items-center gap-2 border-b border-outline-variant px-4 py-3', className)}>
      <h2 className="type-display text-[15px] text-on-surface">{title}</h2>
      <div className="ml-auto flex items-center gap-1">{children}</div>
    </div>
  )
}

function InboxFilter({ className }: { className?: string }) {
  const { filter, setFilter } = useRequired(ViewContext)
  const unread = useUnreadCount()
  const tab = (id: 'all' | 'unread', label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={filter === id}
      onClick={() => setFilter(id)}
      className={cn(
        'h-7 cursor-pointer rounded-full px-3 text-[12px] font-medium transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink',
        filter === id ? 'bg-nav-active text-on-nav-active' : 'text-on-surface-variant hover:bg-surface-container-highest'
      )}
    >
      {label}
    </button>
  )
  return (
    <div role="tablist" aria-label="Filter notifications" className={cn('flex gap-1 px-3 pt-2.5', className)}>
      {tab('all', 'All')}
      {tab('unread', unread ? `Unread · ${unread}` : 'Unread')}
    </div>
  )
}

function InboxMarkAllRead({ className }: { className?: string }) {
  const { markAllRead } = useRequired(ActionsContext)
  const unread = useUnreadCount()
  return (
    <button
      type="button"
      onClick={markAllRead}
      disabled={!unread}
      className={cn(
        'inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-primary-ink transition-colors duration-100 hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink disabled:cursor-default disabled:text-on-surface-muted disabled:hover:bg-transparent',
        className
      )}
    >
      <Icon name="done_all" size={15} />
      Mark all read
    </button>
  )
}

const TONE_ICON: Record<InboxTone, string> = {
  default: 'bg-surface-container-highest text-on-surface-variant',
  success: 'bg-tertiary-container text-on-tertiary-container',
  warning: 'bg-warning-container text-on-warning-container',
  danger: 'bg-danger-container text-on-danger-container',
}

export interface InboxListProps {
  className?: string
  /** Custom row; defaults to <Inbox.Item />. */
  children?: (item: InboxItem) => React.ReactNode
  /** Shown when the (filtered) list is empty; defaults to <Inbox.Empty />. */
  empty?: React.ReactNode
}

function InboxList({ className, children, empty }: InboxListProps) {
  const { items } = useRequired(StateContext)
  const view = React.useContext(ViewContext)
  const shown = view?.filter === 'unread' ? items.filter((x) => !x.read) : items

  const groups = React.useMemo(() => {
    const map = new Map<string, InboxItem[]>()
    for (const item of shown) {
      const key = item.group ?? ''
      const list = map.get(key)
      if (list) list.push(item)
      else map.set(key, [item])
    }
    return [...map]
  }, [shown])

  if (shown.length === 0) return <>{empty ?? <InboxEmpty />}</>

  return (
    <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain py-1.5', className)}>
      {groups.map(([group, list]) => (
        <section key={group || '_'} aria-label={group || undefined}>
          {group && <h3 className="px-4 pb-1 pt-2.5 type-label text-on-surface-muted">{group}</h3>}
          <ul className="px-1.5">
            {list.map((item) => (
              <li key={item.id}>{children ? children(item) : <InboxRow item={item} />}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function InboxRow({ item, className }: { item: InboxItem; className?: string }) {
  const actions = useRequired(ActionsContext)
  const activate = () => {
    if (!item.read) actions.markRead(item.id)
    actions.open?.(item)
  }
  return (
    <div
      className={cn(
        'group/row relative flex gap-3 rounded-xl px-2.5 py-2.5 transition-colors duration-75 hover:bg-surface-container-high has-[>button:focus-visible]:bg-surface-container-high',
        className
      )}
    >
      <button
        type="button"
        onClick={activate}
        className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
        aria-label={`${item.read ? '' : 'Unread: '}${item.title}${item.body ? `. ${item.body}` : ''}. ${item.time}`}
      />
      <span
        className={cn(
          'pointer-events-none flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          TONE_ICON[item.tone ?? 'default']
        )}
      >
        <Icon name={item.icon ?? 'notifications'} size={16} />
      </span>
      <div className="pointer-events-none min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={cn('min-w-0 flex-1 truncate text-[13px]', item.read ? 'text-on-surface-variant' : 'font-semibold text-on-surface')}>
            {item.title}
          </p>
          <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-on-surface-muted">{item.time}</span>
          <span
            aria-hidden="true"
            className={cn('h-2 w-2 shrink-0 rounded-full bg-primary-ink transition-opacity duration-100', item.read && 'opacity-0')}
          />
        </div>
        {item.body && <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-on-surface-variant">{item.body}</p>}
        {/* Fine pointers: floats over the time on hover/focus. Touch: always visible, in flow under the body. */}
        <div
          className={cn(
            'pointer-events-auto absolute right-2 top-2 flex gap-0.5 rounded-full bg-surface-container-high p-0.5 opacity-0 transition-opacity duration-100 group-hover/row:opacity-100 focus-within:opacity-100',
            'pointer-coarse:static pointer-coarse:-ml-1 pointer-coarse:mt-1 pointer-coarse:w-fit pointer-coarse:bg-transparent pointer-coarse:p-0 pointer-coarse:opacity-100'
          )}
        >
          <RowAction
            icon={item.read ? 'mark_email_unread' : 'drafts'}
            label={item.read ? 'Mark as unread' : 'Mark as read'}
            onClick={() => actions.markRead(item.id, !item.read)}
          />
          <RowAction icon="close" label="Dismiss" onClick={() => actions.dismiss(item.id)} />
        </div>
      </div>
    </div>
  )
}

function RowAction({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
    >
      <Icon name={icon} size={14} />
    </button>
  )
}

function InboxEmpty({ className, children }: { className?: string; children?: React.ReactNode }) {
  const view = React.useContext(ViewContext)
  return (
    <div className={cn('flex flex-col items-center gap-2 px-6 py-10 text-center', className)}>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant">
        <Icon name="notifications_off" size={20} />
      </span>
      <p className="text-[13px] font-medium text-on-surface">
        {children ?? (view?.filter === 'unread' ? 'No unread notifications' : "You're all caught up")}
      </p>
    </div>
  )
}

function InboxFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('border-t border-outline-variant px-3 py-2', className)} {...props} />
}

export const Inbox = {
  Provider: InboxProvider,
  Popover: InboxPopover,
  Trigger: InboxTrigger,
  UnreadBadge: InboxUnreadBadge,
  Panel: InboxPanel,
  Header: InboxHeader,
  Filter: InboxFilter,
  MarkAllRead: InboxMarkAllRead,
  List: InboxList,
  Item: InboxRow,
  Empty: InboxEmpty,
  Footer: InboxFooter,
}

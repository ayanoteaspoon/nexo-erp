import * as React from 'react'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'
import { Banner } from '@/components/ui/banner'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Inbox, useLocalInbox, type InboxItem } from '@/components/ui/inbox'
import { Spinner } from '@/components/ui/spinner'

export function BannerSpinnerDemo({ notify }: CatalogItemContext) {
  const [shown, setShown] = React.useState({ maintenance: true, trial: true, offline: true })
  const [busy, setBusy] = React.useState(false)
  const hide = (key: keyof typeof shown) => (open: boolean) => setShown((s) => ({ ...s, [key]: open }))
  const allHidden = !shown.maintenance && !shown.trial && !shown.offline

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="type-label text-on-surface-muted">Banners</p>

        {/* Full message: icon, text, action, dismiss */}
        <Banner.Root tone="warning" open={shown.maintenance} onOpenChange={hide('maintenance')}>
          <Banner.Icon />
          <Banner.Content title="Maintenance tonight.">Writes pause 02:00–02:30 UTC while the ledger migrates.</Banner.Content>
          <Banner.Actions>
            <Button size="sm" variant="neutral" onClick={() => notify({ title: 'Opened status page' })}>
              Details
            </Button>
          </Banner.Actions>
          <Banner.Dismiss />
        </Banner.Root>

        {/* Promotional: primary action, custom icon */}
        <Banner.Root tone="info" open={shown.trial} onOpenChange={hide('trial')}>
          <Banner.Icon name="workspace_premium" />
          <Banner.Content title="3 days left in your trial.">Keep dashboards and exports after Dec 02.</Banner.Content>
          <Banner.Actions>
            <Button size="sm" variant="filled" onClick={() => notify({ title: 'Upgrade flow opened', variant: 'success' })}>
              Upgrade
            </Button>
          </Banner.Actions>
          <Banner.Dismiss />
        </Banner.Root>

        {/* Non-dismissible system state: no Dismiss part, a spinner instead of an icon */}
        <Banner.Root tone="surface" open={shown.offline}>
          <Spinner size={18} />
          <Banner.Content title="Reconnecting…">Changes are saved locally and will sync.</Banner.Content>
          <Banner.Actions>
            <Button size="sm" variant="ghost" onClick={() => setShown((s) => ({ ...s, offline: false }))}>
              Hide
            </Button>
          </Banner.Actions>
        </Banner.Root>

        {allHidden && (
          <Button size="sm" variant="surface" onClick={() => setShown({ maintenance: true, trial: true, offline: true })}>
            <Icon name="replay" size={16} /> Show banners again
          </Button>
        )}
      </div>

      <div className="space-y-2">
        <p className="type-label text-on-surface-muted">Spinner</p>
        <div className="flex flex-wrap items-center gap-4">
          <Spinner size={14} label="Loading" className="text-on-surface-variant" />
          <Spinner size={20} label="Loading" className="text-primary-ink" />
          <Spinner size={28} label="Loading" className="text-on-surface" />
          <Button
            variant="filled"
            disabled={busy}
            onClick={() => {
              setBusy(true)
              window.setTimeout(() => {
                setBusy(false)
                notify({ title: 'Report generated', variant: 'success' })
              }, 1400)
            }}
          >
            {busy && <Spinner />}
            {busy ? 'Generating…' : 'Generate report'}
          </Button>
        </div>
      </div>
    </div>
  )
}

const SEED: InboxItem[] = [
  { id: 'n1', group: 'Today', title: 'Deploy succeeded', body: 'protocol-apds@2060231 is live on Pages.', time: '4m', icon: 'rocket_launch', tone: 'success', read: false },
  { id: 'n2', group: 'Today', title: 'Perlica mentioned you', body: '“Can you confirm the coolant loop B window before 02:00?”', time: '38m', icon: 'alternate_email', read: false },
  { id: 'n3', group: 'Today', title: 'Stock below threshold', body: 'Originium shards at 8% in Outpost 7.', time: '2h', icon: 'inventory_2', tone: 'warning', read: false },
  { id: 'n4', group: 'Earlier', title: 'Payment failed', body: 'Card ending 4471 was declined. Update billing to avoid a pause.', time: 'Mon', icon: 'credit_card_off', tone: 'danger', read: true },
  { id: 'n5', group: 'Earlier', title: 'Weekly report ready', time: 'Sun', icon: 'summarize', read: true },
]

export function InboxDemo({ notify }: CatalogItemContext) {
  const inbox = useLocalInbox(SEED, (item) => notify({ title: `Opened “${item.title}”` }))
  const [n, setN] = React.useState(0)
  const push = () => {
    setN((x) => x + 1)
    inbox.setItems((xs) => [
      { id: `new-${Date.now()}`, group: 'Today', title: `Build #${412 + n} finished`, body: 'All 27 checks passed.', time: 'now', icon: 'check_circle', tone: 'success', read: false },
      ...xs,
    ])
  }

  return (
    <Inbox.Provider state={inbox.state} actions={inbox.actions} meta={INBOX_META}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <p className="type-label text-on-surface-muted">In a popover</p>
          <div className="flex items-center gap-2 rounded-2xl bg-surface-container-high px-3 py-2">
            <span className="type-display text-[13px] text-on-surface">Operations</span>
            <span className="ml-auto" />
            <Button size="sm" variant="surface" onClick={push}>
              <Icon name="add_alert" size={16} /> Push one
            </Button>
            <Inbox.Popover>
              <Inbox.Trigger />
              <Inbox.Panel>
                <Inbox.Header>
                  <Inbox.MarkAllRead />
                </Inbox.Header>
                <Inbox.Filter />
                <Inbox.List />
                <Inbox.Footer>
                  <Button size="sm" variant="ghost" className="w-full" onClick={() => notify({ title: 'Opened notification settings' })}>
                    <Icon name="settings" size={16} /> Notification settings
                  </Button>
                </Inbox.Footer>
              </Inbox.Panel>
            </Inbox.Popover>
          </div>
          <p className="text-xs text-on-surface-variant">
            Same provider, two surfaces: the panel on the right reads the identical state, so marking read in one updates both.
          </p>
        </div>

        <div className="space-y-3">
          <p className="type-label text-on-surface-muted">Inline (page or sheet)</p>
          <div className="flex h-80 flex-col overflow-hidden rounded-2xl ring-1 ring-outline-variant">
            <Inbox.Header>
              <Inbox.MarkAllRead />
            </Inbox.Header>
            <Inbox.List />
          </div>
        </div>
      </div>
    </Inbox.Provider>
  )
}

const INBOX_META = { title: 'Notifications' }

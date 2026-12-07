import { useState } from 'react'
import { Icon } from '@/components/ui/icon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { ChipGroup, type ChipItem } from '@/components/ui/chip'

const INITIAL_GROUP_CHIPS: ChipItem[] = [
  { id: 'valley-iv', label: 'Valley IV', icon: 'location_on', variant: 'tonal' },
  { id: 'streaming', label: 'Streaming', icon: 'bolt' },
  { id: 'low-latency', label: 'Low latency', variant: 'success' },
  { id: 'json-schema', label: 'JSON Schema', icon: 'data_object' },
  { id: 'code-exec', label: 'Code Exec', icon: 'code' },
  { id: 'grounding', label: 'Grounding', icon: 'search' },
  { id: 'audit-log', label: 'Audit log', variant: 'outlined' },
]

const EXTRA_GROUP_CHIPS: ChipItem[] = [
  { id: 'wuling', label: 'Wuling Depot', icon: 'warehouse', variant: 'tonal' },
  { id: 'canary', label: 'Canary', variant: 'warning' },
  { id: 'rate-limit', label: 'Rate guard', variant: 'danger' },
  { id: 'cache', label: 'Prompt cache', icon: 'cached' },
]

const DASHBOARD_BADGES: ChipItem[] = [
  { id: 'live', label: 'Live · 118ms', icon: 'check_circle', variant: 'success' },
  { id: 'eu-west', label: 'EU-West', variant: 'surface' },
  { id: 'v2-5', label: 'v2.5', variant: 'outlined' },
  { id: 'soc2', label: 'SOC2', icon: 'verified_user', variant: 'tonal' },
  { id: 'gpu', label: 'H100 ×4', variant: 'surface' },
  { id: 'canary-b', label: 'Canary 10%', variant: 'warning' },
  { id: 'audit-b', label: 'Audited', variant: 'outlined' },
]

export function ButtonsDemo() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="filled">
          <Icon name="check" size={17} />
          Confirm
        </Button>
        <Button variant="neutral">Cancel</Button>
        <Button variant="tonal">
          <Icon name="code" size={16} />
          Tonal
        </Button>
        <Button variant="surface">Surface</Button>
        <Button variant="outlined">Outlined</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">
          <Icon name="delete" size={16} />
          Danger
        </Button>
      </div>
      <Separator />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="filled" size="sm">
          Small
        </Button>
        <Button variant="filled" size="md">
          Medium
        </Button>
        <Button variant="filled" size="lg">
          Large
        </Button>
        <Button variant="tonal" size="icon" aria-label="Sparkle">
          <Icon name="auto_awesome" size={18} />
        </Button>
        <Button variant="surface" size="icon" aria-label="Settings">
          <Icon name="tune" size={18} />
        </Button>
        <Button variant="filled" disabled>
          Disabled
        </Button>
      </div>
    </div>
  )
}

export function SegmentedDemo() {
  const [segment, setSegment] = useState<'flash' | 'pro' | 'ultra'>('pro')
  const [chips, setChips] = useState(['Streaming', 'Grounding', 'JSON Schema', 'Code Exec'])
  return (
    <div className="space-y-4">
      <SegmentedControl
        value={segment}
        onChange={setSegment}
        options={[
          { value: 'flash', label: 'Flash', icon: 'bolt' },
          { value: 'pro', label: 'Pro', icon: 'auto_awesome' },
          { value: 'ultra', label: 'Ultra', icon: 'psychology' },
        ]}
      />
      <Separator />
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="tonal">Tonal</Badge>
        <Badge variant="surface">Surface</Badge>
        <Badge variant="success">Live · 118ms</Badge>
        <Badge variant="warning">Preview</Badge>
        <Badge variant="danger">Rate limit</Badge>
        <Badge variant="outlined">v2.5</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <ChipGroup
          label="Active filters"
          max={10}
          items={chips.map((c) => ({ id: c, label: c }))}
          onRemove={(id) => setChips((prev) => prev.filter((c) => c !== id))}
        />
        {chips.length < 4 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setChips(['Streaming', 'Grounding', 'JSON Schema', 'Code Exec'])}
          >
            Reset chips
          </Button>
        )}
      </div>
    </div>
  )
}

export function ChipGroupDemo() {
  const [groupChips, setGroupChips] = useState<ChipItem[]>(INITIAL_GROUP_CHIPS)
  const [maxShown, setMaxShown] = useState<'2' | '3' | '4'>('3')

  const nextExtra = EXTRA_GROUP_CHIPS.find((c) => !groupChips.some((g) => g.id === c.id))
  const isModified =
    groupChips.length !== INITIAL_GROUP_CHIPS.length ||
    groupChips.some((c, i) => INITIAL_GROUP_CHIPS[i]?.id !== c.id)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="type-label text-on-surface-muted">Visible (N)</span>
          <SegmentedControl
            value={maxShown}
            onChange={setMaxShown}
            options={[
              { value: '2', label: '2' },
              { value: '3', label: '3' },
              { value: '4', label: '4' },
            ]}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="surface"
            size="sm"
            disabled={!nextExtra}
            onClick={() => nextExtra && setGroupChips((prev) => [...prev, nextExtra])}
          >
            <Icon name="add" size={15} />
            Add chip
          </Button>
          {isModified && (
            <Button variant="ghost" size="sm" onClick={() => setGroupChips(INITIAL_GROUP_CHIPS)}>
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="type-label text-on-surface-muted">Removable filter chips ({groupChips.length})</p>
        <div className="flex min-h-8 flex-wrap items-center rounded-xl bg-surface-container/60 px-3 py-2">
          <ChipGroup
            label="Active dashboard tags"
            max={Number(maxShown)}
            items={groupChips}
            onRemove={(id) => setGroupChips((prev) => prev.filter((c) => c.id !== id))}
          />
          {groupChips.length === 0 && (
            <span className="text-xs text-on-surface-muted">No active chips — click Reset or Add chip.</span>
          )}
        </div>
      </div>

      <Separator />

      <div className="space-y-1.5">
        <p className="type-label text-on-surface-muted">Read-only dashboard badges (N = {maxShown})</p>
        <ChipGroup label="Service status badges" max={Number(maxShown)} items={DASHBOARD_BADGES} />
      </div>
    </div>
  )
}

export function InputsDemo() {
  return (
    <div className="space-y-3">
      <Input leadingIcon="search" pill placeholder="Search saved prompts or models..." />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Input leadingIcon="key" type="password" defaultValue="AIzaSyDemoKeyValue" />
        <Input error trailingIcon="error" defaultValue="Invalid schema syntax" />
      </div>
      <Textarea
        rows={2}
        placeholder="Write optional system instructions for the model..."
      />
    </div>
  )
}

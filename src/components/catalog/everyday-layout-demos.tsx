import * as React from 'react'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'
import { Badge } from '@/components/ui/badge'
import { Stepper, Timeline } from '@/components/ui/stepper'
import { TreeView, type TreeNode } from '@/components/ui/tree-view'

export function StepperTimelineDemo({ notify }: CatalogItemContext) {
  const [step, setStep] = React.useState(1)

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="space-y-3 lg:col-span-3">
        <p className="type-label text-on-surface-muted">Compound Stepper</p>
        <Stepper.Root step={step} onStepChange={setStep} count={3}>
          <Stepper.List>
            <Stepper.Step index={0} title="Source" description="Select repo" />
            <Stepper.Step index={1} title="Verify" description="Run checks" />
            <Stepper.Step index={2} title="Deploy" description="Ship live" />
          </Stepper.List>

          <Stepper.Content index={0}>
            <p className="text-[13px] font-medium text-on-surface">1. Connect repository</p>
            <p className="mt-1 text-xs text-on-surface-variant">
              Branch <code className="font-mono text-on-surface">main</code> selected with Vite production target.
            </p>
          </Stepper.Content>
          <Stepper.Content index={1}>
            <p className="text-[13px] font-medium text-on-surface">2. Pre-flight verification</p>
            <p className="mt-1 text-xs text-on-surface-variant">
              TypeScript strict check, dark/light visual smoke tests, and zero-overflow checks passed.
            </p>
          </Stepper.Content>
          <Stepper.Content index={2}>
            <p className="text-[13px] font-medium text-on-surface">3. Ready to deploy</p>
            <p className="mt-1 text-xs text-on-surface-variant">
              Click Deploy to publish the static bundle to edge nodes.
            </p>
          </Stepper.Content>

          <Stepper.Actions
            finishLabel="Deploy"
            onFinish={() => notify({ title: 'Deployment queued for production', variant: 'success' })}
          />
        </Stepper.Root>
      </div>

      <div className="space-y-3 lg:col-span-2">
        <p className="type-label text-on-surface-muted">Activity Timeline</p>
        <Timeline.Root>
          <Timeline.Item
            icon="check"
            tone="success"
            title="Production build passed"
            timestamp="2m ago"
            description="52 primitives compiled cleanly in 7.4s."
          />
          <Timeline.Item
            icon="upload_file"
            tone="tonal"
            title="Added FileUpload & Composer"
            timestamp="18m ago"
            description="Compound { state, actions, meta } providers."
          />
          <Timeline.Item
            icon="schedule"
            tone="warning"
            title="Perf pass scheduled"
            timestamp="03:52"
            description="Isolated worktree benchmark run."
            last
          />
        </Timeline.Root>
      </div>
    </div>
  )
}

const SAMPLE_TREE: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'ui',
        label: 'components/ui',
        meta: '52 files',
        children: [
          { id: 'composer', label: 'composer.tsx', icon: 'code', meta: '12 KB' },
          { id: 'file-upload', label: 'file-upload.tsx', icon: 'code', meta: '16 KB' },
          { id: 'chip', label: 'chip.tsx', icon: 'code', meta: '8 KB' },
          { id: 'data-table', label: 'data-table.tsx', icon: 'table_chart', meta: '21 KB' },
        ],
      },
      {
        id: 'data',
        label: 'data',
        children: [
          { id: 'theme', label: 'theme.ts', icon: 'palette', meta: '2 KB' },
          { id: 'nav', label: 'navigation.ts', icon: 'menu', meta: '1 KB' },
        ],
      },
    ],
  },
  { id: 'agents', label: 'AGENTS.md', icon: 'description', meta: '3 KB' },
]

export function TreeViewDemo() {
  const [selected, setSelected] = React.useState<TreeNode | null>({
    id: 'composer',
    label: 'composer.tsx',
  })

  return (
    <div className="space-y-3">
      <TreeView
        label="Repository files"
        nodes={SAMPLE_TREE}
        defaultExpanded={['src', 'ui']}
        selectedId={selected?.id}
        onSelect={setSelected}
      />
      <div className="flex items-center justify-between text-xs text-on-surface-muted">
        <span>Arrow keys navigate · Left/Right collapse & expand</span>
        {selected && <Badge variant="surface">{selected.label}</Badge>}
      </div>
    </div>
  )
}

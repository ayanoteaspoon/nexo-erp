import { Icon } from '@/components/ui/icon'
import { ResizableGrip, ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'

function Pane({ icon, title, note }: { icon: string; title: string; note: string }) {
  return (
    <div className="flex h-full flex-col gap-1 overflow-hidden p-3">
      <div className="flex items-center gap-2 text-on-surface">
        <Icon name={icon} size={16} className="text-on-surface-variant" />
        <span className="truncate text-[13px] font-medium">{title}</span>
      </div>
      <p className="line-clamp-3 text-xs text-on-surface-variant">{note}</p>
    </div>
  )
}

export function ResizableDemo() {
  return (
    <div className="space-y-3">
      <p className="text-xs text-on-surface-variant">
        Drag a divider or focus it and use the arrow keys. The left pane collapses below 140px; double-click a divider to reset.
      </p>
      <div className="h-72 overflow-hidden rounded-2xl bg-surface-container-low ring-1 ring-outline-variant">
        <ResizablePanelGroup orientation="horizontal">
          <ResizablePanel id="nav" defaultSize="26" minSize="140px" collapsible collapsedSize="0px">
            <Pane icon="folder_open" title="Explorer" note="Collapsible side panel with a pixel minimum." />
          </ResizablePanel>
          <ResizableHandle>
            <ResizableGrip />
          </ResizableHandle>
          <ResizablePanel id="main" minSize="30">
            <ResizablePanelGroup orientation="vertical">
              <ResizablePanel id="editor" defaultSize="62" minSize="25">
                <Pane icon="code" title="Editor" note="Nested vertical group; each group sizes independently." />
              </ResizablePanel>
              <ResizableHandle />
              <ResizablePanel id="console" minSize="20">
                <Pane icon="terminal" title="Console" note="A plain 1px handle without a grip." />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
          <ResizableHandle>
            <ResizableGrip />
          </ResizableHandle>
          <ResizablePanel id="inspector" defaultSize="24" minSize="160px" maxSize="45">
            <Pane icon="tune" title="Inspector" note="Bounded between 160px and 45%." />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  )
}

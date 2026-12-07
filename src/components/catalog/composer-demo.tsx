import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Composer,
  createInsertText,
  useComposer,
  useLocalComposer,
  type ComposerAttachment,
  type ComposerContextValue,
} from '@/components/ui/composer'
import { Icon } from '@/components/ui/icon'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ToastItem } from '@/components/ui/toast'

const DRAFT_STORAGE_KEY = 'ai-studio-ui:channel-composer-draft'

const SAMPLE_FILES: ComposerAttachment[] = [
  { id: 'spec', name: 'q4-rollout.md', icon: 'description', variant: 'tonal' },
  { id: 'trace', name: 'perf-trace.json', icon: 'data_object', variant: 'surface' },
  { id: 'patch', name: 'composer.tsx', icon: 'code', variant: 'tonal' },
]

/**
 * Synced/persisted state adapter for the Channel variation.
 * Proves state storage is decoupled from UI: swap `useLocalComposer` for this
 * hook at `<Composer.Provider>` without changing a single child component.
 */
function useSyncedChannelComposer(onSend: (text: string, files: ComposerAttachment[]) => void): ComposerContextValue {
  const [value, setValue] = React.useState(() => {
    try {
      return localStorage.getItem(DRAFT_STORAGE_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [attachments, setAttachments] = React.useState<ComposerAttachment[]>([SAMPLE_FILES[0]])
  const inputRef = React.useRef<HTMLTextAreaElement | null>(null)
  const valueRef = React.useRef(value)
  valueRef.current = value
  const attRef = React.useRef(attachments)
  attRef.current = attachments
  const onSendRef = React.useRef(onSend)
  onSendRef.current = onSend

  const updateValue = React.useCallback((next: string) => {
    setValue(next)
    try {
      if (next) localStorage.setItem(DRAFT_STORAGE_KEY, next)
      else localStorage.removeItem(DRAFT_STORAGE_KEY)
    } catch {
      // Ignore storage failures in private windows
    }
  }, [])

  const actions = React.useMemo(
    () => ({
      setValue: updateValue,
      insertText: createInsertText(() => valueRef.current, updateValue, inputRef),
      addAttachment: (item: ComposerAttachment) =>
        setAttachments((prev) => (prev.some((a) => a.id === item.id) ? prev : [...prev, item])),
      removeAttachment: (id: string) => setAttachments((prev) => prev.filter((a) => a.id !== id)),
      submit: () => {
        onSendRef.current(valueRef.current, attRef.current)
        updateValue('')
        setAttachments([])
      },
    }),
    [updateValue]
  )

  const state = React.useMemo(() => ({ value, attachments }), [value, attachments])
  const meta = React.useMemo(() => ({ inputRef, charLimit: 400 }), [])
  return React.useMemo(() => ({ state, actions, meta }), [state, actions, meta])
}

/** Custom attach button consuming `actions.addAttachment` directly from context. */
function AttachSampleAction() {
  const { state, actions } = useComposer()
  const next = SAMPLE_FILES.find((f) => !state.attachments.some((a) => a.id === f.id))
  return (
    <Composer.Action
      icon="attach_file"
      label={next ? `Attach ${next.name}` : 'All sample files attached'}
      disabled={!next}
      onClick={() => next && actions.addAttachment?.(next)}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* 1. Channel Composer — synced draft + DropZone + CommonActions               */
/* -------------------------------------------------------------------------- */

function ChannelComposer({ notify }: { notify: (t: Omit<ToastItem, 'id'>) => void }) {
  const ctx = useSyncedChannelComposer((text, files) => {
    notify({
      title: `Posted to #engineering${files.length ? ` · ${files.length} file${files.length > 1 ? 's' : ''}` : ''}`,
      description: text.trim() || '(attachments only)',
      variant: 'success',
    })
  })

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
        <span>Synced draft provider + DropZone + CommonActions bundle</span>
        <Badge variant="surface">
          <Icon name="cloud_done" size={13} />
          Draft persisted locally
        </Badge>
      </div>

      <Composer.Provider {...ctx}>
        <Composer.DropZone>
          <Composer.Frame>
            <Composer.Attachments max={3} />
            <Composer.Input placeholder="Message #engineering (or drop files here)…" />
            <Composer.Footer>
              <Composer.Actions>
                <AttachSampleAction />
                <Composer.CommonActions />
              </Composer.Actions>
              <div className="flex items-center gap-2.5">
                <Composer.CharCount />
                <Composer.Submit icon="send">Send</Composer.Submit>
              </div>
            </Composer.Footer>
          </Composer.Frame>
        </Composer.DropZone>
      </Composer.Provider>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Thread Reply Composer — adds Header + checkbox in JSX, zero booleans     */
/* -------------------------------------------------------------------------- */

function ThreadComposer({ notify }: { notify: (t: Omit<ToastItem, 'id'>) => void }) {
  const [alsoSend, setAlsoSend] = React.useState(true)
  const ctx = useLocalComposer({
    onSubmit: ({ value }) => {
      notify({
        title: alsoSend ? 'Replied in thread & posted to #engineering' : 'Replied in thread',
        description: value.trim(),
        variant: 'success',
      })
    },
  })

  return (
    <div className="space-y-2.5">
      <p className="text-xs text-on-surface-variant">
        No <code className="font-mono text-on-surface">isThread</code> or{' '}
        <code className="font-mono text-on-surface">channelId</code> prop — just compose{' '}
        <code className="font-mono text-on-surface">Composer.Header</code> and a checkbox in JSX.
      </p>

      <Composer.Provider {...ctx}>
        <Composer.DropZone>
          <Composer.Frame>
            <Composer.Header>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="forum" size={14} className="text-primary-ink" />
                <span>
                  Replying to <strong className="font-medium text-on-surface">@mira</strong> · 4 replies
                </span>
              </span>
              <Badge variant="outlined">#engineering</Badge>
            </Composer.Header>
            <Composer.Attachments max={3} />
            <Composer.Input placeholder="Reply in thread…" />
            <Composer.Footer>
              <Composer.Actions>
                <AttachSampleAction />
                <Composer.CommonActions />
                <label className="ml-1 inline-flex cursor-pointer items-center gap-1.5 text-xs text-on-surface-variant select-none">
                  <Checkbox checked={alsoSend} onCheckedChange={(v) => setAlsoSend(Boolean(v))} />
                  <span>Also send to #engineering</span>
                </label>
              </Composer.Actions>
              <Composer.Submit icon="send">Reply</Composer.Submit>
            </Composer.Footer>
          </Composer.Frame>
        </Composer.DropZone>
      </Composer.Provider>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Edit Message Composer — omits DropZone & Attachments, escapes bundle     */
/* -------------------------------------------------------------------------- */

function EditMessageComposer({ notify }: { notify: (t: Omit<ToastItem, 'id'>) => void }) {
  const original = 'We shipped **ChipGroup** with `max={3}` and smooth exit animations.'
  const [saved, setSaved] = React.useState(original)
  const ctx = useLocalComposer({
    initialValue: saved,
    resetOnSubmit: false,
    onSubmit: ({ value }) => {
      const next = value.trim()
      if (!next) return
      setSaved(next)
      notify({ title: 'Message updated', description: next, variant: 'success' })
    },
  })

  return (
    <div className="space-y-2.5">
      <p className="text-xs text-on-surface-variant">
        No <code className="font-mono text-on-surface">isEditing</code> or{' '}
        <code className="font-mono text-on-surface">disableDropZone</code> — simply omit{' '}
        <code className="font-mono text-on-surface">DropZone</code> /{' '}
        <code className="font-mono text-on-surface">Attachments</code> and render only Bold + Code + Cancel/Save.
      </p>

      <Composer.Provider {...ctx}>
        <Composer.Frame className="rounded-2xl ring-2 ring-primary-ink/70 focus-within:ring-primary-ink">
          <Composer.Input rows={2} placeholder="Edit message…" />
          <Composer.Footer>
            <Composer.Actions>
              <Composer.FormatAction format="bold" />
              <Composer.FormatAction format="code" />
            </Composer.Actions>
            <div className="flex items-center gap-1.5">
              <Button variant="neutral" size="sm" onClick={() => ctx.actions.setValue(saved)}>
                Cancel
              </Button>
              <Composer.Submit size="sm" icon="check">
                Save
              </Composer.Submit>
            </div>
          </Composer.Footer>
        </Composer.Frame>
      </Composer.Provider>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Forward Modal — Lifted Provider so external footer reads composer state  */
/* -------------------------------------------------------------------------- */

function ForwardExternalFooter({ onDiscard }: { onDiscard: () => void }) {
  const { state } = useComposer()
  const hasNote = state.value.trim().length > 0
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/70 pt-3">
      <div className="flex items-center gap-2 text-xs text-on-surface-muted">
        <Composer.CharCount />
        <span>·</span>
        <span>{hasNote ? 'Forwarding with note' : 'Optional note'}</span>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="neutral" size="sm" onClick={onDiscard}>
          Discard
        </Button>
        <Composer.Submit allowEmpty size="sm" icon="forward">
          Forward
        </Composer.Submit>
      </div>
    </div>
  )
}

function ForwardMessageDemo({ notify }: { notify: (t: Omit<ToastItem, 'id'>) => void }) {
  const ctx = useLocalComposer({
    charLimit: 240,
    onSubmit: ({ value }) => {
      notify({
        title: 'Forwarded to #ops-triage',
        description: value.trim() ? `Note: ${value.trim()}` : 'Forwarded without comment',
        variant: 'default',
      })
    },
  })

  return (
    <div className="space-y-2.5">
      <p className="text-xs text-on-surface-variant">
        Ephemeral <code className="font-mono text-on-surface">Composer.Provider</code> is{' '}
        <strong className="font-medium text-on-surface">lifted above</strong> the composer, an unrelated preview card,
        and the modal footer — so the external Forward button reads state and calls{' '}
        <code className="font-mono text-on-surface">actions.submit()</code> with zero refs or callbacks.
      </p>

      {/* Provider lifted outside Composer.Frame */}
      <Composer.Provider {...ctx}>
        <div className="space-y-3 rounded-2xl bg-surface-container p-4 ring-1 ring-outline-variant">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-on-surface">Forward message</span>
            <Badge variant="tonal">
              <Icon name="tag" size={12} />
              ops-triage
            </Badge>
          </div>

          {/* Composer box — notice: NO submit button inside */}
          <Composer.Frame className="rounded-2xl">
            <Composer.Input placeholder="Add an optional note before forwarding…" />
            <Composer.Footer>
              <Composer.Actions>
                <Composer.FormatAction format="bold" />
                <Composer.FormatAction format="code" />
                <Composer.FormatAction format="mention" />
              </Composer.Actions>
              <Composer.ShortcutHint />
            </Composer.Footer>
          </Composer.Frame>

          {/* Unrelated sibling sitting between the composer and its submit button */}
          <div className="rounded-xl border-l-2 border-primary bg-surface-container-high/80 px-3 py-2 text-xs">
            <div className="mb-0.5 flex items-center gap-1.5 text-on-surface-muted">
              <span className="font-semibold text-on-surface">@mira</span>
              <span>in #engineering · 2m ago</span>
            </div>
            <p className="text-on-surface-variant">
              Latency p99 dropped from 410ms to 118ms after moving token streaming off the layout path.
            </p>
          </div>

          {/* External footer consuming Composer context directly */}
          <ForwardExternalFooter onDiscard={() => ctx.actions.setValue('')} />
        </div>
      </Composer.Provider>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Catalog Demo wrapper                                                        */
/* -------------------------------------------------------------------------- */

export function ComposerCompositionDemo({ notify }: { notify: (t: Omit<ToastItem, 'id'>) => void }) {
  return (
    <Tabs defaultValue="channel" className="space-y-3.5">
      <TabsList className="flex-wrap rounded-2xl sm:rounded-full">
        <TabsTrigger value="channel">Channel</TabsTrigger>
        <TabsTrigger value="thread">Thread reply</TabsTrigger>
        <TabsTrigger value="edit">Edit message</TabsTrigger>
        <TabsTrigger value="forward">Forward (lifted state)</TabsTrigger>
      </TabsList>

      <TabsContent value="channel">
        <ChannelComposer notify={notify} />
      </TabsContent>
      <TabsContent value="thread">
        <ThreadComposer notify={notify} />
      </TabsContent>
      <TabsContent value="edit">
        <EditMessageComposer notify={notify} />
      </TabsContent>
      <TabsContent value="forward">
        <ForwardMessageDemo notify={notify} />
      </TabsContent>
    </Tabs>
  )
}

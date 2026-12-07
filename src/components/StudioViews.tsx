import { memo, useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { HudDecor } from '@/components/ui/hud-decor'
import { Icon } from '@/components/ui/icon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { SavedPrompt } from '@/types/studio'
import { SAVED_PROMPTS } from '@/data/presets'
import { LIBRARY_SUBNAV, type LibraryCategory } from '@/data/navigation'
import { SidebarTrigger } from '@/components/patterns/sidebar'
import { Page } from '@/components/patterns/page'

/* -------------------------------------------------------------------------- */
/* Stream Realtime View                                                       */
/* -------------------------------------------------------------------------- */

const VOICES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede']

export const StreamRealtimeView = memo(function StreamRealtimeView() {
  const [live, setLive] = useState(false)
  const [voice, setVoice] = useState('Puck')
  const [mode, setMode] = useState<'mic' | 'webcam' | 'screen'>('mic')
  const [bars, setBars] = useState<number[]>(() => Array.from({ length: 24 }, () => 18))

  useEffect(() => {
    if (!live) {
      setBars(Array.from({ length: 24 }, () => 14))
      return
    }
    const id = window.setInterval(() => {
      setBars((prev) =>
        prev.map((_, idx) => {
          const wave = Math.sin(Date.now() / 180 + idx * 0.55) * 32 + 44
          const jitter = Math.random() * 26
          return Math.max(12, Math.min(96, Math.round(wave + jitter - 12)))
        })
      )
    }, 95)
    return () => window.clearInterval(id)
  }, [live])

  return (
    <div className="relative isolate flex h-full flex-col overflow-hidden">
      <HudDecor className="absolute -bottom-24 -right-20 -z-1 w-[520px] text-on-surface-muted/35" />
      <HudDecor className="absolute -left-28 top-16 -z-1 w-[360px] rotate-180 text-on-surface-muted/25" />
      <Page.Header>
        <Page.Leading className="shrink-0">
          <SidebarTrigger />
          <Page.Title className="whitespace-nowrap">
            Stream<span className="hidden sm:inline"> Realtime</span>
          </Page.Title>
          <Badge variant={live ? 'success' : 'surface'}>
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                live ? 'bg-tertiary animate-pulse' : 'bg-on-surface-muted'
              )}
            />
            {live ? 'Connected · 112ms RTT' : 'Idle'}
          </Badge>
        </Page.Leading>

        {/* Voices scroll sideways on narrow screens instead of running off the edge. */}
        <div role="radiogroup" aria-label="Voice" className="-mr-5 flex min-w-0 items-center gap-1.5 overflow-x-auto pr-5 [scrollbar-width:none]">
          {VOICES.map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={voice === v}
              onClick={() => setVoice(v)}
              className={cn(
                'h-(--btn-sm) shrink-0 cursor-pointer rounded-full px-3 text-xs font-medium transition-colors duration-100',
                voice === v
                  ? 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </Page.Header>

      <Page.Stagger asChild>
      <Page.Body inset="p-6" className="flex flex-1 flex-col items-center justify-center gap-7">
        {/* Waveform Surface */}
        <div className="topo flex h-52 w-full max-w-xl flex-col items-center justify-center gap-4 rounded-3xl bg-surface-container p-6 [--topo-size:640px]">
          <div className="flex h-24 items-center gap-1.5">
            {bars.map((height, i) => (
              <span
                key={i}
                className={cn(
                  'w-1.5 rounded-full transition-[height,background-color] duration-100',
                  live ? 'bg-primary' : 'bg-surface-container-highest'
                )}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <p className="text-[13px] text-on-surface-variant">
            {live
              ? `Streaming duplex audio (${voice} voice) over WebSocket simulator`
              : 'Choose an input source below and start a low-latency multimodal session'}
          </p>
        </div>

        {/* Input Source Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {(
            [
              { id: 'mic', icon: 'mic', label: 'Talk to model' },
              { id: 'webcam', icon: 'videocam', label: 'Show webcam' },
              { id: 'screen', icon: 'present_to_all', label: 'Share screen' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={cn(
                'inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-[13.5px] font-medium transition-colors duration-100',
                mode === item.id
                  ? 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container'
                  : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
              )}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <Button
          variant={live ? 'danger' : 'filled'}
          size="lg"
          onClick={() => setLive((v) => !v)}
          className="px-6"
        >
          <Icon name={live ? 'stop_circle' : 'play_arrow'} size={20} />
          <span>{live ? 'End live session' : 'Start session'}</span>
        </Button>
      </Page.Body>
      </Page.Stagger>
    </div>
  )
})

/* -------------------------------------------------------------------------- */
/* Build View (Live HTML/CSS Split Workbench)                                 */
/* -------------------------------------------------------------------------- */

const STARTER_PREVIEW_HTML = `<!doctype html>
<html>
<head>
<style>
  * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center;
    background: #0e0e0d; color: #ecebe4; padding: 24px;
  }
  .card {
    width: min(420px, 100%); background: #1d1d1a; border-radius: 16px;
    padding: 24px; display: flex; flex-direction: column; gap: 16px;
  }
  .pill {
    display: inline-flex; width: fit-content; align-items: center; gap: 6px;
    background: rgba(246, 215, 12, 0.14); color: #fbeb9a;
    padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 500;
  }
  h2 { margin: 0; font-size: 20px; font-weight: 500; letter-spacing: -0.01em; }
  p { margin: 0; font-size: 13.5px; color: #b0aea3; line-height: 1.55; }
  .row { display: flex; gap: 8px; }
  button {
    border: 0; border-radius: 999px; padding: 9px 18px; font-size: 13px;
    font-weight: 500; cursor: pointer; transition: opacity 100ms;
  }
  .primary { background: #f6d70c; color: #1c1800; }
  .tonal { background: #272724; color: #ecebe4; }
  button:hover { opacity: 0.9; }
</style>
</head>
<body>
  <div class="card">
    <span class="pill">◆ Tonal Card</span>
    <h2>Zero box borders. Pure tonal depth.</h2>
    <p>Edit the HTML/CSS on the left to see instant client-side preview rendering in a sandboxed iframe.</p>
    <div class="row">
      <button class="primary" onclick="this.textContent='Clicked ✓'">Run action</button>
      <button class="tonal" onclick="document.body.style.background='#080807'">Dim canvas</button>
    </div>
  </div>
</body>
</html>`

export function BuildView() {
  const [code, setCode] = useState(STARTER_PREVIEW_HTML)

  return (
    <div className="flex h-full flex-col">
      <Page.Header>
        <Page.Leading>
          <SidebarTrigger />
          <Page.Title>Build</Page.Title>
          <Badge variant="tonal">Live preview</Badge>
        </Page.Leading>
        <Page.Actions>
          <Button variant="surface" size="sm" onClick={() => setCode(STARTER_PREVIEW_HTML)}>
            <Icon name="restart_alt" size={15} />
            <span>Reset starter</span>
          </Button>
        </Page.Actions>
      </Page.Header>

      <Page.Stagger asChild>
      <Page.Body inset="none" className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-2">
        <div className="flex min-h-0 flex-col border-b border-outline-variant lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between bg-surface-container/60 px-4 py-2 text-xs text-on-surface-variant">
            <span className="font-mono">index.html</span>
            <span>Updates live</span>
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            className="flex-1 resize-none bg-code-bg p-4 font-mono text-[12.5px] leading-[1.6] text-on-surface outline-none"
          />
        </div>

        <div className="flex min-h-0 flex-col bg-surface-dim">
          <div className="flex items-center justify-between bg-surface-container/60 px-4 py-2 text-xs text-on-surface-variant">
            <span>Sandboxed Preview</span>
            <span className="font-mono text-[11px] text-tertiary">0ms local render</span>
          </div>
          <iframe
            title="Live preview"
            sandbox="allow-scripts"
            srcDoc={code}
            className="h-full w-full flex-1 border-0 bg-surface-dim"
          />
        </div>
      </Page.Body>
      </Page.Stagger>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* My Library View                                                            */
/* -------------------------------------------------------------------------- */

const CATEGORY_UNDERLINE: Record<SavedPrompt['category'], string> = {
  Chat: 'bg-signal-yellow',
  Code: 'bg-signal-cyan',
  Structured: 'bg-signal-magenta',
  Reasoning: 'bg-tertiary',
}

export const LibraryView = memo(function LibraryView({
  prompts = SAVED_PROMPTS,
  onSelectPrompt,
  category,
  onCategoryChange: setCategory,
}: {
  prompts?: SavedPrompt[]
  onSelectPrompt: (prompt: SavedPrompt) => void
  category: LibraryCategory
  onCategoryChange: (category: LibraryCategory) => void
}) {
  const [query, setQuery] = useState('')

  const categories = LIBRARY_SUBNAV.map((c) => c.id)
  const filtered = prompts.filter((p) => {
    const matchesCat = category === 'All' || p.category === category
    const matchesQ =
      !query.trim() ||
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.description.toLowerCase().includes(query.toLowerCase())
    return matchesCat && matchesQ
  })

  return (
    <div className="flex h-full flex-col">
      <Page.Header>
        <Page.Leading>
          <SidebarTrigger />
          <Page.Title>My Library</Page.Title>
        </Page.Leading>
        <span className="text-xs text-on-surface-variant">
          {filtered.length} saved prompt{filtered.length === 1 ? '' : 's'}
        </span>
      </Page.Header>

      <Page.Body inset="p-6" className="relative isolate flex-1 overflow-y-auto">
        <HudDecor className="absolute bottom-6 right-6 -z-1 hidden w-[380px] text-on-surface-muted/40 md:block" />
        <Page.Center className="max-w-4xl space-y-5">
          {/* Search + Category Pills */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-10 flex-1 min-w-[220px] items-center gap-2.5 rounded-full bg-surface-container-high px-4">
              <Icon name="search" size={18} className="text-on-surface-variant" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved prompts..."
                className="w-full bg-transparent text-[13.5px] text-on-surface placeholder:text-on-surface-muted outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    'h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium transition-colors duration-100',
                    category === cat
                      ? 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container'
                      : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Prompt Grid */}
          <Page.Stagger className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filtered.map((prompt) => (
              <button
                key={prompt.id}
                type="button"
                onClick={() => onSelectPrompt(prompt)}
                className="group topo-fade relative flex cursor-pointer flex-col gap-2.5 overflow-hidden rounded-2xl bg-surface-container p-4 pb-5 text-left transition-colors duration-100 [--topo-size:520px] hover:bg-surface-container-high"
              >
                {/* Category "rarity" underline, as on item-file cards */}
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-x-0 bottom-0 h-[3px] transition-[height] duration-150 group-hover:h-[5px]',
                    CATEGORY_UNDERLINE[prompt.category]
                  )}
                />
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[14.5px] font-medium text-on-surface group-hover:text-primary-ink">
                    {prompt.title}
                  </span>
                  <Badge variant="tonal">{prompt.category}</Badge>
                </div>
                <p className="text-[13px] leading-relaxed text-on-surface-variant">
                  {prompt.description}
                </p>
                <div className="mt-auto flex items-center justify-between pt-1 text-[11.5px] text-on-surface-muted">
                  <span>
                    {prompt.turns.length} turn{prompt.turns.length === 1 ? '' : 's'}
                  </span>
                  <span>{prompt.updatedAt}</span>
                </div>
              </button>
            ))}
          </Page.Stagger>
        </Page.Center>
      </Page.Body>
    </div>
  )
})

/* -------------------------------------------------------------------------- */
/* Optional Live Gemini API Key Dialog                                        */
/* -------------------------------------------------------------------------- */

export function ApiKeyDialog({
  open,
  onOpenChange,
  apiKey,
  onSaveKey,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  apiKey: string
  onSaveKey: (key: string) => void
}) {
  const [draft, setDraft] = useState(apiKey)

  useEffect(() => {
    setDraft(apiKey)
  }, [apiKey, open])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(92vw,520px)]">
        <DialogHeader>
          <DialogTitle>Gemini API Key (Optional)</DialogTitle>
          <DialogDescription>
            Without a key, this workbench runs a zero-latency local streaming simulator. Paste a
            real Gemini API key to stream directly from Google&apos;s API from your browser.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <input
            type="password"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="AIzaSy..."
            className="h-11 w-full rounded-2xl bg-surface-container-high px-4 font-mono text-xs text-on-surface placeholder:text-on-surface-muted outline-none focus:ring-2 focus:ring-primary-ink"
          />
          <p className="text-xs text-on-surface-muted">
            Stored strictly in your browser&apos;s <code className="font-mono">localStorage</code>{' '}
            and sent only to <code className="font-mono">generativelanguage.googleapis.com</code>.
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {apiKey ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                onSaveKey('')
                onOpenChange(false)
              }}
            >
              Remove key
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="neutral" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              variant="filled"
              onClick={() => {
                onSaveKey(draft.trim())
                onOpenChange(false)
              }}
            >
              Save key
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

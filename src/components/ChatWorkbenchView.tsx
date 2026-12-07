import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import {
  DEFAULT_RUN_SETTINGS,
  MODELS,
  SAMPLE_ATTACHMENTS,
  SAVED_PROMPTS,
  buildSimulatedResponse,
} from '@/data/presets'
import { cn, estimateTokens } from '@/lib/utils'
import { Tooltip } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Badge } from '@/components/ui/badge'
import { BrandMark } from '@/components/patterns/brand'
import { Page } from '@/components/patterns/page'
import { AppShell, selectInspectorOpen, useAppShell, useAppShellActions } from '@/components/patterns/app-shell'
import { SidebarTrigger } from '@/components/patterns/sidebar'
import {
  Composer,
  createComposerDraftStore,
  createInsertText,
  type ComposerContextValue,
  type ComposerDraftStore,
} from '@/components/ui/composer'
import { HudDecor } from '@/components/ui/hud-decor'
import { RunSettingsPanel } from '@/components/RunSettingsPanel'
import { ChatTurn } from '@/components/ChatTurn'
import type { ToastItem } from '@/components/ui/toast'
import {
  getChatSnapshot,
  setChatSnapshot,
  setDraftTokens,
  type PendingChatAction,
} from '@/components/chat-store'
import type { Attachment, ChatTurnData, RunSettings } from '@/types/studio'

const STARTER_CHIPS = [
  'Compare tonal surfaces vs default shadcn borders',
  'Write a fast React streaming component with zero layout thrashing',
  'Why do streaming LLM UIs lag and how do I fix it?',
]

interface ChatComposerDockProps {
  attachments: Attachment[]
  isGenerating: boolean
  structuredOutput: boolean
  googleSearch: boolean
  onRun: (promptText: string) => void
  onStop: () => void
  onAddAttachment: (sample: Attachment) => void
  onRemoveAttachment: (id: string) => void
  onDropFiles: (files: File[]) => void
  clearInputSeq: number
  focusSeq: number
}

/**
 * Isolated draft owner: typing updates ONLY this tiny subtree (and pushes
 * token deltas to TokenMeter via chat-store only when the integer token count
 * changes). Neither ChatWorkbenchView, ChatTurn, RunSettingsPanel, nor App
 * re-renders on keystrokes.
 */
const ChatComposerDock = memo(function ChatComposerDock({
  attachments,
  isGenerating,
  structuredOutput,
  googleSearch,
  onRun,
  onStop,
  onAddAttachment,
  onRemoveAttachment,
  onDropFiles,
  clearInputSeq,
  focusSeq,
}: ChatComposerDockProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const draftStoreRef = useRef<ComposerDraftStore | null>(null)
  if (!draftStoreRef.current) {
    draftStoreRef.current = createComposerDraftStore(textareaRef, (next) => {
      setDraftTokens(estimateTokens(next))
    })
  }
  const draftStore = draftStoreRef.current

  useEffect(() => {
    if (clearInputSeq > 0) {
      draftStore.setExternal('')
    }
  }, [clearInputSeq, draftStore])

  useEffect(() => {
    if (focusSeq > 0) textareaRef.current?.focus()
  }, [focusSeq])

  useEffect(() => () => setDraftTokens(0), [])

  const onRunRef = useRef(onRun)
  onRunRef.current = onRun

  const submitCurrent = useCallback(() => {
    const trimmed = draftStore.getValue().trim()
    if (!trimmed) return
    draftStore.setExternal('')
    onRunRef.current(trimmed)
  }, [draftStore])

  const mappedAttachments = useMemo(
    () =>
      attachments.map((att) => ({
        id: att.id,
        name: att.name,
        variant: 'tonal' as const,
        icon: att.type === 'code' ? 'code' : att.type === 'json' ? 'data_object' : 'description',
      })),
    [attachments]
  )

  const composerActionsObj = useMemo<ComposerContextValue['actions']>(
    () => ({
      setValue: draftStore.setExternal,
      submit: submitCurrent,
      stop: onStop,
      removeAttachment: onRemoveAttachment,
      insertText: createInsertText(draftStore.getValue, draftStore.setExternal, textareaRef),
    }),
    [draftStore, onRemoveAttachment, onStop, submitCurrent]
  )

  const composerMeta = useMemo<ComposerContextValue['meta']>(
    () => ({ inputRef: textareaRef, draftStore }),
    [draftStore]
  )

  const composerState = useMemo<ComposerContextValue['state']>(
    () => ({
      value: '',
      submitting: isGenerating,
      attachments: mappedAttachments,
    }),
    [isGenerating, mappedAttachments]
  )

  const composerToolbar = useMemo(
    () => (
      <Composer.Actions>
        <DropdownMenu.Root>
          <Tooltip content="Attach sample context">
            <DropdownMenu.Trigger asChild>
              <Button variant="ghost" size="icon" aria-label="Attach file">
                <Icon name="add_circle" size={20} />
              </Button>
            </DropdownMenu.Trigger>
          </Tooltip>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              side="top"
              align="start"
              sideOffset={8}
              className="z-50 min-w-[220px] rounded-2xl bg-surface-container-high p-1.5 text-on-surface shadow-xl ring-1 ring-outline-variant"
            >
              <div className="px-2.5 py-1 text-[11px] font-medium text-on-surface-muted">
                Attach sample file
              </div>
              {SAMPLE_ATTACHMENTS.map((sample) => (
                <DropdownMenu.Item
                  key={sample.id}
                  onSelect={() => onAddAttachment(sample)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-[13px] outline-none hover:bg-surface-container-highest focus:bg-surface-container-highest"
                >
                  <span className="flex items-center gap-2">
                    <Icon
                      name={
                        sample.type === 'code'
                          ? 'code'
                          : sample.type === 'json'
                            ? 'data_object'
                            : 'description'
                      }
                      size={16}
                      className="text-primary-ink"
                    />
                    {sample.name}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-muted">
                    {sample.tokens}t
                  </span>
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        {structuredOutput && (
          <Badge variant="tonal">
            <Icon name="data_object" size={13} />
            JSON mode
          </Badge>
        )}
        {googleSearch && (
          <Badge variant="surface">
            <Icon name="travel_explore" size={13} />
            Search
          </Badge>
        )}
      </Composer.Actions>
    ),
    [googleSearch, onAddAttachment, structuredOutput]
  )

  const composerTree = useMemo(
    () => (
      <Composer.DropZone onFilesDrop={onDropFiles}>
        <Composer.Frame>
          <Composer.Attachments label="Attachments" max={4} />
          <Composer.Input placeholder="Start typing a prompt..." />

          <Composer.Footer>
            {composerToolbar}

            <div className="flex items-center gap-2.5">
              <Composer.ShortcutHint />
              <Composer.Submit>Run</Composer.Submit>
            </div>
          </Composer.Footer>
        </Composer.Frame>
      </Composer.DropZone>
    ),
    [composerToolbar, onDropFiles]
  )

  return (
    <Page.Body inset="px-4" className="shrink-0 pb-4 pt-2">
      <Page.Center className="max-w-[820px]">
        <Composer.Provider state={composerState} actions={composerActionsObj} meta={composerMeta}>
          {composerTree}
        </Composer.Provider>
      </Page.Center>
    </Page.Body>
  )
})

interface ChatWorkbenchViewProps {
  apiKey: string
  onOpenCodeDialog: () => void
  onNotify: (toast: Omit<ToastItem, 'id'>) => void
  pendingAction: PendingChatAction | null
  animate: boolean
}

export const ChatWorkbenchView = memo(function ChatWorkbenchView({
  apiKey,
  onOpenCodeDialog,
  onNotify,
  pendingAction,
  animate,
}: ChatWorkbenchViewProps) {
  const initial = getChatSnapshot()
  const [promptTitle, setPromptTitle] = useState(initial?.promptTitle ?? SAVED_PROMPTS[0].title)
  const [editingTitle, setEditingTitle] = useState(false)
  const [systemInstruction, setSystemInstruction] = useState(
    initial?.systemInstruction ?? SAVED_PROMPTS[0].systemInstruction
  )
  const [systemExpanded, setSystemExpanded] = useState(false)
  const [turns, setTurns] = useState<ChatTurnData[]>(initial?.turns ?? SAVED_PROMPTS[0].turns)
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [settings, setSettings] = useState<RunSettings>(initial?.settings ?? DEFAULT_RUN_SETTINGS)
  const [isGenerating, setIsGenerating] = useState(false)
  const [clearInputSeq, setClearInputSeq] = useState(0)
  const [focusSeq, setFocusSeq] = useState(0)

  const abortRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const lastActionSeqRef = useRef(0)

  useEffect(() => {
    setChatSnapshot({ promptTitle, systemInstruction, turns, settings })
  }, [promptTitle, settings, systemInstruction, turns])

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsGenerating(false)
    setTurns((prev) =>
      prev.map((t) => (t.isStreaming ? { ...t, isStreaming: false, isThinking: false } : t))
    )
  }, [])

  useEffect(() => () => abortRef.current?.abort(), [])

  useEffect(() => {
    if (!pendingAction || pendingAction.seq === lastActionSeqRef.current) return
    lastActionSeqRef.current = pendingAction.seq
    stopGeneration()
    if (pendingAction.type === 'new') {
      setPromptTitle('Untitled prompt')
      setSystemInstruction('')
      setSystemExpanded(false)
      setTurns([])
      setAttachments([])
      setClearInputSeq((n) => n + 1)
      setFocusSeq((n) => n + 1)
    } else if (pendingAction.type === 'load') {
      const { preset } = pendingAction
      setPromptTitle(preset.title)
      setSystemInstruction(preset.systemInstruction)
      setSystemExpanded(false)
      setTurns(preset.turns)
      setAttachments([])
      if (preset.settingsPatch) {
        setSettings((prev) => ({ ...prev, ...preset.settingsPatch }))
      }
    }
  }, [pendingAction, stopGeneration])

  const baseTokens = useMemo(() => {
    let sum = estimateTokens(systemInstruction)
    for (const att of attachments) sum += att.tokens
    for (const t of turns) {
      sum += estimateTokens(t.content)
      if (t.thoughts) sum += estimateTokens(t.thoughts)
      if (t.attachments) {
        for (const a of t.attachments) sum += a.tokens
      }
    }
    return sum
  }, [attachments, systemInstruction, turns])

  const updateSettings = useCallback((patch: Partial<RunSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const resetSettings = useCallback(() => setSettings(DEFAULT_RUN_SETTINGS), [])
  const rightPanelOpen = useAppShell(selectInspectorOpen)
  const { toggleInspector } = useAppShellActions()

  const streamModelResponse = useCallback(
    async (conversationHistory: ChatTurnData[], userPromptText: string) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setIsGenerating(true)

      const modelTurnId = `model-${Date.now()}`
      const startedAt = performance.now()
      const activeModel = MODELS.find((m) => m.id === settings.modelId) ?? MODELS[0]
      const showThinking = settings.thinkingEnabled && activeModel.supportsThinking

      setTurns([
        ...conversationHistory,
        {
          id: modelTurnId,
          role: 'model',
          modelId: settings.modelId,
          content: '',
          thoughts: showThinking ? '' : undefined,
          isStreaming: true,
          isThinking: showThinking,
        },
      ])

      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
      })

      if (apiKey) {
        try {
          const contents = conversationHistory.map((t) => ({
            role: t.role === 'model' ? 'model' : 'user',
            parts: [{ text: t.content }],
          }))

          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
              settings.modelId
            )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                contents,
                ...(systemInstruction.trim()
                  ? { systemInstruction: { parts: [{ text: systemInstruction.trim() }] } }
                  : {}),
                generationConfig: {
                  temperature: settings.temperature,
                  topP: settings.topP,
                  maxOutputTokens: settings.maxOutputTokens,
                  ...(settings.structuredOutput ? { responseMimeType: 'application/json' } : {}),
                  ...(settings.stopSequences.length
                    ? { stopSequences: settings.stopSequences }
                    : {}),
                },
              }),
            }
          )

          if (!res.ok || !res.body) {
            const errText = await res.text()
            throw new Error(`API ${res.status}: ${errText.slice(0, 200)}`)
          }

          const reader = res.body.getReader()
          const decoder = new TextDecoder()
          let buffer = ''
          let accumulated = ''

          while (!controller.signal.aborted) {
            const { value, done } = await reader.read()
            if (done) break
            buffer += decoder.decode(value, { stream: true })
            const frames = buffer.split('\n\n')
            buffer = frames.pop() ?? ''

            for (const frame of frames) {
              const dataLine = frame
                .split('\n')
                .filter((l) => l.startsWith('data:'))
                .map((l) => l.slice(5).trim())
                .join('')
              if (!dataLine) continue
              try {
                const parsed = JSON.parse(dataLine)
                const chunkText =
                  parsed?.candidates?.[0]?.content?.parts
                    ?.map((p: { text?: string }) => p.text ?? '')
                    .join('') ?? ''
                if (chunkText) {
                  accumulated += chunkText
                  setTurns((prev) =>
                    prev.map((t) =>
                      t.id === modelTurnId
                        ? { ...t, content: accumulated, isThinking: false }
                        : t
                    )
                  )
                }
              } catch {
                // Ignore partial SSE JSON frames
              }
            }
          }

          const latencyMs = Math.round(performance.now() - startedAt)
          setTurns((prev) =>
            prev.map((t) =>
              t.id === modelTurnId
                ? { ...t, isStreaming: false, isThinking: false, latencyMs }
                : t
            )
          )
          setIsGenerating(false)
          return
        } catch (err) {
          if (controller.signal.aborted) return
          const message = err instanceof Error ? err.message : 'Request failed'
          setTurns((prev) =>
            prev.map((t) =>
              t.id === modelTurnId
                ? {
                    ...t,
                    isStreaming: false,
                    isThinking: false,
                    content: `> **Gemini API Error:** ${message}\n\nCheck your API key in **Get API key**, or remove it to switch back to the built-in local simulator.`,
                  }
                : t
            )
          )
          setIsGenerating(false)
          return
        }
      }

      const { thoughts, content } = buildSimulatedResponse(
        userPromptText,
        settings,
        systemInstruction
      )

      const sleep = (ms: number) =>
        new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(resolve, ms)
          controller.signal.addEventListener('abort', () => {
            window.clearTimeout(timer)
            reject(new DOMException('Aborted', 'AbortError'))
          })
        })

      try {
        let thinkingMs = 0
        if (showThinking) {
          const thoughtStart = performance.now()
          const thoughtTokens = thoughts.split(/(\s+)/)
          let accThought = ''
          for (let i = 0; i < thoughtTokens.length; i += 3) {
            accThought += thoughtTokens.slice(i, i + 3).join('')
            setTurns((prev) =>
              prev.map((t) => (t.id === modelTurnId ? { ...t, thoughts: accThought } : t))
            )
            await sleep(22)
          }
          thinkingMs = Math.round(performance.now() - thoughtStart)
          setTurns((prev) =>
            prev.map((t) =>
              t.id === modelTurnId ? { ...t, isThinking: false, thinkingMs } : t
            )
          )
        }

        const speedChunk =
          settings.modelId === 'gemini-2.5-flash-lite'
            ? 6
            : settings.modelId === 'gemini-2.5-flash'
              ? 4
              : 3
        const contentTokens = content.split(/(\s+)/)
        let accContent = ''
        for (let i = 0; i < contentTokens.length; i += speedChunk) {
          accContent += contentTokens.slice(i, i + speedChunk).join('')
          setTurns((prev) =>
            prev.map((t) => (t.id === modelTurnId ? { ...t, content: accContent } : t))
          )
          await sleep(18)
        }

        const latencyMs = Math.round(performance.now() - startedAt)
        setTurns((prev) =>
          prev.map((t) =>
            t.id === modelTurnId
              ? { ...t, isStreaming: false, isThinking: false, latencyMs, thinkingMs }
              : t
          )
        )
      } catch {
        // Aborted cleanly by Stop button
      } finally {
        setIsGenerating(false)
      }
    },
    [apiKey, settings, systemInstruction]
  )

  const handleRun = useCallback(
    (promptText: string) => {
      const trimmed = promptText.trim()
      if (!trimmed || isGenerating) return

      const attachmentContext = attachments.length
        ? `\n\n${attachments.map((a) => `[Attached: ${a.name}]\n${a.preview}`).join('\n\n')}`
        : ''

      const userTurn: ChatTurnData = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        attachments: attachments.length ? [...attachments] : undefined,
      }

      const nextHistory = [...turns, userTurn]
      setAttachments([])
      void streamModelResponse(nextHistory, trimmed + attachmentContext)
    },
    [attachments, isGenerating, streamModelResponse, turns]
  )

  const handleEditTurn = useCallback((id: string, newContent: string) => {
    setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, content: newContent } : t)))
  }, [])

  const handleDeleteTurn = useCallback((id: string) => {
    setTurns((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const handleRerunFromTurn = useCallback(
    (id: string) => {
      if (isGenerating) return
      const idx = turns.findIndex((t) => t.id === id)
      if (idx === -1) return
      const target = turns[idx]

      if (target.role === 'user') {
        const sliced = turns.slice(0, idx + 1)
        void streamModelResponse(sliced, target.content)
      } else {
        const prevUserIdx = [...turns.slice(0, idx)]
          .reverse()
          .findIndex((t) => t.role === 'user')
        if (prevUserIdx === -1) return
        const actualUserIdx = idx - 1 - prevUserIdx
        const sliced = turns.slice(0, actualUserIdx + 1)
        void streamModelResponse(sliced, turns[actualUserIdx].content)
      }
    },
    [isGenerating, streamModelResponse, turns]
  )

  const handleDropFiles = useCallback(
    (files: File[]) => {
      files.forEach((file) => {
        const type: Attachment['type'] = /\.(ts|tsx|js|jsx|py|rs|go|css|html)$/i.test(file.name)
          ? 'code'
          : /\.json$/i.test(file.name)
            ? 'json'
            : 'text'
        const att: Attachment = {
          id: `file-${file.name}-${file.size}`,
          name: file.name,
          type,
          tokens: Math.max(24, Math.round(file.size / 4)),
          preview: `Attached file (${file.size.toLocaleString()} bytes)`,
        }
        setAttachments((prev) => (prev.some((a) => a.id === att.id) ? prev : [...prev, att]))
      })
      onNotify({ title: `Attached ${files.length === 1 ? files[0].name : `${files.length} files`}`, variant: 'default' })
    },
    [onNotify]
  )

  const handleAddAttachment = useCallback((sample: Attachment) => {
    setAttachments((prev) => (prev.some((a) => a.id === sample.id) ? prev : [...prev, sample]))
  }, [])

  const handleRemoveAttachment = useCallback((id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id))
  }, [])

  return (
    <>
      <AppShell.Main>
        <Page.Root animateIn={animate}>
          {/* Top Prompt Toolbar */}
          <Page.Header inset="px-4">
            <Page.Leading className="gap-2">
              <SidebarTrigger />
              {editingTitle ? (
                <input
                  value={promptTitle}
                  onChange={(e) => setPromptTitle(e.target.value)}
                  onBlur={() => setEditingTitle(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') setEditingTitle(false)
                  }}
                  autoFocus
                  className="h-8 w-64 rounded-xl bg-surface-container-high px-2.5 text-[14.5px] font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary-ink"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  className="flex min-w-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[14.5px] font-medium text-on-surface transition-colors duration-100 hover:bg-surface-container-high"
                >
                  <span className="truncate">{promptTitle || 'Untitled prompt'}</span>
                  <Icon name="edit" size={14} className="text-on-surface-muted" />
                </button>
              )}

              <Tooltip content={apiKey ? 'Connected to live Gemini API' : 'Zero-latency local simulator'}>
                <span className="hidden items-center gap-1 rounded-full bg-surface-container px-2.5 py-0.5 text-[11px] text-on-surface-variant sm:inline-flex">
                  <Icon
                    name={apiKey ? 'bolt' : 'cloud_done'}
                    size={14}
                    className={apiKey ? 'text-tertiary' : 'text-on-surface-muted'}
                  />
                  <span>{apiKey ? 'Live API' : 'Local demo'}</span>
                </span>
              </Tooltip>
            </Page.Leading>

            <Page.Actions className="gap-1">
              <Button variant="tonal" size="sm" onClick={onOpenCodeDialog}>
                <Icon name="code" size={16} />
                <span>Get code</span>
              </Button>

              <Tooltip content="Clear conversation">
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={turns.length === 0 || isGenerating}
                  onClick={() => setTurns([])}
                  aria-label="Clear conversation"
                >
                  <Icon name="delete_sweep" size={18} />
                </Button>
              </Tooltip>

              <Tooltip content={rightPanelOpen ? 'Hide run settings' : 'Show run settings'}>
                <Button
                  variant={rightPanelOpen ? 'surface' : 'ghost'}
                  size="icon"
                  onClick={toggleInspector}
                  aria-label="Toggle run settings"
                >
                  <Icon name="tune" size={18} />
                </Button>
              </Tooltip>
            </Page.Actions>
          </Page.Header>

          {/* Collapsible System Instructions Bar */}
          <Page.Body inset="px-4" className="shrink-0 border-b border-outline-variant bg-surface-container-low py-2">
            <Page.Center className="max-w-[820px]">
              <button
                type="button"
                onClick={() => setSystemExpanded((e) => !e)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Icon name="tune" size={15} className="text-on-surface-variant" />
                  <span className="shrink-0 text-xs font-medium text-on-surface-variant">
                    System Instructions
                  </span>
                  {!systemExpanded && systemInstruction && (
                    <span className="truncate text-xs text-on-surface-muted">
                      — {systemInstruction}
                    </span>
                  )}
                </div>
                <Icon
                  name="expand_more"
                  size={17}
                  className={cn(
                    'text-on-surface-variant transition-transform duration-150',
                    systemExpanded && 'rotate-180'
                  )}
                />
              </button>

              {systemExpanded && (
                <textarea
                  value={systemInstruction}
                  onChange={(e) => setSystemInstruction(e.target.value)}
                  rows={3}
                  placeholder="Optional tone and style instructions for the model..."
                  className="mt-2 w-full resize-none rounded-2xl bg-surface-container-high px-3.5 py-2.5 text-[13px] leading-relaxed text-on-surface placeholder:text-on-surface-muted outline-none focus:ring-2 focus:ring-primary-ink"
                />
              )}
            </Page.Center>
          </Page.Body>

          {/* Scrollable Conversation Area */}
          <Page.Body inset="px-4" className="flex-1 overflow-y-auto py-5">
            <Page.Stagger asChild>
            <Page.Center className="flex max-w-[820px] flex-col gap-3">
              {turns.length === 0 ? (
                <div className="topo-fade flex flex-col items-center justify-center rounded-3xl py-20 text-center [--topo-origin:50%_45%] [--topo-size:720px]">
                  <HudDecor className="absolute left-1/2 top-1/2 -z-1 w-[640px] max-w-none -translate-x-1/2 -translate-y-1/2 text-on-surface-muted/25" />
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container">
                    <BrandMark className="h-6 w-6" />
                  </div>
                  <h1 className="type-display text-[26px] text-on-surface">
                    What do you want to build?
                  </h1>
                  <p className="mt-1.5 max-w-md text-[13.5px] text-on-surface-variant">
                    A React + Tailwind + Radix prompt workbench built on calm tonal surfaces.
                    Try a prompt below or tweak run settings on the right.
                  </p>

                  <div className="mt-6 flex flex-wrap justify-center gap-2">
                    {STARTER_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleRun(chip)}
                        className="cursor-pointer rounded-full bg-surface-container-high px-4 py-2 text-[13px] text-on-surface transition-colors duration-100 hover:bg-surface-container-highest"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                turns.map((turn) => (
                  <ChatTurn
                    key={turn.id}
                    turn={turn}
                    onEdit={handleEditTurn}
                    onDelete={handleDeleteTurn}
                    onRerun={handleRerunFromTurn}
                    disabled={isGenerating}
                  />
                ))
              )}
              <div ref={bottomRef} />
            </Page.Center>
            </Page.Stagger>
          </Page.Body>

          <ChatComposerDock
            attachments={attachments}
            isGenerating={isGenerating}
            structuredOutput={settings.structuredOutput}
            googleSearch={settings.googleSearch}
            onRun={handleRun}
            onStop={stopGeneration}
            onAddAttachment={handleAddAttachment}
            onRemoveAttachment={handleRemoveAttachment}
            onDropFiles={handleDropFiles}
            clearInputSeq={clearInputSeq}
            focusSeq={focusSeq}
          />
        </Page.Root>
      </AppShell.Main>

      <AppShell.Inspector label="Run settings">
        <RunSettingsPanel settings={settings} onChange={updateSettings} onReset={resetSettings} baseTokens={baseTokens} />
      </AppShell.Inspector>
    </>
  )
})

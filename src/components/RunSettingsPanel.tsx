import { memo, useState, useSyncExternalStore } from 'react'
import * as Collapsible from '@radix-ui/react-collapsible'
import { MODELS } from '@/data/presets'
import { AppShell } from '@/components/patterns/app-shell'
import { Icon } from '@/components/ui/icon'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tooltip } from '@/components/ui/tooltip'
import { getDraftTokens, subscribeDraftTokens } from '@/components/chat-store'
import type { RunSettings } from '@/types/studio'

interface RunSettingsPanelProps {
  settings: RunSettings
  onChange: (patch: Partial<RunSettings>) => void
  onReset: () => void
  baseTokens: number
}

/**
 * Subscribes directly to draft token count changes (only fires every ~4 chars)
 * so typing in the composer never re-renders RunSettingsPanel or its parent.
 */
function TokenMeter({ baseTokens, contextWindow }: { baseTokens: number; contextWindow: number }) {
  const draftTokens = useSyncExternalStore(subscribeDraftTokens, getDraftTokens)
  const totalTokens = baseTokens + draftTokens
  const tokenPercent = Math.min(100, (totalTokens / contextWindow) * 100)
  return (
    <div className="space-y-1.5 rounded-2xl bg-surface-container px-3.5 py-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-on-surface-variant">Token count</span>
        <span className="font-mono text-[12px] tabular-nums text-on-surface">
          {totalTokens.toLocaleString()}{' '}
          <span className="text-on-surface-muted">
            / {contextWindow.toLocaleString()}
          </span>
        </span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-surface-container-highest">
        <div
          className="h-full origin-left rounded-full bg-control transition-transform duration-150"
          style={{ transform: `scaleX(${Math.max(tokenPercent, totalTokens > 0 ? 1.5 : 0) / 100})` }}
        />
      </div>
    </div>
  )
}

export const RunSettingsPanel = memo(function RunSettingsPanel({
  settings,
  onChange,
  onReset,
  baseTokens,
}: RunSettingsPanelProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [schemaOpen, setSchemaOpen] = useState(false)
  const [schemaDraft, setSchemaDraft] = useState(settings.jsonSchema)
  const [stopDraft, setStopDraft] = useState('')

  const activeModel = MODELS.find((m) => m.id === settings.modelId) ?? MODELS[0]

  const handleSaveSchema = () => {
    onChange({ jsonSchema: schemaDraft, structuredOutput: true })
    setSchemaOpen(false)
  }

  const handleAddStop = () => {
    const trimmed = stopDraft.trim()
    if (!trimmed || settings.stopSequences.includes(trimmed)) return
    onChange({ stopSequences: [...settings.stopSequences, trimmed] })
    setStopDraft('')
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col select-none">
      {/* Header */}
      <div className="flex h-[52px] shrink-0 items-center justify-between px-4">
        <span className="text-[13.5px] font-medium text-on-surface">Run settings</span>
        <div className="flex items-center gap-1">
          <Tooltip content="Reset defaults">
            <Button variant="ghost" size="icon-sm" onClick={onReset} aria-label="Reset run settings">
              <Icon name="restart_alt" size={17} />
            </Button>
          </Tooltip>
          <AppShell.InspectorClose label="Close run settings" />
        </div>
      </div>

      {/* Scrollable Inspector Content */}
      <div className="flex-1 space-y-5 overflow-y-auto px-4 pb-6 pt-1">
        {/* Model Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-on-surface-variant">Model</label>
          <Select
            value={settings.modelId}
            onValueChange={(value) => {
              const target = MODELS.find((m) => m.id === value)
              onChange({
                modelId: value,
                thinkingEnabled: target?.supportsThinking ? settings.thinkingEnabled : false,
              })
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODELS.map((model) => (
                <SelectItem key={model.id} value={model.id}>
                  <div className="flex flex-col gap-0.5 py-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-on-surface">{model.name}</span>
                      <span className="rounded-full bg-surface-container-highest px-1.5 py-0.2 text-[10px] text-on-surface-variant">
                        {model.speedLabel}
                      </span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant">{model.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Token Count */}
        <TokenMeter baseTokens={baseTokens} contextWindow={activeModel.contextWindow} />

        {/* Temperature */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-on-surface">Temperature</span>
            <input
              type="number"
              min={0}
              max={2}
              step={0.1}
              value={settings.temperature}
              onChange={(e) => {
                const v = Number(e.target.value)
                if (!Number.isNaN(v)) onChange({ temperature: Math.max(0, Math.min(2, v)) })
              }}
              className="h-7 w-14 rounded-lg bg-surface-container-high px-2 text-right font-mono text-xs tabular-nums text-on-surface outline-none focus:ring-2 focus:ring-primary-ink"
            />
          </div>
          <Slider
            min={0}
            max={2}
            step={0.05}
            value={[settings.temperature]}
            onValueChange={([v]) => onChange({ temperature: Number(v.toFixed(2)) })}
          />
        </div>

        <div className="h-px bg-outline-variant" />

        {/* Thinking Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-on-surface">Thinking mode</span>
            </div>
            <Switch
              checked={settings.thinkingEnabled && activeModel.supportsThinking}
              disabled={!activeModel.supportsThinking}
              onCheckedChange={(checked) => onChange({ thinkingEnabled: checked })}
            />
          </div>

          {settings.thinkingEnabled && activeModel.supportsThinking && (
            <div className="space-y-1.5 rounded-2xl bg-surface-container px-3.5 py-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-on-surface-variant">Thinking budget</span>
                <span className="font-mono tabular-nums text-on-surface">
                  {settings.thinkingBudget.toLocaleString()} tok
                </span>
              </div>
              <Slider
                min={512}
                max={24576}
                step={512}
                value={[settings.thinkingBudget]}
                onValueChange={([v]) => onChange({ thinkingBudget: v })}
              />
            </div>
          )}
        </div>

        <div className="h-px bg-outline-variant" />

        {/* Tools Section */}
        <div className="space-y-3">
          <span className="type-label text-on-surface-muted">
            Tools
          </span>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col">
                <span className="text-[13px] text-on-surface">Structured output</span>
                <button
                  type="button"
                  onClick={() => {
                    setSchemaDraft(settings.jsonSchema)
                    setSchemaOpen(true)
                  }}
                  className="w-fit cursor-pointer text-left text-[11.5px] font-medium text-primary-ink hover:underline"
                >
                  Edit schema
                </button>
              </div>
              <Switch
                checked={settings.structuredOutput}
                onCheckedChange={(checked) => onChange({ structuredOutput: checked })}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] text-on-surface">Code execution</span>
              <Switch
                checked={settings.codeExecution}
                onCheckedChange={(checked) => onChange({ codeExecution: checked })}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] text-on-surface">Function calling</span>
              <Switch
                checked={settings.functionCalling}
                onCheckedChange={(checked) => onChange({ functionCalling: checked })}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[13px] text-on-surface">Grounding with Search</span>
              </div>
              <Switch
                checked={settings.googleSearch}
                onCheckedChange={(checked) => onChange({ googleSearch: checked })}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] text-on-surface">URL context</span>
              <Switch
                checked={settings.urlContext}
                onCheckedChange={(checked) => onChange({ urlContext: checked })}
              />
            </div>
          </div>
        </div>

        <div className="h-px bg-outline-variant" />

        {/* Advanced Settings Accordion */}
        <Collapsible.Root open={advancedOpen} onOpenChange={setAdvancedOpen}>
          <Collapsible.Trigger asChild>
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between rounded-xl py-1 text-[13px] font-medium text-on-surface-variant transition-colors hover:text-on-surface"
            >
              <span>Advanced settings</span>
              <Icon
                name="expand_more"
                size={18}
                className={advancedOpen ? 'rotate-180 transition-transform duration-150' : 'transition-transform duration-150'}
              />
            </button>
          </Collapsible.Trigger>

          <Collapsible.Content className="mt-3 space-y-4">
            {/* Output length */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-on-surface-variant">Output length</span>
              <input
                type="number"
                min={64}
                max={65536}
                step={256}
                value={settings.maxOutputTokens}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  if (!Number.isNaN(v)) onChange({ maxOutputTokens: Math.max(64, Math.min(65536, v)) })
                }}
                className="h-7 w-20 rounded-lg bg-surface-container-high px-2 text-right font-mono text-xs tabular-nums text-on-surface outline-none focus:ring-2 focus:ring-primary-ink"
              />
            </div>

            {/* Top-P */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-on-surface-variant">Top P</span>
                <span className="font-mono tabular-nums text-on-surface">
                  {settings.topP.toFixed(2)}
                </span>
              </div>
              <Slider
                min={0}
                max={1}
                step={0.01}
                value={[settings.topP]}
                onValueChange={([v]) => onChange({ topP: Number(v.toFixed(2)) })}
              />
            </div>

            {/* Stop sequences */}
            <div className="space-y-2">
              <span className="text-xs text-on-surface-variant">Stop sequences</span>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Add stop sequence..."
                  value={stopDraft}
                  onChange={(e) => setStopDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddStop()
                    }
                  }}
                  className="h-8 flex-1 rounded-xl bg-surface-container-high px-2.5 text-xs text-on-surface placeholder:text-on-surface-muted outline-none focus:ring-2 focus:ring-primary-ink"
                />
                <Button variant="surface" size="sm" onClick={handleAddStop}>
                  Add
                </Button>
              </div>
              {settings.stopSequences.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {settings.stopSequences.map((seq) => (
                    <span
                      key={seq}
                      className="inline-flex items-center gap-1 rounded-full bg-surface-container-high px-2.5 py-0.5 font-mono text-[11px] text-on-surface"
                    >
                      {seq}
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            stopSequences: settings.stopSequences.filter((s) => s !== seq),
                          })
                        }
                        className="cursor-pointer text-on-surface-variant hover:text-on-surface"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Collapsible.Content>
        </Collapsible.Root>
      </div>

      {/* Structured Output Schema Dialog — mounted only when opened */}
      {schemaOpen && (
        <Dialog open={schemaOpen} onOpenChange={setSchemaOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Structured output JSON schema</DialogTitle>
              <DialogDescription>
                Constrain model output to conform strictly to this JSON Schema definition.
              </DialogDescription>
            </DialogHeader>
            <textarea
              value={schemaDraft}
              onChange={(e) => setSchemaDraft(e.target.value)}
              rows={12}
              spellCheck={false}
              className="w-full rounded-2xl bg-code-bg p-4 font-mono text-[12.5px] leading-relaxed text-on-surface ring-1 ring-outline-variant outline-none focus:ring-2 focus:ring-primary-ink"
            />
            <div className="flex justify-end gap-2">
              <Button variant="neutral" onClick={() => setSchemaOpen(false)}>
                Cancel
              </Button>
              <Button variant="filled" onClick={handleSaveSchema}>
                Save schema
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
})

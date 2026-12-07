import React, { useState } from 'react'
import * as Collapsible from '@radix-ui/react-collapsible'
import { BrandMark } from '@/components/patterns/brand'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/ui/icon'
import { Button } from '@/components/ui/button'
import { Composer, useLocalComposer } from '@/components/ui/composer'
import { Tooltip } from '@/components/ui/tooltip'
import { MarkdownRenderer } from '@/components/MarkdownRenderer'
import type { ChatTurnData } from '@/types/studio'

interface ChatTurnProps {
  turn: ChatTurnData
  onEdit: (id: string, newContent: string) => void
  onDelete: (id: string) => void
  onRerun: (id: string) => void
  disabled?: boolean
}

/**
 * Inline turn editor composed from ui/composer.tsx without DropZone or
 * Attachments — no `isEditing` boolean prop anywhere.
 */
function TurnEditComposer({
  initialValue,
  onSave,
  onCancel,
}: {
  initialValue: string
  onSave: (next: string) => void
  onCancel: () => void
}) {
  const ctx = useLocalComposer({
    initialValue,
    resetOnSubmit: false,
    onSubmit: ({ value }) => {
      const trimmed = value.trim()
      if (trimmed) onSave(trimmed)
    },
  })

  return (
    <Composer.Provider {...ctx}>
      <Composer.Frame className="rounded-2xl px-3 py-2 ring-2 ring-primary-ink focus-within:ring-primary-ink">
        <Composer.Input
          autoFocus
          rows={Math.min(12, Math.max(3, initialValue.split('\n').length + 1))}
          maxHeight={260}
          className="text-[13.5px]"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onCancel()
            }
          }}
        />
        <Composer.Footer>
          <Composer.Actions>
            <Composer.FormatAction format="bold" />
            <Composer.FormatAction format="code" />
          </Composer.Actions>
          <div className="flex items-center gap-1.5">
            <Button variant="neutral" size="sm" onClick={onCancel}>
              Cancel
            </Button>
            <Composer.Submit size="sm" icon="check">
              Save
            </Composer.Submit>
          </div>
        </Composer.Footer>
      </Composer.Frame>
    </Composer.Provider>
  )
}

export const ChatTurn = React.memo(function ChatTurn({
  turn,
  onEdit,
  onDelete,
  onRerun,
  disabled,
}: ChatTurnProps) {
  const [editing, setEditing] = useState(false)
  const [thoughtsOpen, setThoughtsOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const isModel = turn.role === 'model'

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(turn.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Ignore clipboard failures
    }
  }

  const handleSaveEdit = (trimmed: string) => {
    onEdit(turn.id, trimmed)
    setEditing(false)
  }

  return (
    <article
      className={cn(
        'group relative rounded-2xl px-4 py-3.5 transition-colors duration-100',
        isModel ? 'bg-transparent hover:bg-surface-container/40' : 'bg-surface-container/75'
      )}
    >
      {/* Role Header + Hover Toolbar */}
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isModel ? (
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container">
              <BrandMark className="h-3 w-3" />
            </span>
          ) : (
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-surface-container-highest text-[11px] font-medium text-on-surface-variant">
              U
            </span>
          )}
          <span className="text-xs font-medium text-on-surface-variant">
            {isModel ? 'Model' : 'User'}
          </span>
          {isModel && turn.modelId && (
            <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-mono text-[10.5px] text-on-surface-muted">
              {turn.modelId}
            </span>
          )}
          {isModel && turn.latencyMs && !turn.isStreaming && (
            <span className="font-mono text-[11px] tabular-nums text-on-surface-muted">
              {(turn.latencyMs / 1000).toFixed(2)}s
            </span>
          )}
        </div>

        {/* Turn Hover Actions */}
        {!turn.isStreaming && !editing && (
          <div className="flex items-center gap-0.5 opacity-0 transition-opacity duration-100 group-hover:opacity-100 focus-within:opacity-100">
            <Tooltip content="Edit turn">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setEditing(true)}
                aria-label="Edit turn"
              >
                <Icon name="edit" size={15} />
              </Button>
            </Tooltip>

            <Tooltip content={isModel ? 'Regenerate response' : 'Rerun from this prompt'}>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={disabled}
                onClick={() => onRerun(turn.id)}
                aria-label="Rerun"
              >
                <Icon name="refresh" size={15} />
              </Button>
            </Tooltip>

            <Tooltip content={copied ? 'Copied' : 'Copy text'}>
              <Button variant="ghost" size="icon-sm" onClick={handleCopy} aria-label="Copy">
                <Icon name={copied ? 'check' : 'content_copy'} size={15} />
              </Button>
            </Tooltip>

            <Tooltip content="Delete turn">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onDelete(turn.id)}
                aria-label="Delete turn"
              >
                <Icon name="delete" size={15} />
              </Button>
            </Tooltip>
          </div>
        )}
      </div>

      {/* Attachments */}
      {turn.attachments && turn.attachments.length > 0 && (
        <div className="mb-2.5 flex flex-wrap gap-1.5 pl-7">
          {turn.attachments.map((att) => (
            <span
              key={att.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-2.5 py-1 text-xs text-on-surface"
            >
              <Icon
                name={att.type === 'code' ? 'code' : att.type === 'json' ? 'data_object' : 'description'}
                size={14}
                className="text-primary-ink"
              />
              <span>{att.name}</span>
              <span className="font-mono text-[10.5px] tabular-nums text-on-surface-muted">
                {att.tokens} tok
              </span>
            </span>
          ))}
        </div>
      )}

      {/* Collapsible Thinking Process */}
      {isModel && (turn.thoughts || turn.isThinking) && (
        <div className="mb-3 pl-7">
          <Collapsible.Root
            open={thoughtsOpen || Boolean(turn.isThinking)}
            onOpenChange={setThoughtsOpen}
          >
            <Collapsible.Trigger asChild>
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1 text-xs font-medium text-on-surface-variant transition-colors duration-100 hover:bg-surface-container-highest hover:text-on-surface"
              >
                <Icon
                  name="psychology"
                  size={15}
                  className={cn('text-primary-ink', turn.isThinking && 'animate-pulse')}
                />
                <span>
                  {turn.isThinking
                    ? 'Thinking...'
                    : `Thoughts${turn.thinkingMs ? ` · ${(turn.thinkingMs / 1000).toFixed(1)}s` : ''}`}
                </span>
                <Icon
                  name="expand_more"
                  size={15}
                  className={cn(
                    'transition-transform duration-150',
                    (thoughtsOpen || turn.isThinking) && 'rotate-180'
                  )}
                />
              </button>
            </Collapsible.Trigger>
            <Collapsible.Content className="mt-2 rounded-2xl border-l-2 border-primary bg-surface-container px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-wrap text-on-surface-variant">
              {turn.thoughts}
              {turn.isThinking && <span className="streaming-cursor" />}
            </Collapsible.Content>
          </Collapsible.Root>
        </div>
      )}

      {/* Body or Inline Editor */}
      <div className="pl-7">
        {editing ? (
          <TurnEditComposer
            initialValue={turn.content}
            onSave={handleSaveEdit}
            onCancel={() => setEditing(false)}
          />
        ) : isModel ? (
          <MarkdownRenderer
            content={turn.content}
            streaming={Boolean(turn.isStreaming && !turn.isThinking)}
          />
        ) : (
          <div className="whitespace-pre-wrap text-[14px] leading-[1.6] text-on-surface">
            {turn.content}
          </div>
        )}
      </div>
    </article>
  )
})

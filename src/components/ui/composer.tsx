import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button, type ButtonProps } from './button'
import { ChipGroup, type ChipVariant } from './chip'
import { Icon } from './icon'
import { Tooltip } from './tooltip'

/* -------------------------------------------------------------------------- */
/* Decoupled state/actions/meta contract                                       */
/*                                                                             */
/* Every compound piece reads this interface from Composer.Provider.           */
/* High-frequency workbenches can plug a `ComposerDraftStore` into             */
/* `meta.draftStore` so keystrokes update the native textarea & token meter    */
/* with ZERO React re-renders of the composer tree.                            */
/* -------------------------------------------------------------------------- */

export interface ComposerAttachment {
  id: string
  name: string
  icon?: string
  variant?: ChipVariant
}

export interface ComposerState {
  value: string
  attachments: ComposerAttachment[]
  submitting?: boolean
  disabled?: boolean
}

export interface ComposerActions {
  setValue: (value: string) => void
  submit: () => void
  stop?: () => void
  addAttachment?: (item: ComposerAttachment) => void
  removeAttachment?: (id: string) => void
  insertText?: (snippet: string, wrap?: [string, string]) => void
}

export interface ComposerDraftStore {
  getValue: () => string
  getHasText: () => boolean
  setFromInput: (next: string) => void
  setExternal: (next: string) => void
  subscribeValue: (fn: () => void) => () => void
  subscribeHasText: (fn: () => void) => () => void
}

export function createComposerDraftStore(
  inputRef: React.RefObject<HTMLTextAreaElement | null>,
  onValueChange?: (value: string) => void
): ComposerDraftStore {
  let value = ''
  let hasText = false
  const valSubs = new Set<() => void>()
  const hasSubs = new Set<() => void>()

  const notify = (next: string) => {
    value = next
    onValueChange?.(next)
    const nextHas = next.trim().length > 0
    if (nextHas !== hasText) {
      hasText = nextHas
      for (const fn of hasSubs) fn()
    }
    for (const fn of valSubs) fn()
  }

  return {
    getValue: () => value,
    getHasText: () => hasText,
    setFromInput: (next) => notify(next),
    setExternal: (next) => {
      const el = inputRef.current
      if (el && el.value !== next) {
        el.value = next
        if (!next) el.style.height = ''
      }
      notify(next)
    },
    subscribeValue: (fn) => {
      valSubs.add(fn)
      return () => valSubs.delete(fn)
    },
    subscribeHasText: (fn) => {
      hasSubs.add(fn)
      return () => hasSubs.delete(fn)
    },
  }
}

export interface ComposerMeta {
  inputRef: React.RefObject<HTMLTextAreaElement | null>
  charLimit?: number
  /** Optional external draft store for zero-re-render keystrokes on heavy surfaces. */
  draftStore?: ComposerDraftStore
}

export interface ComposerContextValue {
  state: ComposerState
  actions: ComposerActions
  meta: ComposerMeta
}

interface ComposerSubmitSlice {
  hasContent: boolean
  overLimit: boolean
  submitting: boolean
  disabled: boolean
  hasAttachments: boolean
}

const ComposerValueContext = React.createContext<string | null>(null)
const ComposerAttachmentsContext = React.createContext<ComposerAttachment[] | null>(null)
const ComposerSubmitContext = React.createContext<ComposerSubmitSlice | null>(null)
const ComposerActionsContext = React.createContext<ComposerActions | null>(null)
const ComposerMetaContext = React.createContext<ComposerMeta | null>(null)

export function useComposer(): ComposerContextValue {
  const value = React.useContext(ComposerValueContext)
  const attachments = React.useContext(ComposerAttachmentsContext)
  const submit = React.useContext(ComposerSubmitContext)
  const actions = React.useContext(ComposerActionsContext)
  const meta = React.useContext(ComposerMetaContext)
  if (value === null || attachments === null || !submit || !actions || !meta) {
    throw new Error('Composer primitives must be rendered inside <Composer.Provider>.')
  }
  return React.useMemo(
    () => ({
      state: {
        value: meta.draftStore ? meta.draftStore.getValue() : value,
        attachments,
        submitting: submit.submitting,
        disabled: submit.disabled,
      },
      actions,
      meta,
    }),
    [actions, attachments, meta, submit.disabled, submit.submitting, value]
  )
}

export function createInsertText(
  getValue: () => string,
  setValue: (next: string) => void,
  inputRef: React.RefObject<HTMLTextAreaElement | null>
) {
  return (snippet: string, wrap?: [string, string]) => {
    const el = inputRef.current
    const current = getValue()
    if (!el) {
      setValue(wrap ? `${current}${wrap[0]}${snippet}${wrap[1]}` : `${current}${snippet}`)
      return
    }
    const start = el.selectionStart ?? current.length
    const end = el.selectionEnd ?? current.length
    const selected = current.slice(start, end)
    const inserted = wrap ? `${wrap[0]}${selected || snippet}${wrap[1]}` : snippet
    const next = current.slice(0, start) + inserted + current.slice(end)
    setValue(next)
    const caretStart = wrap && !selected ? start + wrap[0].length : start + inserted.length
    const caretEnd = wrap && !selected ? caretStart + snippet.length : caretStart
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(caretStart, caretEnd)
    })
  }
}

export interface UseLocalComposerOptions {
  initialValue?: string
  initialAttachments?: ComposerAttachment[]
  charLimit?: number
  disabled?: boolean
  onSubmit: (payload: { value: string; attachments: ComposerAttachment[] }) => void
  resetOnSubmit?: boolean
}

export function useLocalComposer({
  initialValue = '',
  initialAttachments = [],
  charLimit,
  disabled = false,
  onSubmit,
  resetOnSubmit = true,
}: UseLocalComposerOptions): ComposerContextValue {
  const [value, setValue] = React.useState(initialValue)
  const [attachments, setAttachments] = React.useState<ComposerAttachment[]>(initialAttachments)
  const inputRef = React.useRef<HTMLTextAreaElement | null>(null)
  const valueRef = React.useRef(value)
  valueRef.current = value
  const attachmentsRef = React.useRef(attachments)
  attachmentsRef.current = attachments
  const onSubmitRef = React.useRef(onSubmit)
  onSubmitRef.current = onSubmit

  const actions = React.useMemo<ComposerActions>(() => {
    const insertText = createInsertText(() => valueRef.current, setValue, inputRef)
    return {
      setValue,
      insertText,
      addAttachment: (item) =>
        setAttachments((prev) => (prev.some((a) => a.id === item.id) ? prev : [...prev, item])),
      removeAttachment: (id) => setAttachments((prev) => prev.filter((a) => a.id !== id)),
      submit: () => {
        onSubmitRef.current({ value: valueRef.current, attachments: attachmentsRef.current })
        if (resetOnSubmit) {
          setValue('')
          setAttachments([])
        }
      },
    }
  }, [resetOnSubmit])

  const state = React.useMemo<ComposerState>(
    () => ({ value, attachments, disabled }),
    [value, attachments, disabled]
  )
  const meta = React.useMemo<ComposerMeta>(() => ({ inputRef, charLimit }), [charLimit])

  return React.useMemo(() => ({ state, actions, meta }), [state, actions, meta])
}

/* -------------------------------------------------------------------------- */
/* Provider                                                                    */
/* -------------------------------------------------------------------------- */

export interface ComposerProviderProps {
  state: ComposerState
  actions: ComposerActions
  meta: ComposerMeta
  children: React.ReactNode
}

export function ComposerProvider({ state, actions, meta, children }: ComposerProviderProps) {
  const hasAttachments = state.attachments.length > 0
  const hasContent = Boolean(state.value.trim() || hasAttachments)
  const overLimit = meta.charLimit !== undefined && state.value.length > meta.charLimit
  const submitting = Boolean(state.submitting)
  const disabled = Boolean(state.disabled)

  const submitSlice = React.useMemo<ComposerSubmitSlice>(
    () => ({ hasContent, overLimit, submitting, disabled, hasAttachments }),
    [disabled, hasAttachments, hasContent, overLimit, submitting]
  )

  return (
    <ComposerMetaContext.Provider value={meta}>
      <ComposerActionsContext.Provider value={actions}>
        <ComposerAttachmentsContext.Provider value={state.attachments}>
          <ComposerSubmitContext.Provider value={submitSlice}>
            <ComposerValueContext.Provider value={state.value}>
              {children}
            </ComposerValueContext.Provider>
          </ComposerSubmitContext.Provider>
        </ComposerAttachmentsContext.Provider>
      </ComposerActionsContext.Provider>
    </ComposerMetaContext.Provider>
  )
}

/* -------------------------------------------------------------------------- */
/* DropZone                                                                    */
/* -------------------------------------------------------------------------- */

export interface ComposerDropZoneProps extends React.HTMLAttributes<HTMLDivElement> {
  onFilesDrop?: (files: File[]) => void
  overlayLabel?: string
}

function fileIcon(name: string): string {
  if (/\.(ts|tsx|js|jsx|py|rs|go|css|html)$/i.test(name)) return 'code'
  if (/\.json$/i.test(name)) return 'data_object'
  if (/\.(png|jpg|jpeg|gif|webp|svg)$/i.test(name)) return 'image'
  return 'description'
}

export const ComposerDropZone = React.memo(function ComposerDropZone({
  onFilesDrop,
  overlayLabel = 'Drop files to attach',
  className,
  children,
  ...props
}: ComposerDropZoneProps) {
  const actions = React.useContext(ComposerActionsContext)
  if (!actions) throw new Error('Composer.DropZone must be rendered inside <Composer.Provider>.')
  const [dragging, setDragging] = React.useState(false)
  const depthRef = React.useRef(0)

  return (
    <div
      className={cn('relative', className)}
      onDragEnter={(e) => {
        e.preventDefault()
        depthRef.current += 1
        setDragging(true)
      }}
      onDragOver={(e) => {
        e.preventDefault()
      }}
      onDragLeave={(e) => {
        e.preventDefault()
        depthRef.current = Math.max(0, depthRef.current - 1)
        if (depthRef.current === 0) setDragging(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        depthRef.current = 0
        setDragging(false)
        const files = Array.from(e.dataTransfer.files)
        if (files.length === 0) return
        if (onFilesDrop) {
          onFilesDrop(files)
          return
        }
        files.forEach((f) => {
          actions.addAttachment?.({
            id: `drop-${f.name}-${f.size}`,
            name: f.name,
            icon: fileIcon(f.name),
            variant: 'tonal',
          })
        })
      }}
      {...props}
    >
      {children}
      {dragging && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-3xl bg-primary-container/90 text-[13px] font-semibold text-on-primary-container ring-2 ring-dashed ring-primary-ink"
        >
          <Icon name="upload_file" size={18} />
          <span>{overlayLabel}</span>
        </div>
      )}
    </div>
  )
})

/* -------------------------------------------------------------------------- */
/* Structural slots                                                            */
/* -------------------------------------------------------------------------- */

export const ComposerFrame = React.memo(function ComposerFrame({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-3xl bg-field px-3.5 py-2.5 ring-1 ring-field-edge transition-[box-shadow] duration-100 [contain:layout_style] focus-within:ring-outline',
        className
      )}
      {...props}
    />
  )
})

export const ComposerHeader = React.memo(function ComposerHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/70 px-1 pb-2 text-xs text-on-surface-variant',
        className
      )}
      {...props}
    />
  )
})

export interface ComposerAttachmentsProps {
  label?: string
  max?: number
  className?: string
}

export const ComposerAttachments = React.memo(function ComposerAttachments({
  label = 'Attachments',
  max = 4,
  className,
}: ComposerAttachmentsProps) {
  const attachments = React.useContext(ComposerAttachmentsContext)
  const actions = React.useContext(ComposerActionsContext)
  if (!attachments || !actions) {
    throw new Error('Composer.Attachments must be rendered inside <Composer.Provider>.')
  }
  const items = React.useMemo(
    () =>
      attachments.map((att) => ({
        id: att.id,
        label: att.name,
        icon: att.icon ?? 'description',
        variant: att.variant ?? 'tonal',
      })),
    [attachments]
  )
  return (
    <ChipGroup
      label={label}
      max={max}
      className={cn('mb-2 px-1', className)}
      items={items}
      onRemove={actions.removeAttachment}
    />
  )
})

/* -------------------------------------------------------------------------- */
/* Input — zero forced layout & zero React re-renders with draftStore          */
/* -------------------------------------------------------------------------- */

export interface ComposerInputProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> {
  submitOn?: 'mod-enter' | 'enter' | 'none'
  maxHeight?: number
}

function createAutoGrow(maxHeight: number) {
  let prevLen = -1
  let expanded = false
  let lastHeight = 0
  let singleLineChars = 0

  return (el: HTMLTextAreaElement, text: string) => {
    const firstRun = prevLen === -1
    const prev = firstRun ? 0 : prevLen
    prevLen = text.length

    if (text.length === 0) {
      if (expanded || el.style.height) {
        el.style.height = ''
        expanded = false
        lastHeight = 0
      }
      // Preserve exact wrapped placeholder height on initial mount (e.g. mobile composers).
      if (firstRun && el.placeholder.length > 26) {
        const sh = el.scrollHeight
        if (sh > 36) {
          const target = Math.min(maxHeight, sh)
          el.style.height = `${target}px`
          lastHeight = target
        }
      }
      return
    }

    const hasNewline = text.includes('\n')
    const shrinking = text.length < prev

    if (!hasNewline && !shrinking && !expanded) {
      if (singleLineChars === 0) {
        const w = el.clientWidth
        if (w > 0) singleLineChars = Math.max(24, Math.floor((w - 16) / 8.5))
      }
      if (text.length < singleLineChars) return
    }

    if (shrinking && expanded) {
      el.style.height = 'auto'
      const h = Math.min(maxHeight, el.scrollHeight)
      el.style.height = `${h}px`
      lastHeight = h
      if (h <= 40 && !hasNewline) expanded = false
      return
    }

    const sh = el.scrollHeight
    const target = Math.min(maxHeight, sh)
    if (target > lastHeight) {
      el.style.height = `${target}px`
      lastHeight = target
      if (target > 40) expanded = true
    }
  }
}

export const ComposerInput = React.memo(function ComposerInput({
  submitOn = 'mod-enter',
  maxHeight = 180,
  rows = 1,
  className,
  onKeyDown,
  ...props
}: ComposerInputProps) {
  const value = React.useContext(ComposerValueContext)
  const submit = React.useContext(ComposerSubmitContext)
  const actions = React.useContext(ComposerActionsContext)
  const meta = React.useContext(ComposerMetaContext)
  if (value === null || !submit || !actions || !meta) {
    throw new Error('Composer.Input must be rendered inside <Composer.Provider>.')
  }

  const draftStore = meta.draftStore
  const growRef = React.useRef<((el: HTMLTextAreaElement, text: string) => void) | null>(null)
  if (!growRef.current) growRef.current = createAutoGrow(maxHeight)

  React.useLayoutEffect(() => {
    if (draftStore) return
    const el = meta.inputRef.current
    if (el) growRef.current?.(el, value)
  }, [draftStore, value, meta.inputRef])

  const handleChange: React.ChangeEventHandler<HTMLTextAreaElement> = (e) => {
    const next = e.target.value
    if (draftStore) {
      draftStore.setFromInput(next)
      growRef.current?.(e.target, next)
    } else {
      actions.setValue(next)
    }
  }

  const handleKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement> = (e) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || submit.disabled || submit.submitting) return
    const overLimit =
      meta.charLimit !== undefined &&
      (draftStore ? draftStore.getValue().length > meta.charLimit : submit.overLimit)
    const canSubmit =
      !overLimit &&
      (draftStore ? draftStore.getHasText() || submit.hasAttachments : submit.hasContent)
    if (submitOn === 'mod-enter' && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      if (canSubmit) actions.submit()
    } else if (submitOn === 'enter' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (canSubmit) actions.submit()
    }
  }

  return (
    <textarea
      ref={meta.inputRef}
      rows={rows}
      {...(draftStore ? { defaultValue: draftStore.getValue() } : { value })}
      disabled={submit.disabled}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      style={{ maxHeight }}
      className={cn(
        'block w-full resize-none bg-transparent px-1.5 py-1 text-[14px] leading-relaxed text-on-surface placeholder:text-on-surface-muted outline-none disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
})

/* -------------------------------------------------------------------------- */
/* Footer & composable action primitives                                       */
/* -------------------------------------------------------------------------- */

export const ComposerFooter = React.memo(function ComposerFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('mt-1.5 flex flex-wrap items-center justify-between gap-2', className)}
      {...props}
    />
  )
})

export const ComposerActionsGroup = React.memo(function ComposerActionsGroup({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-wrap items-center gap-1', className)} {...props} />
})

export interface ComposerActionProps extends Omit<ButtonProps, 'children'> {
  icon: string
  label: string
  active?: boolean
}

export const ComposerAction = React.forwardRef<HTMLButtonElement, ComposerActionProps>(
  ({ icon, label, active, className, ...props }, ref) => (
    <Tooltip content={label}>
      <Button
        ref={ref}
        type="button"
        variant={active ? 'tonal' : 'ghost'}
        size="icon-sm"
        aria-label={label}
        aria-pressed={active}
        className={cn('text-on-surface-variant hover:text-on-surface', className)}
        {...props}
      >
        <Icon name={icon} size={18} />
      </Button>
    </Tooltip>
  )
)
ComposerAction.displayName = 'ComposerAction'

const FORMAT_PRESETS = {
  bold: { icon: 'format_bold', label: 'Bold (**text**)', snippet: 'bold', wrap: ['**', '**'] as [string, string] },
  italic: { icon: 'format_italic', label: 'Italic (*text*)', snippet: 'italic', wrap: ['*', '*'] as [string, string] },
  code: { icon: 'code', label: 'Inline code (`code`)', snippet: 'code', wrap: ['`', '`'] as [string, string] },
  mention: { icon: 'alternate_email', label: 'Mention someone', snippet: '@engineering ' },
  emoji: { icon: 'mood', label: 'Insert reaction', snippet: '✨ ' },
} as const

export type ComposerFormatKind = keyof typeof FORMAT_PRESETS

export const ComposerFormatAction = React.memo(function ComposerFormatAction({
  format,
  className,
}: {
  format: ComposerFormatKind
  className?: string
}) {
  const submit = React.useContext(ComposerSubmitContext)
  const actions = React.useContext(ComposerActionsContext)
  if (!submit || !actions) throw new Error('Composer.FormatAction must be rendered inside <Composer.Provider>.')
  const preset = FORMAT_PRESETS[format]
  return (
    <ComposerAction
      icon={preset.icon}
      label={preset.label}
      disabled={submit.disabled}
      className={className}
      onClick={() =>
        actions.insertText?.(preset.snippet, 'wrap' in preset ? preset.wrap : undefined)
      }
    />
  )
})

export const ComposerCommonActions = React.memo(function ComposerCommonActions({
  className,
}: {
  className?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)}>
      <ComposerFormatAction format="bold" />
      <ComposerFormatAction format="code" />
      <ComposerFormatAction format="mention" />
      <ComposerFormatAction format="emoji" />
    </span>
  )
})

/* -------------------------------------------------------------------------- */
/* Meta & Submit controls (work both inside Frame and outside when lifted)     */
/* -------------------------------------------------------------------------- */

const NOOP_SUB = () => () => {}

export const ComposerCharCount = React.memo(function ComposerCharCount({
  className,
}: {
  className?: string
}) {
  const value = React.useContext(ComposerValueContext)
  const meta = React.useContext(ComposerMetaContext)
  if (value === null || !meta) throw new Error('Composer.CharCount must be rendered inside <Composer.Provider>.')
  const storeValue = React.useSyncExternalStore(
    meta.draftStore ? meta.draftStore.subscribeValue : NOOP_SUB,
    meta.draftStore ? meta.draftStore.getValue : () => value
  )
  const len = storeValue.length
  const over = meta.charLimit !== undefined && len > meta.charLimit
  return (
    <span
      className={cn(
        'font-mono text-[11px] tabular-nums',
        over ? 'font-semibold text-danger' : 'text-on-surface-muted',
        className
      )}
    >
      {meta.charLimit !== undefined ? `${len}/${meta.charLimit}` : `${len} chars`}
    </span>
  )
})

export const ComposerShortcutHint = React.memo(function ComposerShortcutHint({
  children = 'Ctrl + Enter',
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'hidden font-mono text-[11px] tabular-nums text-on-surface-muted sm:inline',
        className
      )}
    >
      {children}
    </span>
  )
})

export interface ComposerSubmitProps extends Omit<ButtonProps, 'onClick'> {
  allowEmpty?: boolean
  stopLabel?: string
  icon?: string
}

export const ComposerSubmit = React.memo(function ComposerSubmit({
  allowEmpty = false,
  stopLabel = 'Stop',
  icon = 'keyboard_return',
  children = 'Send',
  size = 'md',
  disabled,
  ...props
}: ComposerSubmitProps) {
  const submit = React.useContext(ComposerSubmitContext)
  const actions = React.useContext(ComposerActionsContext)
  const meta = React.useContext(ComposerMetaContext)
  if (!submit || !actions || !meta) throw new Error('Composer.Submit must be rendered inside <Composer.Provider>.')

  const storeHasText = React.useSyncExternalStore(
    meta.draftStore ? meta.draftStore.subscribeHasText : NOOP_SUB,
    meta.draftStore ? meta.draftStore.getHasText : () => submit.hasContent
  )

  if (submit.submitting && actions.stop) {
    return (
      <Button type="button" variant="danger" size={size} onClick={actions.stop} {...props}>
        <Icon name="stop" size={16} filled />
        <span>{stopLabel}</span>
      </Button>
    )
  }

  const hasContent = meta.draftStore ? storeHasText || submit.hasAttachments : submit.hasContent
  const isEmpty = !allowEmpty && !hasContent

  return (
    <Button
      type="button"
      variant="filled"
      size={size}
      disabled={disabled || submit.disabled || isEmpty || submit.overLimit}
      onClick={actions.submit}
      {...props}
    >
      <span>{children}</span>
      {icon && <Icon name={icon} size={16} />}
    </Button>
  )
})

export const Composer = {
  Provider: ComposerProvider,
  DropZone: ComposerDropZone,
  Frame: ComposerFrame,
  Header: ComposerHeader,
  Attachments: ComposerAttachments,
  Input: ComposerInput,
  Footer: ComposerFooter,
  Actions: ComposerActionsGroup,
  Action: ComposerAction,
  FormatAction: ComposerFormatAction,
  CommonActions: ComposerCommonActions,
  CharCount: ComposerCharCount,
  ShortcutHint: ComposerShortcutHint,
  Submit: ComposerSubmit,
}

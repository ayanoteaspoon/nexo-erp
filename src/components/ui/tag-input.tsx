import * as React from 'react'
import { cn } from '@/lib/utils'
import { Chip, usePresence, type ChipVariant } from './chip'
import { useFieldControl } from './field'

export interface TagInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size'> {
  value: string[]
  onValueChange: (tags: string[]) => void
  /** Stop accepting new tags at this count. */
  max?: number
  /** Normalise raw text before it becomes a tag (default: trim). Return '' to drop it. */
  normalize?: (raw: string) => string
  /** Return a message to reject a tag; it shows via `onReject`. */
  validate?: (tag: string, tags: string[]) => string | null
  onReject?: (tag: string, reason: string) => void
  /** Matching ignores case when checking for duplicates. */
  caseSensitive?: boolean
  chipVariant?: ChipVariant
  error?: boolean
}

const SPLIT = /[,\n\t;]+/

/**
 * Free-text tags in one field. Enter, comma, semicolon or Tab adds; pasting
 * a list adds each entry; Backspace on an empty input selects the last tag,
 * and a second Backspace removes it; blur commits pending text.
 * Duplicates and anything `validate` rejects never enter the list.
 */
export const TagInput = React.forwardRef<HTMLInputElement, TagInputProps>(
  (
    {
      value,
      onValueChange,
      max,
      normalize = (raw) => raw.trim(),
      validate,
      onReject,
      caseSensitive = false,
      chipVariant = 'surface',
      error,
      placeholder,
      className,
      disabled,
      onKeyDown,
      onBlur,
      onPaste,
      ...rest
    },
    ref
  ) => {
    const { invalid, ...inputProps } = useFieldControl(rest)
    const isInvalid = error ?? invalid
    const [draft, setDraft] = React.useState('')
    // The tag the first Backspace selected. Derived against the current list, so it can't
    // point at a tag that was removed or is no longer last.
    const [armedTag, setArmedTag] = React.useState<string | null>(null)
    const lastTag = value.length > 0 ? value[value.length - 1] : null
    const armed = armedTag !== null && armedTag === lastTag
    const setArmed = (on: boolean) => setArmedTag(on ? lastTag : null)
    const full = max !== undefined && value.length >= max

    const commit = (raws: string[]) => {
      const key = (t: string) => (caseSensitive ? t : t.toLocaleLowerCase())
      const next = [...value]
      const seen = new Set(next.map(key))
      for (const raw of raws) {
        const tag = normalize(raw)
        if (!tag) continue
        if (max !== undefined && next.length >= max) {
          onReject?.(tag, `Up to ${max} tags`)
          continue
        }
        if (seen.has(key(tag))) {
          onReject?.(tag, 'Already added')
          continue
        }
        const reason = validate?.(tag, next)
        if (reason) {
          onReject?.(tag, reason)
          continue
        }
        seen.add(key(tag))
        next.push(tag)
      }
      if (next.length !== value.length) onValueChange(next)
    }

    const remove = (index: number) => onValueChange(value.filter((_, i) => i !== index))

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(e)
      if (e.defaultPrevented || e.nativeEvent.isComposing) return
      const adds = e.key === 'Enter' || e.key === ',' || e.key === ';' || (e.key === 'Tab' && draft.trim() !== '')
      if (adds) {
        if (e.key !== 'Tab' || draft.trim()) e.preventDefault()
        if (draft.trim()) {
          commit([draft])
          setDraft('')
        }
        return
      }
      if (e.key === 'Backspace' && draft === '' && value.length > 0) {
        e.preventDefault()
        if (armed) {
          remove(value.length - 1)
          setArmed(false)
        } else {
          setArmed(true)
        }
        return
      }
      if (armed) setArmed(false)
    }

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
      onPaste?.(e)
      const text = e.clipboardData.getData('text')
      if (e.defaultPrevented || !SPLIT.test(text)) return
      e.preventDefault()
      commit((draft + text).split(SPLIT))
      setDraft('')
    }

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      onBlur?.(e)
      setArmed(false)
      if (draft.trim()) {
        commit([draft])
        setDraft('')
      }
    }

    const entries = usePresence(
      value.map((tag, index) => ({ tag, index })),
      (t) => t.tag
    )
    const inputRef = React.useRef<HTMLInputElement | null>(null)
    const setRefs = (node: HTMLInputElement | null) => {
      inputRef.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    }

    return (
      <div
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            e.preventDefault()
            inputRef.current?.focus()
          }
        }}
        data-disabled={disabled || undefined}
        className={cn(
          'flex min-h-(--control-h) w-full cursor-text flex-wrap items-center gap-1.5 rounded-xl bg-field px-2 py-1.5 transition-[box-shadow,background-color] duration-100',
          isInvalid
            ? 'ring-[1.5px] ring-danger focus-within:ring-2'
            : 'inset-ring inset-ring-field-edge hover:bg-field-hover focus-within:bg-field focus-within:ring-2 focus-within:ring-primary-ink focus-within:inset-ring-0',
          'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45 data-[disabled]:grayscale',
          className
        )}
      >
        {entries.map((e) => {
          const last = e.state !== 'exit' && e.item.index === value.length - 1
          return (
            <Chip
              key={e.key}
              state={e.state}
              variant={armed && last ? 'tonal' : chipVariant}
              onRemove={disabled || e.state === 'exit' ? undefined : () => remove(value.indexOf(e.item.tag))}
              removeLabel={`Remove ${e.item.tag}`}
            >
              {e.item.tag}
            </Chip>
          )
        })}
        <input
          ref={setRefs}
          value={draft}
          disabled={disabled}
          onChange={(e) => {
            setDraft(e.target.value)
            if (armed) setArmed(false)
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={handleBlur}
          placeholder={value.length === 0 ? placeholder : undefined}
          aria-label={inputProps['aria-label'] ?? (inputProps.id ? undefined : 'Add tag')}
          readOnly={full}
          className="h-6 min-w-[6rem] flex-1 bg-transparent px-1 text-[13.5px] text-on-surface outline-none placeholder:text-on-surface-muted disabled:cursor-not-allowed"
          {...inputProps}
        />
      </div>
    )
  }
)
TagInput.displayName = 'TagInput'

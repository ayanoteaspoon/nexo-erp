import * as React from 'react'
import { cn } from '@/lib/utils'
import { useFieldControl } from './field'

export interface OtpInputProps {
  value: string
  onValueChange: (value: string) => void
  /** Number of slots (default 6). Ignored if `groups` is provided (sum of groups is used). */
  length?: number
  /** Visual groupings separated by dashes, e.g. `[3, 3]` for `EX6 – P90` or `[4, 4, 4]` for recovery codes. */
  groups?: number[]
  /** Shorthand for a single dash after N slots (kept for convenience; overridden by `groups`). */
  separatorAfter?: number
  /** Restrict characters to digits (`numeric`) or uppercase letters+digits (`alphanumeric`, e.g. `EX6P90`). */
  mode?: 'numeric' | 'alphanumeric'
  /** Mask characters like a PIN. */
  mask?: boolean
  disabled?: boolean
  onComplete?: (code: string) => void
  id?: string
  name?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  'aria-required'?: React.AriaAttributes['aria-required']
  className?: string
}

export function sanitizeOtp(raw: string, mode: 'numeric' | 'alphanumeric', maxLen: number): string {
  const cleaned =
    mode === 'numeric'
      ? raw.replace(/\D+/g, '')
      : raw.replace(/[^a-zA-Z0-9]+/g, '').toUpperCase()
  return cleaned.slice(0, maxLen)
}

/**
 * Single-input overlay 2FA / OTP / PIN primitive.
 *
 * Uses ONE real native `<input>` layered transparently over visual character
 * slots so pasting `EX6P90`, `EX6-P90`, or `EX6 P90`, selecting all (`Ctrl+A`),
 * copying (`Ctrl+C`), holding Backspace, and iOS/Android SMS autofill
 * (`autoComplete="one-time-code"`) all work natively without the classic
 * `[EX6P90]-[ ]` multi-input bug.
 */
export const OtpInput = React.forwardRef<HTMLInputElement, OtpInputProps>(function OtpInput(
  {
    value,
    onValueChange,
    length = 6,
    groups,
    separatorAfter,
    mode = 'numeric',
    mask = false,
    disabled = false,
    onComplete,
    name,
    className,
    ...fieldProps
  },
  forwardedRef
) {
  const { invalid, id, ...aria } = useFieldControl(fieldProps)
  const localRef = React.useRef<HTMLInputElement | null>(null)
  const [focused, setFocused] = React.useState(false)
  const [selection, setSelection] = React.useState<[number, number]>([0, 0])

  const setRefs = React.useCallback(
    (node: HTMLInputElement | null) => {
      localRef.current = node
      if (typeof forwardedRef === 'function') forwardedRef(node)
      else if (forwardedRef) forwardedRef.current = node
    },
    [forwardedRef]
  )

  const resolvedGroups = React.useMemo(() => {
    if (groups && groups.length > 0) return groups
    if (separatorAfter && separatorAfter > 0 && separatorAfter < length) {
      return [separatorAfter, length - separatorAfter]
    }
    return [length]
  }, [groups, length, separatorAfter])

  const totalLength = resolvedGroups.reduce((sum, n) => sum + n, 0)
  const normalized = sanitizeOtp(value, mode, totalLength)

  const syncSelection = React.useCallback(() => {
    const el = localRef.current
    if (!el) return
    const start = el.selectionStart ?? normalized.length
    const end = el.selectionEnd ?? start
    setSelection([start, end])
  }, [normalized.length])

  const commit = (raw: string) => {
    const next = sanitizeOtp(raw, mode, totalLength)
    onValueChange(next)
    if (next.length === totalLength && next !== normalized) {
      onComplete?.(next)
    }
    requestAnimationFrame(syncSelection)
  }

  let slotIndex = 0
  const [selStart, selEnd] = selection
  const hasRangeSelection = focused && selEnd > selStart
  const activeSlot = focused ? Math.min(selStart, totalLength - 1) : -1

  return (
    <div
      className={cn(
        'relative inline-flex max-w-full flex-wrap items-center gap-y-1.5 select-none',
        disabled && 'opacity-45',
        className
      )}
    >
      {/* Visual character slots */}
      <div className="inline-flex flex-wrap items-center gap-1.5" aria-hidden="true">
        {resolvedGroups.map((groupLen, groupIdx) => {
          const slots = Array.from({ length: groupLen }, () => {
            const idx = slotIndex
            slotIndex += 1
            const ch = normalized[idx] ?? ''
            const isSelected = hasRangeSelection && idx >= selStart && idx < selEnd
            const isCaret = !hasRangeSelection && focused && idx === activeSlot
            return (
              <span
                key={idx}
                data-active={isCaret || isSelected ? '' : undefined}
                data-filled={ch ? '' : undefined}
                className={cn(
                  'relative inline-flex h-11 w-10 items-center justify-center rounded-xl bg-field inset-ring inset-ring-field-edge font-mono text-[16px] font-semibold tabular-nums text-on-surface transition-[box-shadow,background-color] duration-100',
                  ch && 'ring-1 ring-outline-variant',
                  isSelected && 'bg-primary-container text-on-primary-container ring-2 ring-primary-ink inset-ring-0',
                  isCaret && 'bg-field ring-2 ring-primary-ink inset-ring-0',
                  invalid && 'ring-[1.5px] ring-danger'
                )}
              >
                {ch ? (
                  mask ? (
                    <span className="h-2 w-2 rounded-full bg-current" />
                  ) : (
                    ch
                  )
                ) : isCaret ? (
                  <span className="h-5 w-0.5 animate-pulse rounded-full bg-primary-ink" />
                ) : null}
              </span>
            )
          })

          return (
            <React.Fragment key={groupIdx}>
              <span className="inline-flex items-center gap-1.5">{slots}</span>
              {groupIdx < resolvedGroups.length - 1 && (
                <span className="px-0.5 font-mono text-sm text-on-surface-muted">–</span>
              )}
            </React.Fragment>
          )
        })}
      </div>

      {/* Single transparent native input spanning the entire slot row */}
      <input
        ref={setRefs}
        id={id}
        name={name}
        type="text"
        inputMode={mode === 'numeric' ? 'numeric' : 'text'}
        autoComplete="one-time-code"
        autoCapitalize={mode === 'alphanumeric' ? 'characters' : 'off'}
        autoCorrect="off"
        spellCheck={false}
        disabled={disabled}
        value={normalized}
        maxLength={totalLength + resolvedGroups.length * 2}
        aria-label={aria['aria-label'] ?? (!id ? `${totalLength}-character verification code` : undefined)}
        aria-describedby={aria['aria-describedby']}
        aria-invalid={aria['aria-invalid']}
        aria-required={aria['aria-required']}
        onFocus={() => {
          setFocused(true)
          requestAnimationFrame(syncSelection)
        }}
        onBlur={() => setFocused(false)}
        onSelect={syncSelection}
        onKeyUp={syncSelection}
        onClick={syncSelection}
        onChange={(e) => commit(e.target.value)}
        onPaste={(e) => {
          const text = e.clipboardData.getData('text')
          if (!text) return
          e.preventDefault()
          const cleaned = sanitizeOtp(text, mode, totalLength)
          // Full-length paste replaces the entire code regardless of caret position.
          if (cleaned.length >= totalLength) {
            commit(cleaned)
            return
          }
          const el = localRef.current
          const start = el?.selectionStart ?? normalized.length
          const end = el?.selectionEnd ?? start
          const spliced = normalized.slice(0, start) + cleaned + normalized.slice(end)
          commit(spliced)
        }}
        className="absolute inset-0 h-full w-full cursor-text opacity-0 outline-none disabled:cursor-not-allowed"
      />
    </div>
  )
})
OtpInput.displayName = 'OtpInput'

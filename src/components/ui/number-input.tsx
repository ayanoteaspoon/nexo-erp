import * as React from 'react'
import { cn } from '@/lib/utils'
import { useFieldControl } from './field'
import { Icon } from './icon'
import { useLocale } from './locale'

export interface NumberInputProps {
  value: number | undefined
  onValueChange: (value: number | undefined) => void
  min?: number
  max?: number
  step?: number
  /** Decimal places to preserve when stepping or formatting. */
  precision?: number
  /** Visual prefix, e.g. `$` or `€`. */
  prefix?: string
  /** Visual suffix, e.g. `%`, `ms`, `units`. */
  suffix?: string
  /** Format using the active `LocaleProvider` when blurred (default `true`). */
  formatOnBlur?: boolean
  /** Optional `Intl.NumberFormatOptions` when blurred (e.g. `{ style: 'currency', currency: 'USD' }`). */
  formatOptions?: Intl.NumberFormatOptions
  placeholder?: string
  disabled?: boolean
  id?: string
  name?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  'aria-required'?: React.AriaAttributes['aria-required']
  className?: string
}

function clamp(n: number, min?: number, max?: number) {
  if (min !== undefined && n < min) return min
  if (max !== undefined && n > max) return max
  return n
}

function roundTo(n: number, precision?: number) {
  if (precision === undefined) {
    return Math.round(n * 1e10) / 1e10
  }
  const factor = 10 ** precision
  return Math.round(n * factor) / factor
}

function parseLooseNumber(raw: string): number | undefined {
  const cleaned = raw.replace(/[^0-9eE.,+-]/g, '').trim()
  if (!cleaned || cleaned === '-' || cleaned === '.' || cleaned === '+') return undefined
  // Support both `1,234.56` and `1.234,56` European/LatAm inputs cleanly.
  const lastDot = cleaned.lastIndexOf('.')
  const lastComma = cleaned.lastIndexOf(',')
  let normalized = cleaned
  if (lastComma > lastDot) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.')
  } else {
    normalized = cleaned.replace(/,/g, '')
  }
  const n = Number(normalized)
  return Number.isFinite(n) ? n : undefined
}

/**
 * Numeric field with locale-aware blur formatting, keyboard stepping
 * (ArrowUp/Down, Shift×10), clamped bounds, and accessible +/- steppers.
 */
export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      value,
      onValueChange,
      min,
      max,
      step = 1,
      precision,
      prefix,
      suffix,
      formatOnBlur = true,
      formatOptions,
      placeholder = '0',
      disabled = false,
      name,
      className,
      ...fieldProps
    },
    ref
  ) => {
    const { invalid, ...aria } = useFieldControl(fieldProps)
    const { formatNumber } = useLocale()
    const [focused, setFocused] = React.useState(false)
    const [draft, setDraft] = React.useState(() => (value === undefined ? '' : String(value)))
    const typedSinceFocusRef = React.useRef(false)

    React.useEffect(() => {
      if (!focused) {
        setDraft(value === undefined ? '' : String(value))
      }
    }, [focused, value])

    const commit = (next: number | undefined) => {
      if (next === undefined) {
        onValueChange(undefined)
        return
      }
      const bounded = roundTo(clamp(next, min, max), precision)
      onValueChange(bounded)
      setDraft(String(bounded))
    }

    const stepBy = (delta: number) => {
      if (disabled) return
      const base = value ?? (min !== undefined && min > 0 ? min : 0)
      commit(base + delta)
    }

    const displayValue = React.useMemo(() => {
      if (focused) return draft
      if (value === undefined) return ''
      if (!formatOnBlur) return String(value)
      return formatNumber(value, {
        ...(precision !== undefined && {
          minimumFractionDigits: precision,
          maximumFractionDigits: precision,
        }),
        ...formatOptions,
      })
    }, [draft, focused, formatNumber, formatOnBlur, formatOptions, precision, value])

    const atMin = value !== undefined && min !== undefined && value <= min
    const atMax = value !== undefined && max !== undefined && value >= max

    return (
      <div
        className={cn(
          'flex h-(--control-h) w-full min-w-0 items-center overflow-hidden rounded-xl bg-field inset-ring inset-ring-field-edge transition-[box-shadow,background-color] duration-100',
          'hover:bg-field-hover focus-within:bg-field focus-within:ring-2 focus-within:ring-primary-ink focus-within:inset-ring-0',
          invalid && 'ring-[1.5px] ring-danger focus-within:ring-danger',
          disabled && 'pointer-events-none opacity-45 grayscale',
          className
        )}
      >
        {prefix && (
          <span className="pl-3 pr-1 font-mono text-[13px] text-on-surface-muted select-none">
            {prefix}
          </span>
        )}
        <input
          ref={ref}
          type="text"
          size={1}
          inputMode="decimal"
          role="spinbutton"
          name={name}
          disabled={disabled}
          value={displayValue}
          placeholder={placeholder}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          {...aria}
          onFocus={(e) => {
            setFocused(true)
            typedSinceFocusRef.current = false
            setDraft(value === undefined ? '' : String(value))
            const el = e.target
            requestAnimationFrame(() => {
              if (!typedSinceFocusRef.current && document.activeElement === el) {
                el.select()
              }
            })
          }}
          onBlur={() => {
            setFocused(false)
            const parsed = parseLooseNumber(draft)
            commit(parsed)
          }}
          onChange={(e) => {
            typedSinceFocusRef.current = true
            const raw = e.target.value
            setDraft(raw)
            const parsed = parseLooseNumber(raw)
            if (raw.trim() === '') onValueChange(undefined)
            else if (parsed !== undefined) onValueChange(parsed)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              stepBy(step * (e.shiftKey ? 10 : 1))
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              stepBy(-step * (e.shiftKey ? 10 : 1))
            }
          }}
          className={cn(
            'h-full w-0 min-w-0 flex-1 bg-transparent font-mono text-[13.5px] tabular-nums text-on-surface placeholder:text-on-surface-muted outline-none',
            prefix ? 'pl-0.5 pr-2' : 'px-3'
          )}
        />
        {suffix && (
          <span className="pr-2 font-mono text-[12px] text-on-surface-muted select-none">
            {suffix}
          </span>
        )}
        <div className="flex h-full shrink-0 items-center border-l border-outline-variant/70">
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled || atMin}
            aria-label="Decrease value"
            onClick={() => stepBy(-step)}
            className="inline-flex h-full w-8 cursor-pointer items-center justify-center text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Icon name="remove" size={16} />
          </button>
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled || atMax}
            aria-label="Increase value"
            onClick={() => stepBy(step)}
            className="inline-flex h-full w-8 cursor-pointer items-center justify-center border-l border-outline-variant/60 text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Icon name="add" size={16} />
          </button>
        </div>
      </div>
    )
  }
)
NumberInput.displayName = 'NumberInput'

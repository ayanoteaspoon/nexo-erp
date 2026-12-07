import * as React from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import type { DateRange } from '@daypicker/react'
import { cn } from '@/lib/utils'
import { Badge } from './badge'
import { Button } from './button'
import { Calendar } from './calendar'
import { formatRange, hoverRangeDay, IDLE_DRAFT, pickRangeDay, rangeDraftPreview, type RangeDraft } from './date-picker'
import { Icon } from './icon'
import { useLocale } from './locale'
import { NumberInput } from './number-input'
import { SegmentedControl } from './segmented-control'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'
import { Tooltip } from './tooltip'
import { MEDIA, useMediaQuery } from '@/lib/use-media-query'

/* -------------------------------------------------------------------------- */
/* Date math helpers                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Passing `onSelect` puts DayPicker v10's `useRange` into controlled mode so it
 * always reflects our `selected` prop (including resets to `undefined` or a
 * single `from` endpoint), while `onDayClick` drives our exact state machine.
 */
const NOOP_RANGE_SELECT = () => {}

function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function addDays(d: Date, days: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + days)
  return x
}

function diffDaysInclusive(from: Date, to: Date): number {
  const ms = startOfDay(to).getTime() - startOfDay(from).getTime()
  return Math.max(1, Math.round(ms / 86_400_000) + 1)
}

function isWholeMonth(from: Date, to: Date): boolean {
  const f = startOfDay(from)
  const t = startOfDay(to)
  if (f.getDate() !== 1) return false
  const endOfMonth = new Date(f.getFullYear(), f.getMonth() + 1, 0)
  return t.getTime() === endOfMonth.getTime()
}

/** Shifts a date interval backward (-1) or forward (+1) by one full period. */
export function shiftInterval(range: DateRange, direction: -1 | 1): DateRange {
  if (!range.from) return range
  const from = startOfDay(range.from)
  const to = startOfDay(range.to ?? range.from)

  if (isWholeMonth(from, to)) {
    const nextFrom = new Date(from.getFullYear(), from.getMonth() + direction, 1)
    const nextTo = new Date(nextFrom.getFullYear(), nextFrom.getMonth() + 1, 0)
    return { from: nextFrom, to: nextTo }
  }

  const span = diffDaysInclusive(from, to)
  return {
    from: addDays(from, direction * span),
    to: addDays(to, direction * span),
  }
}

/** Returns the immediately preceding comparison interval of equal length. */
export function getPreviousInterval(range: DateRange | undefined): DateRange | undefined {
  if (!range?.from) return undefined
  return shiftInterval(range, -1)
}

export type IntervalWindow = '7d' | '30d' | '90d' | 'month' | 'custom'

export function buildIntervalWindow(window: Exclude<IntervalWindow, 'custom'>, anchor = new Date()): DateRange {
  const today = startOfDay(anchor)
  if (window === '7d') return { from: addDays(today, -6), to: today }
  if (window === '30d') return { from: addDays(today, -29), to: today }
  if (window === '90d') return { from: addDays(today, -89), to: today }
  return {
    from: new Date(today.getFullYear(), today.getMonth(), 1),
    to: new Date(today.getFullYear(), today.getMonth() + 1, 0),
  }
}

function detectWindow(range: DateRange | undefined): IntervalWindow {
  if (!range?.from) return 'custom'
  const from = startOfDay(range.from)
  const to = startOfDay(range.to ?? range.from)
  if (isWholeMonth(from, to)) return 'month'
  const days = diffDaysInclusive(from, to)
  if (days === 7) return '7d'
  if (days === 30) return '30d'
  if (days === 90) return '90d'
  return 'custom'
}

/* -------------------------------------------------------------------------- */
/* DateIntervalPicker — steppable dashboard interval (‹ range › + presets)     */
/* -------------------------------------------------------------------------- */

export interface DateIntervalPickerProps {
  value: DateRange
  onValueChange: (next: DateRange) => void
  /** Prevent stepping past today (default `true`). */
  disableFuture?: boolean
  /** Show quick window presets (`7D / 30D / 90D / Month`). Default `true`. */
  showPresets?: boolean
  /** Show computed comparison period below/beside the control. */
  showCompare?: boolean
  className?: string
}

/**
 * Dashboard interval-date control: quick window presets (with animated sliding
 * pill), `‹` / `›` period-shifting arrows, clickable range calendar popover,
 * and optional previous-period comparison readout.
 */
export function DateIntervalPicker({
  value,
  onValueChange,
  disableFuture = true,
  showPresets = true,
  showCompare = false,
  className,
}: DateIntervalPickerProps) {
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState<RangeDraft>(IDLE_DRAFT)
  const narrow = useMediaQuery(MEDIA.phone)
  const today = startOfDay(new Date())
  const activeWindow = detectWindow(value)

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    setDraft(IDLE_DRAFT)
  }

  const handlePopoverDayClick = (day: Date) => {
    if (disableFuture && startOfDay(day).getTime() > today.getTime()) return
    const pick = pickRangeDay(draft, day)
    if (pick.kind === 'started') {
      setDraft(pick.draft)
      return
    }
    onValueChange(pick.range)
    handleOpenChange(false)
  }

  const popoverSelected = rangeDraftPreview(draft, value) ?? value

  const canStepForward = React.useMemo(() => {
    if (!disableFuture || !value.from) return true
    const to = startOfDay(value.to ?? value.from)
    return to.getTime() < today.getTime()
  }, [disableFuture, today, value.from, value.to])

  const spanDays = value.from ? diffDaysInclusive(value.from, value.to ?? value.from) : 0
  const compareRange = showCompare ? getPreviousInterval(value) : undefined

  const handleStep = (dir: -1 | 1) => {
    const shifted = shiftInterval(value, dir)
    if (dir === 1 && disableFuture && shifted.to && shifted.to.getTime() > today.getTime()) {
      // Clamp forward step cleanly to end on today while preserving span.
      const clampedTo = today
      onValueChange({ from: addDays(clampedTo, -(spanDays - 1)), to: clampedTo })
      return
    }
    onValueChange(shifted)
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex flex-wrap items-center gap-2">
        {/* Steppable interval pill: ‹  [calendar range]  › */}
        <div className="inline-flex h-(--control-h) items-center overflow-hidden rounded-full bg-surface-container-high ring-1 ring-outline-variant">
          <Tooltip content="Previous period">
            <button
              type="button"
              aria-label="Previous period"
              onClick={() => handleStep(-1)}
              className="inline-flex h-full w-9 cursor-pointer items-center justify-center text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-ink"
            >
              <Icon name="chevron_left" size={18} />
            </button>
          </Tooltip>

          <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange}>
            <PopoverPrimitive.Trigger asChild>
              <button
                type="button"
                aria-label="Choose custom date interval"
                className="inline-flex h-full cursor-pointer items-center gap-2 border-x border-outline-variant/70 px-3 text-[13px] font-medium tabular-nums text-on-surface transition-colors hover:bg-surface-container-highest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-ink"
              >
                <Icon name="date_range" size={16} className="text-primary-ink" />
                <span className="whitespace-nowrap">{formatRange(value) || 'Pick interval'}</span>
                {spanDays > 0 && (
                  <span className="hidden rounded-full bg-surface-container px-1.5 py-0.5 font-mono text-[10.5px] text-on-surface-muted sm:inline">
                    {spanDays}d
                  </span>
                )}
              </button>
            </PopoverPrimitive.Trigger>
            <PopoverPrimitive.Portal>
              <PopoverPrimitive.Content
                align={narrow ? 'center' : 'start'}
                sideOffset={6}
                collisionPadding={8}
                onMouseLeave={() => setDraft((d) => hoverRangeDay(d, null))}
                className="m3-pop z-50 flex flex-col items-center rounded-2xl bg-surface-floating p-3 text-on-surface shadow-xl ring-1 ring-outline-variant outline-none"
              >
                <Calendar
                  mode="range"
                  numberOfMonths={narrow ? 1 : 2}
                  selected={popoverSelected}
                  onSelect={NOOP_RANGE_SELECT}
                  defaultMonth={value.from}
                  disabled={disableFuture ? { after: today } : undefined}
                  onDayClick={handlePopoverDayClick}
                  onDayMouseEnter={(day) => setDraft((d) => hoverRangeDay(d, day))}
                  autoFocus
                />
                {draft.phase === 'pickingEnd' && (
                  <p className="mt-2 text-center text-[11.5px] text-on-surface-muted">
                    Start selected · pick an end date
                  </p>
                )}
              </PopoverPrimitive.Content>
            </PopoverPrimitive.Portal>
          </PopoverPrimitive.Root>

          <Tooltip content="Next period">
            <button
              type="button"
              aria-label="Next period"
              disabled={!canStepForward}
              onClick={() => handleStep(1)}
              className="inline-flex h-full w-9 cursor-pointer items-center justify-center text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-ink disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Icon name="chevron_right" size={18} />
            </button>
          </Tooltip>
        </div>

        {/* Animated quick window presets */}
        {showPresets && (
          <SegmentedControl<Exclude<IntervalWindow, 'custom'>>
            value={activeWindow === 'custom' ? null : activeWindow}
            onChange={(w) => onValueChange(buildIntervalWindow(w))}
            options={[
              { value: '7d', label: '7D' },
              { value: '30d', label: '30D' },
              { value: '90d', label: '90D' },
              { value: 'month', label: 'Month' },
            ]}
          />
        )}

        {canStepForward && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              onValueChange(
                buildIntervalWindow(activeWindow === 'custom' ? '7d' : activeWindow)
              )
            }
          >
            Latest
          </Button>
        )}
      </div>

      {showCompare && compareRange && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-muted">
          <Icon name="compare_arrows" size={14} />
          <span>
            Compared to previous period:{' '}
            <span className="font-mono text-on-surface-variant">{formatRange(compareRange)}</span>
          </span>
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* RecurrenceInterval — recurring date cadence builder (every N days/wks/mos)  */
/* -------------------------------------------------------------------------- */

export type RecurrenceUnit = 'day' | 'week' | 'month'

export interface RecurrenceRule {
  every: number
  unit: RecurrenceUnit
  /** Weekday numbers (0 = Sun … 6 = Sat), used when `unit === 'week'`. */
  weekdays: number[]
}

const WEEKDAYS = [
  { id: 1, short: 'M', label: 'Monday' },
  { id: 2, short: 'T', label: 'Tuesday' },
  { id: 3, short: 'W', label: 'Wednesday' },
  { id: 4, short: 'T', label: 'Thursday' },
  { id: 5, short: 'F', label: 'Friday' },
  { id: 6, short: 'S', label: 'Saturday' },
  { id: 0, short: 'S', label: 'Sunday' },
]

export function getNextOccurrences(rule: RecurrenceRule, count = 3, from = new Date()): Date[] {
  const start = startOfDay(from)
  const every = Math.max(1, Math.round(rule.every || 1))
  const out: Date[] = []

  if (rule.unit === 'day') {
    for (let i = 1; i <= count; i += 1) out.push(addDays(start, i * every))
    return out
  }

  if (rule.unit === 'month') {
    for (let i = 1; i <= count; i += 1) {
      out.push(new Date(start.getFullYear(), start.getMonth() + i * every, start.getDate()))
    }
    return out
  }

  // Weekly cadence respecting chosen weekdays.
  const days = rule.weekdays.length > 0 ? new Set(rule.weekdays) : new Set([start.getDay()])
  let cursor = addDays(start, 1)
  let guard = 0
  while (out.length < count && guard < 400) {
    guard += 1
    const weekOffset = Math.floor((cursor.getTime() - start.getTime()) / (7 * 86_400_000))
    if (weekOffset % every === 0 && days.has(cursor.getDay())) {
      out.push(new Date(cursor))
    }
    cursor = addDays(cursor, 1)
  }
  return out
}

export function RecurrenceInterval({
  value,
  onValueChange,
  className,
}: {
  value: RecurrenceRule
  onValueChange: (next: RecurrenceRule) => void
  className?: string
}) {
  const { formatDate } = useLocale()
  const nextDates = React.useMemo(() => getNextOccurrences(value, 3), [value])

  const toggleDay = (dayId: number) => {
    const exists = value.weekdays.includes(dayId)
    const nextDays = exists
      ? value.weekdays.length > 1
        ? value.weekdays.filter((d) => d !== dayId)
        : value.weekdays
      : [...value.weekdays, dayId]
    onValueChange({ ...value, weekdays: nextDays })
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-medium text-on-surface-variant">Repeat every</span>
        <NumberInput
          value={value.every}
          onValueChange={(n) => onValueChange({ ...value, every: Math.max(1, n ?? 1) })}
          min={1}
          max={90}
          precision={0}
          aria-label="Interval count"
          className="w-32"
        />
        <Select
          value={value.unit}
          onValueChange={(u) => onValueChange({ ...value, unit: u as RecurrenceUnit })}
        >
          <SelectTrigger className="w-32" aria-label="Interval unit">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="day">{value.every === 1 ? 'Day' : 'Days'}</SelectItem>
            <SelectItem value="week">{value.every === 1 ? 'Week' : 'Weeks'}</SelectItem>
            <SelectItem value="month">{value.every === 1 ? 'Month' : 'Months'}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {value.unit === 'week' && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Repeat on weekdays">
          {WEEKDAYS.map((d) => {
            const active = value.weekdays.includes(d.id)
            return (
              <button
                key={d.id}
                type="button"
                aria-label={d.label}
                aria-pressed={active}
                onClick={() => toggleDay(d.id)}
                className={cn(
                  'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full font-mono text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink',
                  active
                    ? 'scale-100 bg-control text-on-control'
                    : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest hover:text-on-surface'
                )}
              >
                {d.short}
              </button>
            )
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5 text-xs text-on-surface-muted">
        <Icon name="event_repeat" size={14} className="text-primary-ink" />
        <span>Next runs:</span>
        {nextDates.map((d) => (
          <Badge key={d.getTime()} variant="surface" className="font-mono">
            {formatDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}
          </Badge>
        ))}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* DateSpanCalendar — 2-day calendar picker (Outbound/Inbound, Off-days/PTO)   */
/* -------------------------------------------------------------------------- */

export interface DateSpanCalendarProps {
  value: DateRange | undefined
  onValueChange: (next: DateRange | undefined) => void
  /** Label for the start date slot (e.g. `"Outbound"` or `"First day off"`). */
  startLabel?: string
  /** Label for the end date slot (e.g. `"Inbound"` or `"Last day off"`). */
  endLabel?: string
  /** Count nights between dates (`nights`, e.g. trips/hotels) or inclusive days (`days`, e.g. PTO/off-days). */
  unit?: 'nights' | 'days'
  /** Earliest selectable date (defaults to today when omitted if `disablePast` is true). */
  fromDate?: Date
  disablePast?: boolean
  className?: string
}

/**
 * Interactive 2-day calendar interval picker built for trips (Outbound → Inbound)
 * and off-days / PTO requests:
 * - Click Day 1 to set start, hover to preview the span live, click Day 2 to finish.
 * - Click either endpoint pill at the top to refine Outbound or Inbound directly.
 * - Shows 2 months side-by-side on desktop, 1 month on phones.
 */
export function DateSpanCalendar({
  value,
  onValueChange,
  startLabel = 'Outbound',
  endLabel = 'Inbound',
  unit = 'nights',
  fromDate,
  disablePast = false,
  className,
}: DateSpanCalendarProps) {
  const { formatDate } = useLocale()
  const narrow = useMediaQuery(MEDIA.phone)
  const [picking, setPicking] = React.useState<'start' | 'end' | null>(() =>
    value?.from && value?.to ? null : value?.from ? 'end' : 'start'
  )
  const [hovered, setHovered] = React.useState<Date | undefined>(undefined)

  const minDate = fromDate ?? (disablePast ? startOfDay(new Date()) : undefined)

  const handleDayClick = (day: Date) => {
    const clicked = startOfDay(day)
    if (minDate && clicked.getTime() < startOfDay(minDate).getTime()) return

    // Settled complete range: clicking any day starts a fresh span from that day.
    if (picking === null) {
      onValueChange({ from: clicked, to: undefined })
      setPicking('end')
      return
    }

    if (picking === 'start') {
      if (value?.to && clicked.getTime() <= startOfDay(value.to).getTime()) {
        // Refining Outbound before existing Inbound -> complete and unfocus.
        onValueChange({ from: clicked, to: value.to })
        setPicking(null)
        setHovered(undefined)
        return
      }
      // New Outbound after old Inbound (or no Inbound yet) -> pick Inbound next.
      onValueChange({ from: clicked, to: undefined })
      setPicking('end')
      return
    }

    // picking === 'end'
    if (!value?.from) {
      onValueChange({ from: undefined, to: clicked })
      setPicking('start')
      return
    }
    const fromTime = startOfDay(value.from).getTime()
    if (clicked.getTime() < fromTime) {
      // Clicked earlier than Outbound -> restart cleanly from this new Outbound date.
      onValueChange({ from: clicked, to: undefined })
      setPicking('end')
      return
    }
    onValueChange({ from: value.from, to: clicked })
    setPicking(null)
    setHovered(undefined)
  }

  // Live hover preview while completing an open-ended span.
  const previewRange: DateRange | undefined = React.useMemo(() => {
    if (!hovered) return undefined
    const h = startOfDay(hovered)
    if (picking === 'end' && value?.from && !value?.to) {
      const f = startOfDay(value.from)
      return h.getTime() >= f.getTime() ? { from: f, to: h } : undefined
    }
    if (picking === 'start' && !value?.from && value?.to) {
      const t = startOfDay(value.to)
      return h.getTime() <= t.getTime() ? { from: h, to: t } : undefined
    }
    return undefined
  }, [hovered, picking, value])

  const spanCount = React.useMemo(() => {
    if (!value?.from || !value?.to) return null
    const inclusive = diffDaysInclusive(value.from, value.to)
    return unit === 'nights' ? Math.max(0, inclusive - 1) : inclusive
  }, [unit, value])

  const spanLabel =
    spanCount === null
      ? picking === 'start'
        ? `Pick ${startLabel.toLowerCase()} date`
        : picking === 'end' || (value?.from && !value?.to)
          ? `Pick ${endLabel.toLowerCase()} date`
          : `Pick ${startLabel.toLowerCase()} date`
      : unit === 'nights'
        ? `${spanCount} ${spanCount === 1 ? 'night' : 'nights'}`
        : `${spanCount} ${spanCount === 1 ? 'day' : 'days'}`

  const fmtEndpoint = (d: Date | undefined) =>
    d ? formatDate(d, { weekday: 'short', month: 'short', day: 'numeric' }) : 'Select date'

  return (
    <div
      className={cn('min-w-0 space-y-3', className)}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && picking !== null) {
          setPicking(null)
          setHovered(undefined)
        }
      }}
    >
      {/* Outbound -> Inbound endpoint bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="grid w-full min-w-0 grid-cols-2 gap-2 sm:w-auto sm:flex-1 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <button
            type="button"
            aria-pressed={picking === 'start'}
            onClick={() => {
              setHovered(undefined)
              setPicking((cur) => (cur === 'start' ? null : 'start'))
            }}
            className={cn(
              'flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-xl bg-field px-3 py-2 text-left transition-all outline-none',
              'hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-primary-ink',
              picking === 'start' ? 'ring-2 ring-primary-ink' : 'ring-1 ring-outline-variant/80'
            )}
          >
            <span className="type-label truncate text-on-surface-muted">{startLabel}</span>
            <span className={cn('truncate text-[13px] font-semibold tabular-nums', value?.from ? 'text-on-surface' : 'text-on-surface-muted')}>
              {fmtEndpoint(value?.from)}
            </span>
          </button>

          <span aria-hidden="true" className="hidden justify-center text-on-surface-muted sm:inline-flex">
            <Icon name="arrow_forward" size={16} />
          </span>

          <button
            type="button"
            aria-pressed={picking === 'end'}
            onClick={() => {
              setHovered(undefined)
              setPicking((cur) => (cur === 'end' ? null : 'end'))
            }}
            className={cn(
              'flex min-w-0 cursor-pointer flex-col gap-0.5 rounded-xl bg-field px-3 py-2 text-left transition-all outline-none',
              'hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-primary-ink',
              picking === 'end' ? 'ring-2 ring-primary-ink' : 'ring-1 ring-outline-variant/80'
            )}
          >
            <span className="type-label truncate text-on-surface-muted">{endLabel}</span>
            <span className={cn('truncate text-[13px] font-semibold tabular-nums', value?.to ? 'text-on-surface' : 'text-on-surface-muted')}>
              {fmtEndpoint(value?.to)}
            </span>
          </button>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-start">
          <Badge variant={spanCount !== null ? 'tonal' : 'surface'} className="tabular-nums">
            {spanLabel}
          </Badge>
          {(value?.from || value?.to) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onValueChange(undefined)
                setPicking('start')
                setHovered(undefined)
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Inline 2-month (desktop) / 1-month (phone) calendar */}
      <div
        onMouseLeave={() => setHovered(undefined)}
        className="flex justify-center overflow-x-auto rounded-2xl bg-surface-container/60 p-2 ring-1 ring-outline-variant/60 sm:p-3"
      >
        <Calendar
          mode="range"
          numberOfMonths={narrow ? 1 : 2}
          selected={previewRange ?? value}
          onSelect={NOOP_RANGE_SELECT}
          defaultMonth={value?.from ?? minDate}
          disabled={minDate ? { before: minDate } : undefined}
          onDayClick={handleDayClick}
          onDayMouseEnter={(day) => {
            if (
              (picking === 'end' && value?.from && !value?.to) ||
              (picking === 'start' && !value?.from && value?.to)
            ) {
              setHovered(day)
            }
          }}
        />
      </div>
    </div>
  )
}

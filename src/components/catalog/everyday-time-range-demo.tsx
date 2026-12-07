import * as React from 'react'
import { Field } from '@/components/ui/field'
import { Separator } from '@/components/ui/separator'
import {
  RangeInput,
  SelectRangeInput,
  TimeRangeInput,
  type RangeOption,
  type SelectRangeValue,
  type TimeRangeValue,
} from '@/components/ui/time-range'

const WEEKDAY_OPTIONS: RangeOption[] = [
  { value: 'mon', label: 'Monday', shortLabel: 'Mon' },
  { value: 'tue', label: 'Tuesday', shortLabel: 'Tue' },
  { value: 'wed', label: 'Wednesday', shortLabel: 'Wed' },
  { value: 'thu', label: 'Thursday', shortLabel: 'Thu' },
  { value: 'fri', label: 'Friday', shortLabel: 'Fri' },
  { value: 'sat', label: 'Saturday', shortLabel: 'Sat' },
  { value: 'sun', label: 'Sunday', shortLabel: 'Sun' },
]

const YEAR_OPTIONS: RangeOption[] = Array.from({ length: 9 }, (_, i) => {
  const y = String(2020 + i)
  return { value: y, label: y }
})

const SHORT_DATE_OPTIONS: RangeOption[] = [
  'Nov 25', 'Nov 26', 'Nov 27', 'Nov 28', 'Nov 29', 'Nov 30',
  'Dec 01', 'Dec 02', 'Dec 03', 'Dec 04', 'Dec 05', 'Dec 06',
].map((d) => ({ value: d.toLowerCase().replace(' ', '-'), label: d }))

export function TimeRangeDemo() {
  const [hours, setHours] = React.useState<TimeRangeValue>({ start: 9 * 60, end: 17 * 60 + 30 })
  const [shift, setShift] = React.useState<TimeRangeValue>({ start: 22 * 60, end: 6 * 60 })
  const [days, setDays] = React.useState<SelectRangeValue>({ start: 'mon', end: 'tue' })
  const [years, setYears] = React.useState<SelectRangeValue>({ start: '2024', end: '2026' })
  const [shortDates, setShortDates] = React.useState<SelectRangeValue>({ start: 'nov-27', end: 'dec-04' })
  const [price, setPrice] = React.useState({ from: '25', to: '180' })

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Business hours (HH:MM → HH:MM)" description="Type digits directly (e.g. 0930), ArrowUp/Down, or open menu.">
          <TimeRangeInput value={hours} onValueChange={setHours} allowOvernight={false} />
        </Field>

        <Field label="Night shift (overnight +1d)" description="End earlier than start rolls into next day cleanly.">
          <TimeRangeInput value={shift} onValueChange={setShift} allowOvernight />
        </Field>
      </div>

      <Separator />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Short date range (Nov 27 → Dec 04)" description="ArrowUp/Down steps either side or pick from the 2-column popover.">
          <SelectRangeInput
            options={SHORT_DATE_OPTIONS}
            value={shortDates}
            onValueChange={setShortDates}
            icon="date_range"
            formatSpan={(n) => `${n}d`}
          />
        </Field>

        <Field label="Year range (2024 → 2026)" description="Great for fiscal periods, cohorts, or filters.">
          <SelectRangeInput
            options={YEAR_OPTIONS}
            value={years}
            onValueChange={setYears}
            icon="calendar_today"
            formatSpan={(n) => `${n} yr${n === 1 ? '' : 's'}`}
          />
        </Field>

        <Field label="Weekday range (Mon → Tue)" description="Supports wrap-around too (e.g. Fri → Mon).">
          <SelectRangeInput
            options={WEEKDAY_OPTIONS}
            value={days}
            onValueChange={setDays}
            allowWrap
            icon="event"
            formatSpan={(n) => `${n}d`}
          />
        </Field>

        <Field label="Price filter (freeform RangeInput)" description="Same single-box min → max pattern for numeric bounds.">
          <RangeInput from={price.from} to={price.to} onChange={setPrice} prefix="$" fromPlaceholder="Min" toPlaceholder="Max" />
        </Field>
      </div>
    </div>
  )
}

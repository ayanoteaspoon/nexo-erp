import * as React from 'react'
import { Field } from '@/components/ui/field'
import { DatePicker, DateRangePicker, type DateRange } from '@/components/ui/date-picker'

export function DatePickerDemo() {
  const [date, setDate] = React.useState<Date | undefined>(new Date())
  const [range, setRange] = React.useState<DateRange | undefined>(() => {
    const to = new Date()
    to.setHours(0, 0, 0, 0)
    const from = new Date(to)
    from.setDate(from.getDate() - 6)
    return { from, to }
  })
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Delivery date" required>
        <DatePicker value={date} onValueChange={setDate} fromDate={new Date()} />
      </Field>
      <Field label="Reporting period" description="Presets cover what most reports need.">
        <DateRangePicker value={range} onValueChange={setRange} />
      </Field>
    </div>
  )
}

import * as React from 'react'
import {
  DateIntervalPicker,
  DateSpanCalendar,
  RecurrenceInterval,
  buildIntervalWindow,
  type RecurrenceRule,
} from '@/components/ui/date-interval'
import type { DateRange } from '@/components/ui/date-picker'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function DateIntervalDemo() {
  const [tripPreset, setTripPreset] = React.useState<'trip' | 'pto'>('trip')
  const [tripSpan, setTripSpan] = React.useState<DateRange | undefined>(undefined)
  const [interval, setInterval] = React.useState<DateRange>(() => buildIntervalWindow('7d'))
  const [rule, setRule] = React.useState<RecurrenceRule>({
    every: 1,
    unit: 'week',
    weekdays: [1, 3, 5],
  })

  return (
    <Tabs defaultValue="span" className="space-y-3.5">
      <TabsList className="flex-wrap rounded-2xl sm:rounded-full">
        <TabsTrigger value="span">Trip / Off-days (2-day)</TabsTrigger>
        <TabsTrigger value="dashboard">Dashboard interval</TabsTrigger>
        <TabsTrigger value="recurrence">Recurring cadence</TabsTrigger>
      </TabsList>

      <TabsContent value="span" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-on-surface-variant">
            Click Day 1 ({tripPreset === 'trip' ? 'Outbound' : 'First day off'}), hover to preview, click Day 2 ({tripPreset === 'trip' ? 'Inbound' : 'Last day off'}).
          </span>
          <SegmentedControl
            value={tripPreset}
            onChange={setTripPreset}
            options={[
              { value: 'trip', label: 'Trip' },
              { value: 'pto', label: 'Off-days' },
            ]}
          />
        </div>
        <DateSpanCalendar
          value={tripSpan}
          onValueChange={setTripSpan}
          startLabel={tripPreset === 'trip' ? 'Outbound' : 'First day off'}
          endLabel={tripPreset === 'trip' ? 'Inbound' : 'Last day off'}
          unit={tripPreset === 'trip' ? 'nights' : 'days'}
          disablePast
        />
      </TabsContent>

      <TabsContent value="dashboard">
        <DateIntervalPicker value={interval} onValueChange={setInterval} showCompare />
      </TabsContent>

      <TabsContent value="recurrence">
        <RecurrenceInterval value={rule} onValueChange={setRule} />
      </TabsContent>
    </Tabs>
  )
}

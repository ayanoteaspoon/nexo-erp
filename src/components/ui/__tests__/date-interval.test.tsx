import * as React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { DateIntervalDemo } from '@/components/catalog/everyday-date-interval-demo'
import { DateIntervalPicker, DateSpanCalendar } from '@/components/ui/date-interval'
import { DateRangePicker, type DateRange } from '@/components/ui/date-picker'
import { LocaleProvider } from '@/components/ui/locale'
import { TooltipProvider } from '@/components/ui/tooltip'

const DEC_2026_START = new Date(2026, 11, 1)

function getDayCell(container: HTMLElement, isoDate: string): HTMLTableCellElement {
  const cell = container.querySelector<HTMLTableCellElement>(
    `td[data-day="${isoDate}"]:not([data-outside="true"])`
  )
  if (!cell) throw new Error(`Could not find calendar cell for ${isoDate}`)
  return cell
}

function getDayButton(container: HTMLElement, isoDate: string): HTMLButtonElement {
  const btn = getDayCell(container, isoDate).querySelector<HTMLButtonElement>('button')
  if (!btn) throw new Error(`Could not find calendar button for ${isoDate}`)
  return btn
}

function getSelectedDays(container: HTMLElement): string[] {
  return Array.from(
    container.querySelectorAll<HTMLTableCellElement>(
      'td[data-selected="true"]:not([data-outside="true"])'
    )
  )
    .map((td) => td.getAttribute('data-day') ?? '')
    .filter(Boolean)
    .sort()
}

function SpanHarness({
  initialValue,
  fromDate = DEC_2026_START,
}: {
  initialValue?: DateRange
  fromDate?: Date
}) {
  const [value, setValue] = React.useState<DateRange | undefined>(initialValue)
  return (
    <LocaleProvider locale="en-US">
      <DateSpanCalendar value={value} onValueChange={setValue} fromDate={fromDate} />
    </LocaleProvider>
  )
}

describe('DateSpanCalendar', () => {
  it('follows the full clear -> select 1..6 -> inbound 7 -> outbound 10 clears inbound -> select 14 -> clear flow', async () => {
    const user = userEvent.setup()
    const { container } = render(<SpanHarness />)

    const outboundBtn = screen.getByRole('button', { name: /outbound/i })
    const inboundBtn = screen.getByRole('button', { name: /inbound/i })

    // 1. Starts completely clear with zero selected cells on the calendar.
    expect(outboundBtn).toHaveTextContent('Select date')
    expect(inboundBtn).toHaveTextContent('Select date')
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'true')
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Pick outbound date')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^clear$/i })).not.toBeInTheDocument()
    expect(getSelectedDays(container)).toEqual([])

    // 2. Select day 1 -> Outbound = Dec 1, Inbound awaiting selection.
    await user.click(getDayButton(container, '2026-12-01'))
    expect(outboundBtn).toHaveTextContent('Tue, Dec 1')
    expect(inboundBtn).toHaveTextContent('Select date')
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Pick inbound date')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^clear$/i })).toBeInTheDocument()
    expect(getSelectedDays(container)).toEqual(['2026-12-01'])

    // 3. Select day 6 -> complete range Dec 1..6, both pills unfocused.
    await user.click(getDayButton(container, '2026-12-06'))
    expect(outboundBtn).toHaveTextContent('Tue, Dec 1')
    expect(inboundBtn).toHaveTextContent('Sun, Dec 6')
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('5 nights')).toBeInTheDocument()
    expect(getSelectedDays(container)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ])

    // 4. Refine Inbound -> day 7: updates cleanly to Dec 1..7 and unfocuses.
    await user.click(inboundBtn)
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'true')
    await user.click(getDayButton(container, '2026-12-07'))
    expect(outboundBtn).toHaveTextContent('Tue, Dec 1')
    expect(inboundBtn).toHaveTextContent('Mon, Dec 7')
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('6 nights')).toBeInTheDocument()
    expect(getSelectedDays(container)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
    ])

    // 5. Change Outbound -> day 10 (> 7): impossible state must clear Inbound and ONLY highlight Dec 10.
    await user.click(outboundBtn)
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'true')
    await user.click(getDayButton(container, '2026-12-10'))
    expect(outboundBtn).toHaveTextContent('Thu, Dec 10')
    expect(inboundBtn).toHaveTextContent('Select date')
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Pick inbound date')).toBeInTheDocument()
    expect(getSelectedDays(container)).toEqual(['2026-12-10'])

    // 6. Pick new Inbound -> day 14: ONLY Dec 10..14 highlighted.
    await user.click(getDayButton(container, '2026-12-14'))
    expect(outboundBtn).toHaveTextContent('Thu, Dec 10')
    expect(inboundBtn).toHaveTextContent('Mon, Dec 14')
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('4 nights')).toBeInTheDocument()
    expect(getSelectedDays(container)).toEqual([
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
    ])

    // 7. Click Clear -> wipes BOTH pills AND every highlighted calendar cell.
    await user.click(screen.getByRole('button', { name: /^clear$/i }))
    expect(outboundBtn).toHaveTextContent('Select date')
    expect(inboundBtn).toHaveTextContent('Select date')
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'true')
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Pick outbound date')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^clear$/i })).not.toBeInTheDocument()
    expect(getSelectedDays(container)).toEqual([])
  })

  it('refines Outbound to an earlier valid date without clearing Inbound', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <SpanHarness
        initialValue={{ from: new Date(2026, 11, 5), to: new Date(2026, 11, 8) }}
      />
    )

    const outboundBtn = screen.getByRole('button', { name: /outbound/i })
    const inboundBtn = screen.getByRole('button', { name: /inbound/i })

    expect(outboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(getSelectedDays(container)).toEqual([
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
    ])

    await user.click(outboundBtn)
    await user.click(getDayButton(container, '2026-12-02'))

    expect(outboundBtn).toHaveTextContent('Wed, Dec 2')
    expect(inboundBtn).toHaveTextContent('Tue, Dec 8')
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('6 nights')).toBeInTheDocument()
    expect(getSelectedDays(container)).toEqual([
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
    ])
  })

  it('restarts cleanly if picking Inbound earlier than Outbound', async () => {
    const user = userEvent.setup()
    const { container } = render(<SpanHarness />)

    const outboundBtn = screen.getByRole('button', { name: /outbound/i })
    const inboundBtn = screen.getByRole('button', { name: /inbound/i })

    await user.click(getDayButton(container, '2026-12-10'))
    await user.click(getDayButton(container, '2026-12-04'))

    expect(outboundBtn).toHaveTextContent('Fri, Dec 4')
    expect(inboundBtn).toHaveTextContent('Select date')
    expect(inboundBtn).toHaveAttribute('aria-pressed', 'true')
    expect(getSelectedDays(container)).toEqual(['2026-12-04'])
  })

  it('previews range on hover while picking Inbound and clears preview on mouse leave', async () => {
    const user = userEvent.setup()
    const { container } = render(<SpanHarness />)

    await user.click(getDayButton(container, '2026-12-02'))
    expect(getSelectedDays(container)).toEqual(['2026-12-02'])

    fireEvent.mouseEnter(getDayButton(container, '2026-12-05'))
    expect(getSelectedDays(container)).toEqual([
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ])

    const calendarBox = getDayCell(container, '2026-12-02').closest('.rounded-2xl')
    expect(calendarBox).toBeTruthy()
    fireEvent.mouseLeave(calendarBox!)
    expect(getSelectedDays(container)).toEqual(['2026-12-02'])
  })

  it('toggles endpoint pill focus off on second click and on Escape', async () => {
    const user = userEvent.setup()
    render(
      <SpanHarness
        initialValue={{ from: new Date(2026, 11, 2), to: new Date(2026, 11, 6) }}
      />
    )

    const outboundBtn = screen.getByRole('button', { name: /outbound/i })
    await user.click(outboundBtn)
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'true')

    await user.click(outboundBtn)
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'false')

    await user.click(outboundBtn)
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'true')
    await user.keyboard('{Escape}')
    expect(outboundBtn).toHaveAttribute('aria-pressed', 'false')
  })

  it('renders the catalog DateIntervalDemo initially clear', () => {
    const { container } = render(
      <LocaleProvider locale="en-US">
        <TooltipProvider>
          <DateIntervalDemo />
        </TooltipProvider>
      </LocaleProvider>
    )

    expect(screen.getByRole('button', { name: /outbound/i })).toHaveTextContent('Select date')
    expect(screen.getByRole('button', { name: /inbound/i })).toHaveTextContent('Select date')
    expect(screen.queryByRole('button', { name: /^clear$/i })).not.toBeInTheDocument()
    expect(getSelectedDays(container)).toEqual([])
  })
})

describe('DateRangePicker & DateIntervalPicker controlled range mode', () => {
  it('DateRangePicker resets old calendar highlight when picking a new range', async () => {
    const user = userEvent.setup()
    function PickerHarness() {
      const [range, setRange] = React.useState<DateRange | undefined>({
        from: new Date(2026, 11, 2),
        to: new Date(2026, 11, 6),
      })
      return <DateRangePicker value={range} onValueChange={setRange} />
    }

    render(<PickerHarness />)
    await user.click(screen.getByRole('button', { name: /dec 2/i }))

    const popover = document.body.querySelector<HTMLElement>('[data-radix-popper-content-wrapper]')!
    expect(popover).toBeTruthy()
    expect(getSelectedDays(popover)).toEqual([
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ])

    // First click starts a brand new range at Dec 12 (does NOT extend 2..12).
    await user.click(getDayButton(popover, '2026-12-12'))
    expect(getSelectedDays(popover)).toEqual(['2026-12-12'])

    // Second click completes 12..15 and closes popover.
    await user.click(getDayButton(popover, '2026-12-15'))
    expect(screen.getByRole('button', { name: /dec 12/i })).toHaveTextContent('Dec 12 – 15, 2026')
  })

  it('DateIntervalPicker popover reflects controlled selection without stale highlights', async () => {
    const user = userEvent.setup()
    function IntervalHarness() {
      const [range, setRange] = React.useState<DateRange>({
        from: new Date(2026, 11, 1),
        to: new Date(2026, 11, 5),
      })
      return (
        <TooltipProvider>
          <DateIntervalPicker value={range} onValueChange={setRange} disableFuture={false} />
        </TooltipProvider>
      )
    }

    render(<IntervalHarness />)
    await user.click(screen.getByRole('button', { name: /choose custom date interval/i }))

    const popover = document.body.querySelector<HTMLElement>('[data-radix-popper-content-wrapper]')!
    expect(popover).toBeTruthy()
    expect(getSelectedDays(popover)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ])

    await user.click(getDayButton(popover, '2026-12-10'))
    expect(getSelectedDays(popover)).toEqual(['2026-12-10'])

    await user.click(getDayButton(popover, '2026-12-12'))
    const trigger = screen.getByRole('button', { name: /choose custom date interval/i })
    expect(within(trigger).getByText(/dec 10/i)).toBeInTheDocument()
    expect(within(trigger).getByText('3d')).toBeInTheDocument()
  })
})

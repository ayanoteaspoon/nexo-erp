import * as React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LocaleProvider } from '@/components/ui/locale'
import { NumberInput } from '@/components/ui/number-input'
import { OtpInput } from '@/components/ui/otp-input'
import {
  SelectRangeInput,
  TimeRangeInput,
  type RangeOption,
  type SelectRangeValue,
  type TimeRangeValue,
} from '@/components/ui/time-range'

describe('TimeRangeInput', () => {
  function TimeHarness({
    initial = { start: 9 * 60, end: 17 * 60 + 30 },
    allowOvernight = true,
    stepMinutes = 15,
  }: {
    initial?: TimeRangeValue
    allowOvernight?: boolean
    stepMinutes?: number
  }) {
    const [value, setValue] = React.useState(initial)
    return (
      <TimeRangeInput
        value={value}
        onValueChange={setValue}
        allowOvernight={allowOvernight}
        stepMinutes={stepMinutes}
      />
    )
  }

  it('auto-advances across all 4 segments when typing digits directly', async () => {
    const user = userEvent.setup()
    render(<TimeHarness initial={{ start: 0, end: 0 }} />)

    const startH = screen.getByRole('spinbutton', { name: 'Start hour' })
    const startM = screen.getByRole('spinbutton', { name: 'Start minute' })
    const endH = screen.getByRole('spinbutton', { name: 'End hour' })
    const endM = screen.getByRole('spinbutton', { name: 'End minute' })

    startH.focus()
    await user.keyboard('09301745')

    expect(startH).toHaveTextContent('09')
    expect(startM).toHaveTextContent('30')
    expect(endH).toHaveTextContent('17')
    expect(endM).toHaveTextContent('45')
    expect(screen.getByText('8h 15m')).toBeInTheDocument()
  })

  it('auto-advances immediately when first digit cannot start a 2-digit value and wraps on arrows', async () => {
    const user = userEvent.setup()
    render(<TimeHarness initial={{ start: 0, end: 12 * 60 }} stepMinutes={15} />)

    const startH = screen.getByRole('spinbutton', { name: 'Start hour' })
    const startM = screen.getByRole('spinbutton', { name: 'Start minute' })

    startH.focus()
    // `3` cannot start a 24h hour (max 23), so it commits 03 and jumps to Start minute.
    await user.keyboard('3')
    expect(startH).toHaveTextContent('03')
    expect(document.activeElement).toBe(startM)

    // ArrowDown from 00 wraps around to 45 with stepMinutes=15.
    await user.keyboard('{ArrowDown}')
    expect(startM).toHaveTextContent('45')
  })

  it('handles overnight shifts vs disallowed overnight ranges and zero-length ranges', () => {
    const { rerender } = render(
      <TimeRangeInput
        value={{ start: 22 * 60, end: 6 * 60 }}
        onValueChange={() => {}}
        allowOvernight
      />
    )

    const group = screen.getByRole('group', { name: 'Time range' })
    expect(group).not.toHaveAttribute('aria-invalid')
    expect(screen.getByText('+1d')).toBeInTheDocument()
    expect(screen.getByText('8h')).toBeInTheDocument()

    rerender(
      <TimeRangeInput
        value={{ start: 22 * 60, end: 6 * 60 }}
        onValueChange={() => {}}
        allowOvernight={false}
      />
    )
    expect(group).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText('+1d')).not.toBeInTheDocument()
    expect(screen.getByText('Invalid')).toBeInTheDocument()

    rerender(
      <TimeRangeInput
        value={{ start: 9 * 60, end: 9 * 60 }}
        onValueChange={() => {}}
        allowOvernight
      />
    )
    expect(group).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('0m')).toBeInTheDocument()
  })
})

describe('SelectRangeInput', () => {
  const DAYS: RangeOption[] = [
    { value: 'mon', label: 'Monday', shortLabel: 'Mon' },
    { value: 'tue', label: 'Tuesday', shortLabel: 'Tue' },
    { value: 'wed', label: 'Wednesday', shortLabel: 'Wed' },
    { value: 'thu', label: 'Thursday', shortLabel: 'Thu' },
    { value: 'fri', label: 'Friday', shortLabel: 'Fri' },
  ]

  function SelectHarness({
    initial,
    allowWrap = false,
  }: {
    initial: SelectRangeValue
    allowWrap?: boolean
  }) {
    const [value, setValue] = React.useState(initial)
    return (
      <SelectRangeInput
        options={DAYS}
        value={value}
        onValueChange={setValue}
        allowWrap={allowWrap}
        formatSpan={(n, wrapped) => (wrapped ? `${n}d wrap` : `${n}d`)}
      />
    )
  }

  it('pushes End forward when non-wrapping Start steps past End', async () => {
    const user = userEvent.setup()
    render(<SelectHarness initial={{ start: 'wed', end: 'wed' }} allowWrap={false} />)

    const fromBtn = screen.getByRole('spinbutton', { name: 'From' })
    const toBtn = screen.getByRole('spinbutton', { name: 'To' })

    fromBtn.focus()
    await user.keyboard('{ArrowDown}')
    expect(fromBtn).toHaveTextContent('Thu')
    expect(toBtn).toHaveTextContent('Thu')
    expect(screen.getByText('1d')).toBeInTheDocument()
  })

  it('supports wrap-around spans when allowWrap is enabled', async () => {
    const user = userEvent.setup()
    render(<SelectHarness initial={{ start: 'fri', end: 'tue' }} allowWrap />)

    expect(screen.getByText('3d wrap')).toBeInTheDocument()
    const fromBtn = screen.getByRole('spinbutton', { name: 'From' })
    fromBtn.focus()
    // ArrowDown from Fri wraps to Mon.
    await user.keyboard('{ArrowDown}')
    expect(fromBtn).toHaveTextContent('Mon')
    expect(screen.getByText('2d')).toBeInTheDocument()
  })
})

describe('OtpInput', () => {
  function OtpHarness({
    mode = 'numeric',
    groups,
    onComplete,
  }: {
    mode?: 'numeric' | 'alphanumeric'
    groups?: number[]
    onComplete?: (code: string) => void
  }) {
    const [value, setValue] = React.useState('')
    return (
      <OtpInput
        value={value}
        onValueChange={setValue}
        mode={mode}
        groups={groups}
        onComplete={onComplete}
      />
    )
  }

  it('strips non-digits in numeric mode and fires onComplete once when filled', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    render(<OtpHarness mode="numeric" onComplete={onComplete} />)

    const input = screen.getByRole('textbox', { name: /6-character verification code/i })
    await user.type(input, '12a-34b567')

    expect(input).toHaveValue('123456')
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete).toHaveBeenCalledWith('123456')
  })

  it('normalizes pasted hyphenated alphanumeric codes and replaces full code regardless of caret', () => {
    const onComplete = vi.fn()
    render(<OtpHarness mode="alphanumeric" groups={[3, 3]} onComplete={onComplete} />)

    const input = screen.getByRole('textbox', { name: /6-character verification code/i }) as HTMLInputElement
    fireEvent.change(input, { target: { value: 'AB' } })
    expect(input).toHaveValue('AB')

    input.setSelectionRange(1, 1)
    fireEvent.paste(input, {
      clipboardData: { getData: () => 'ex6-p90' },
    })

    expect(input).toHaveValue('EX6P90')
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete).toHaveBeenCalledWith('EX6P90')
  })

  it('splices partial paste at the active selection range', () => {
    render(<OtpHarness mode="numeric" />)
    const input = screen.getByRole('textbox', { name: /6-character verification code/i }) as HTMLInputElement

    fireEvent.change(input, { target: { value: '1256' } })
    input.setSelectionRange(2, 2)
    fireEvent.paste(input, {
      clipboardData: { getData: () => '34' },
    })

    expect(input).toHaveValue('123456')
  })
})

describe('NumberInput', () => {
  function NumberHarness({
    initial,
    min,
    max,
    step = 1,
    precision,
    onObserved,
  }: {
    initial?: number
    min?: number
    max?: number
    step?: number
    precision?: number
    onObserved?: (v: number | undefined) => void
  }) {
    const [value, setValue] = React.useState<number | undefined>(initial)
    return (
      <LocaleProvider locale="en-US">
        <NumberInput
          aria-label="Amount"
          value={value}
          onValueChange={(next) => {
            setValue(next)
            onObserved?.(next)
          }}
          min={min}
          max={max}
          step={step}
          precision={precision}
        />
      </LocaleProvider>
    )
  }

  it('clamps out-of-range values and applies precision on blur without floating-point drift', async () => {
    const user = userEvent.setup()
    const observed: Array<number | undefined> = []
    render(
      <NumberHarness
        initial={0.1}
        min={0}
        max={10}
        step={0.2}
        precision={2}
        onObserved={(v) => observed.push(v)}
      />
    )

    const input = screen.getByRole('spinbutton', { name: 'Amount' })
    await user.click(input)
    await user.keyboard('{ArrowUp}')
    // 0.1 + 0.2 must be 0.3, never 0.30000000000000004.
    expect(observed.at(-1)).toBe(0.3)

    // Shift+ArrowUp steps by 10x (0.3 + 2.0 = 2.3).
    await user.keyboard('{Shift>}{ArrowUp}{/Shift}')
    expect(observed.at(-1)).toBe(2.3)

    // Typing an above-max value clamps cleanly on blur and formats to precision.
    await user.clear(input)
    await user.type(input, '99.999')
    await user.tab()
    expect(observed.at(-1)).toBe(10)
    expect(input).toHaveValue('10.00')
  })

  it('parses both US and European decimal formats and disables steppers at bounds', async () => {
    const user = userEvent.setup()
    const observed: Array<number | undefined> = []
    render(<NumberHarness initial={0} min={0} max={2000} onObserved={(v) => observed.push(v)} />)

    const input = screen.getByRole('spinbutton', { name: 'Amount' })
    const decBtn = screen.getByRole('button', { name: 'Decrease value' })
    const incBtn = screen.getByRole('button', { name: 'Increase value' })

    expect(decBtn).toBeDisabled()
    expect(incBtn).not.toBeDisabled()

    await user.click(input)
    await user.clear(input)
    await user.type(input, '1.234,56')
    await user.tab()
    expect(observed.at(-1)).toBe(1234.56)

    // Clearing emits undefined rather than snapping to 0.
    await user.click(input)
    await user.clear(input)
    await user.tab()
    expect(observed.at(-1)).toBeUndefined()
    expect(input).toHaveValue('')
  })
})

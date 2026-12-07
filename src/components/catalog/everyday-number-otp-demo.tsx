import * as React from 'react'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { LocaleProvider, useLocale, type TextDirection } from '@/components/ui/locale'
import { NumberInput } from '@/components/ui/number-input'
import { OtpInput } from '@/components/ui/otp-input'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Separator } from '@/components/ui/separator'

const LOCALE_PRESETS = {
  us: { locale: 'en-US', currency: 'USD', dir: 'ltr' as TextDirection, prefix: '$', label: 'en-US' },
  cl: { locale: 'es-CL', currency: 'CLP', dir: 'ltr' as TextDirection, prefix: '$', label: 'es-CL' },
  jp: { locale: 'ja-JP', currency: 'JPY', dir: 'ltr' as TextDirection, prefix: '¥', label: 'ja-JP' },
  ar: { locale: 'ar-SA', currency: 'SAR', dir: 'rtl' as TextDirection, prefix: '﷼', label: 'ar-SA (RTL)' },
} as const

function LocaleReadout({ amount }: { amount: number | undefined }) {
  const { formatCurrency, formatDate, dir, locale } = useLocale()
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-container/70 px-3 py-2 text-xs">
      <span className="font-mono text-on-surface-muted">
        {locale} · dir={dir}
      </span>
      <span className="font-mono font-medium tabular-nums text-on-surface">
        {formatCurrency(amount ?? 0)} · {formatDate(new Date('2026-11-28T12:00:00Z'))}
      </span>
    </div>
  )
}

export function NumberOtpLocaleDemo({ notify }: CatalogItemContext) {
  const [presetKey, setPresetKey] = React.useState<keyof typeof LOCALE_PRESETS>('us')
  const [budget, setBudget] = React.useState<number | undefined>(2480.5)
  const [retries, setRetries] = React.useState<number | undefined>(3)
  const [alpha2fa, setAlpha2fa] = React.useState('EX6')
  const [pin, setPin] = React.useState('94')

  const preset = LOCALE_PRESETS[presetKey]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="type-label text-on-surface-muted">LocaleProvider & RTL</span>
        <SegmentedControl
          value={presetKey}
          onChange={setPresetKey}
          options={[
            { value: 'us', label: 'en-US' },
            { value: 'cl', label: 'es-CL' },
            { value: 'jp', label: 'ja-JP' },
            { value: 'ar', label: 'ar-SA' },
          ]}
        />
      </div>

      <LocaleProvider locale={preset.locale} currency={preset.currency} dir={preset.dir} applyDir className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Monthly budget" description="Blur to format · Shift+Arrow steps ×10.">
            <NumberInput
              value={budget}
              onValueChange={setBudget}
              prefix={preset.prefix}
              step={50}
              min={0}
              max={100_000}
              precision={preset.currency === 'USD' ? 2 : 0}
            />
          </Field>
          <Field label="Max retries" description="Clamped 0–10.">
            <NumberInput
              value={retries}
              onValueChange={setRetries}
              suffix="tries"
              min={0}
              max={10}
              step={1}
              precision={0}
            />
          </Field>
        </div>
        <LocaleReadout amount={budget} />
      </LocaleProvider>

      <Separator />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Alphanumeric 2FA (single-input overlay)"
          description="Paste “EX6-P90” or “EX6P90” anywhere — never dumps into one box; Ctrl+A/C/V works."
        >
          <div className="flex flex-wrap items-center gap-2">
            <OtpInput
              value={alpha2fa}
              onValueChange={setAlpha2fa}
              groups={[3, 3]}
              mode="alphanumeric"
              onComplete={(code) => notify({ title: `2FA code verified: ${code}`, variant: 'success' })}
            />
            <Button type="button" variant="ghost" size="sm" onClick={() => setAlpha2fa('EX6P90')}>
              Paste EX6-P90
            </Button>
          </div>
        </Field>

        <Field label="Masked 4-digit PIN" description="Hidden dots with native Backspace & selection.">
          <OtpInput value={pin} onValueChange={setPin} length={4} mask />
        </Field>
      </div>
    </div>
  )
}

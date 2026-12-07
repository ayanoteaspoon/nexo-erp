import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/ui/form'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { DatePicker } from '@/components/ui/date-picker'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'

const SUPPLIERS: ComboboxOption[] = [
  { value: 'gryph', label: 'Gryph Heavy Industries', description: 'Ore · 2-day lead', icon: 'factory' },
  { value: 'mtc', label: 'Mountain Contour Co.', description: 'Components · 5-day lead', icon: 'precision_manufacturing' },
  { value: 'wul', label: 'Wuling Agricultural', description: 'Plants · 3-day lead', icon: 'agriculture' },
]

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

const poSchema = z.object({
  supplier: z
    .string()
    .nullable()
    .refine((v) => Boolean(v), 'Choose a supplier.'),
  approver: z.email('Enter a full email address, like name@company.com.'),
  quantity: z
    .number({ error: 'Enter a quantity.' })
    .int('Whole units only.')
    .min(1, 'Order at least 1 unit.')
    .max(10_000, 'Orders above 10,000 units need a supply contract.'),
  delivery: z.date({ error: 'Pick a delivery date.' }).refine((d) => d >= startOfToday(), 'Delivery can’t be in the past.'),
  notes: z.string().max(240, 'Keep notes under 240 characters.'),
})

export function ValidatedFormDemo({ notify }: CatalogItemContext) {
  const form = useForm<z.input<typeof poSchema>, unknown, z.output<typeof poSchema>>({
    resolver: zodResolver(poSchema),
    mode: 'onTouched',
    defaultValues: { supplier: null, approver: '', quantity: undefined, delivery: undefined, notes: '' },
  })
  const notes = form.watch('notes') ?? ''
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((po) => {
        notify({ title: `PO saved · ${po.quantity.toLocaleString()} units from ${SUPPLIERS.find((x) => x.value === po.supplier)?.label}`, variant: 'success' })
        form.reset()
      })}
      className="grid gap-4 sm:grid-cols-2"
    >
      <FormField
        control={form.control}
        name="supplier"
        label="Supplier"
        required
        render={(f) => <Combobox ref={f.ref} options={SUPPLIERS} value={f.value ?? null} onValueChange={(v) => { f.onChange(v); f.onBlur() }} placeholder="Choose a supplier" />}
      />
      <FormField control={form.control} name="approver" label="Approver email" required render={(f) => <Input type="email" autoComplete="email" {...f} />} />
      <FormField
        control={form.control}
        name="quantity"
        label="Quantity"
        required
        description="Units, 1–10,000."
        render={(f) => (
          <Input
            type="number"
            inputMode="numeric"
            name={f.name}
            ref={f.ref}
            onBlur={f.onBlur}
            value={f.value ?? ''}
            onChange={(e) => f.onChange(e.target.value === '' ? undefined : e.target.valueAsNumber)}
          />
        )}
      />
      <FormField
        control={form.control}
        name="delivery"
        label="Delivery date"
        required
        render={(f) => <DatePicker ref={f.ref} value={f.value} onValueChange={(d) => { f.onChange(d); f.onBlur() }} fromDate={new Date()} />}
      />
      <FormField
        control={form.control}
        name="notes"
        label="Notes for the warehouse"
        hint={`${notes.length}/240`}
        className="sm:col-span-2"
        render={(f) => <Textarea {...f} className="min-h-[72px]" placeholder="Dock 3, after 14:00…" />}
      />
      <div className="flex flex-wrap items-center justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="neutral" onClick={() => form.reset()}>
          Reset
        </Button>
        <Button type="submit" variant="filled" disabled={form.formState.isSubmitting}>
          <Icon name="task_alt" size={17} />
          Save order
        </Button>
      </div>
    </form>
  )
}

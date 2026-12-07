import * as React from 'react'
import { Field } from '@/components/ui/field'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'

const WAREHOUSE_OPTIONS: ComboboxOption[] = [
  { value: 'v4n', label: 'Valley IV — North', description: '12,480 m² · 3 docks', icon: 'warehouse', group: 'Valley IV' },
  { value: 'v4s', label: 'Valley IV — South', description: '9,100 m² · 2 docks', icon: 'warehouse', group: 'Valley IV' },
  { value: 'wul', label: 'Wuling Depot', description: '15,020 m² · 4 docks', icon: 'warehouse', group: 'Wuling' },
  { value: 'o7', label: 'Outpost 7', description: 'Cold storage', icon: 'ac_unit', group: 'Outposts' },
  { value: 'o9', label: 'Outpost 9', description: 'Decommissioned', icon: 'block', group: 'Outposts', disabled: true },
]
const CATEGORY_OPTIONS: ComboboxOption[] = ['Ore', 'Plant', 'Component', 'Electronics', 'Consumable', 'Tool', 'Hazardous'].map((c) => ({
  value: c.toLowerCase(),
  label: c,
}))

export function ComboboxDemo() {
  const [warehouse, setWarehouse] = React.useState<string | null>('v4n')
  const [cats, setCats] = React.useState<string[]>(['ore', 'component', 'electronics'])
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Destination warehouse" description="Searchable, grouped, with descriptions.">
        <Combobox options={WAREHOUSE_OPTIONS} value={warehouse} onValueChange={setWarehouse} placeholder="Choose a warehouse" searchPlaceholder="Search warehouses…" />
      </Field>
      <Field label="Item categories" description="Multi-select. Backspace removes the last chip.">
        <Combobox multiple options={CATEGORY_OPTIONS} value={cats} onValueChange={setCats} placeholder="Any category" searchPlaceholder="Search categories…" />
      </Field>
    </div>
  )
}

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { useCatalogDemoActions, useCatalogDemoState } from '@/components/catalog/demo-context'

export function SwitchCheckboxRadioDemo() {
  const [switchA, setSwitchA] = useState(true)
  const [switchB, setSwitchB] = useState(false)
  const [checkA, setCheckA] = useState<boolean | 'indeterminate'>(true)
  const [checkB, setCheckB] = useState<boolean | 'indeterminate'>('indeterminate')
  const [radioVal, setRadioVal] = useState('balanced')
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
          <Switch checked={switchA} onCheckedChange={setSwitchA} />
          <span>Thinking mode</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
          <Switch checked={switchB} onCheckedChange={setSwitchB} />
          <span>Code execution</span>
        </label>
        <label className="flex items-center gap-2.5 text-[13px] opacity-50">
          <Switch disabled checked />
          <span>Locked</span>
        </label>
      </div>
      <Separator />
      <div className="flex flex-wrap items-center gap-5">
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <Checkbox checked={checkA} onCheckedChange={setCheckA} />
          <span>Stream tokens</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <Checkbox checked={checkB} onCheckedChange={setCheckB} />
          <span>Indeterminate</span>
        </label>
      </div>
      <Separator />
      <RadioGroup
        value={radioVal}
        onValueChange={setRadioVal}
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {[
          { id: 'fast', label: 'Fast', sub: 'Low latency' },
          { id: 'balanced', label: 'Balanced', sub: 'Default' },
          { id: 'deep', label: 'Deep', sub: 'Max budget' },
        ].map((opt) => (
          <label
            key={opt.id}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-3 transition-colors duration-100',
              radioVal === opt.id
                ? 'bg-primary-container inset-ring inset-ring-primary-container-edge text-on-primary-container'
                : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
            )}
          >
            <RadioGroupItem value={opt.id} />
            <div className="min-w-0">
              <div className="text-[12.5px] font-medium leading-tight">{opt.label}</div>
              <div className="text-[11px] opacity-75">{opt.sub}</div>
            </div>
          </label>
        ))}
      </RadioGroup>
    </div>
  )
}

export function SliderSelectDemo() {
  const { tempVal, selectVal } = useCatalogDemoState()
  const { setTempVal, setSelectVal } = useCatalogDemoActions()
  const [rangeVal, setRangeVal] = useState([20, 75])
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-on-surface-variant">Temperature</span>
          <span className="font-mono tabular-nums text-on-surface">
            {tempVal[0].toFixed(2)}
          </span>
        </div>
        <Slider min={0} max={2} step={0.05} value={tempVal} onValueChange={setTempVal} />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-on-surface-variant">Context window slice (range)</span>
          <span className="font-mono tabular-nums text-on-surface">
            {rangeVal[0]}% – {rangeVal[1]}%
          </span>
        </div>
        <Slider min={0} max={100} step={1} value={rangeVal} onValueChange={setRangeVal} />
      </div>

      <Select value={selectVal} onValueChange={setSelectVal}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="gemini-2.5-pro">Gemini 2.5 Pro · Flagship reasoning</SelectItem>
          <SelectItem value="gemini-2.5-flash">Gemini 2.5 Flash · Low latency</SelectItem>
          <SelectItem value="gemini-2.5-flash-lite">Gemini 2.5 Flash-Lite · High throughput</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

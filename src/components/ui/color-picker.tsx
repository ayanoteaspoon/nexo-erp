import * as React from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import { cn } from '@/lib/utils'
import { useFieldControl } from './field'
import { Icon } from './icon'

/* -------------------------------------------------------------------------- */
/* HSV ↔ Hex color math                                                        */
/* -------------------------------------------------------------------------- */

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n))
}

function normalizeHex(raw: string): string | null {
  const s = raw.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(s)) {
    return (
      '#' +
      s
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    )
  }
  if (/^[0-9a-fA-F]{6}$/.test(s)) return `#${s.toUpperCase()}`
  return null
}

function hexToHsv(hex: string): [number, number, number] {
  const norm = normalizeHex(hex) ?? '#F8F546'
  const r = parseInt(norm.slice(1, 3), 16) / 255
  const g = parseInt(norm.slice(3, 5), 16) / 255
  const b = parseInt(norm.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h = (h * 60 + 360) % 360
  }
  const s = max === 0 ? 0 : d / max
  return [h, s, max]
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const toHex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

export const SIGNAL_SWATCHES = [
  '#F8F546',
  '#38BDF8',
  '#4ADE80',
  '#C084FC',
  '#FB7185',
  '#F59E0B',
  '#313739',
  '#E5E7EB',
]

export interface ColorPickerProps {
  value: string
  onValueChange: (hex: string) => void
  swatches?: string[]
  disabled?: boolean
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  'aria-required'?: React.AriaAttributes['aria-required']
  className?: string
}

/**
 * Signal color picker: 2D saturation/value plane (pointer + keyboard arrows),
 * hue slider, curated swatches, and validated hex input inside a Radix Popover.
 */
export function ColorPicker({
  value,
  onValueChange,
  swatches = SIGNAL_SWATCHES,
  disabled = false,
  className,
  ...fieldProps
}: ColorPickerProps) {
  const { invalid, ...aria } = useFieldControl(fieldProps)
  const [open, setOpen] = React.useState(false)
  const [hsv, setHsv] = React.useState<[number, number, number]>(() => hexToHsv(value))
  const [hexDraft, setHexDraft] = React.useState(() => normalizeHex(value) ?? '#F8F546')
  const planeRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    const norm = normalizeHex(value)
    if (norm && norm !== hsvToHex(hsv[0], hsv[1], hsv[2])) {
      setHsv(hexToHsv(norm))
    }
    if (norm) setHexDraft(norm)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const commitHsv = (next: [number, number, number]) => {
    setHsv(next)
    const hex = hsvToHex(next[0], next[1], next[2])
    setHexDraft(hex)
    onValueChange(hex)
  }

  const updatePlaneFromPointer = (clientX: number, clientY: number) => {
    const rect = planeRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return
    const s = clamp01((clientX - rect.left) / rect.width)
    const v = clamp01(1 - (clientY - rect.top) / rect.height)
    commitHsv([hsv[0], s, v])
  }

  const [h, s, v] = hsv
  const currentHex = normalizeHex(value) ?? hsvToHex(h, s, v)

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild disabled={disabled}>
        <button
          type="button"
          {...aria}
          className={cn(
            'inline-flex h-(--control-h) w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl bg-field inset-ring inset-ring-field-edge px-3 text-left text-[13px] text-on-surface transition-[box-shadow,background-color] duration-100 outline-none',
            'hover:bg-field-hover focus-visible:ring-2 focus-visible:ring-primary-ink focus-visible:inset-ring-0',
            open && 'ring-2 ring-primary-ink',
            invalid && 'ring-[1.5px] ring-danger',
            'disabled:cursor-not-allowed disabled:opacity-45',
            className
          )}
        >
          <span className="flex items-center gap-2.5">
            <span
              className="h-5 w-5 shrink-0 rounded-full ring-1 ring-outline-variant"
              style={{ backgroundColor: currentHex }}
            />
            <span className="font-mono text-[13px] font-medium tabular-nums">{currentHex}</span>
          </span>
          <Icon name="palette" size={16} className="text-on-surface-muted" />
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          className="m3-pop z-50 w-64 space-y-3 rounded-2xl bg-surface-floating p-3 text-on-surface shadow-xl ring-1 ring-outline-variant focus:outline-none"
        >
          {/* 2D Saturation / Value plane */}
          <div
            ref={planeRef}
            role="slider"
            tabIndex={0}
            aria-label="Color saturation and brightness"
            aria-valuetext={currentHex}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              updatePlaneFromPointer(e.clientX, e.clientY)
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1) updatePlaneFromPointer(e.clientX, e.clientY)
            }}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 0.1 : 0.04
              if (e.key === 'ArrowRight') { e.preventDefault(); commitHsv([h, clamp01(s + step), v]) }
              else if (e.key === 'ArrowLeft') { e.preventDefault(); commitHsv([h, clamp01(s - step), v]) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); commitHsv([h, s, clamp01(v + step)]) }
              else if (e.key === 'ArrowDown') { e.preventDefault(); commitHsv([h, s, clamp01(v - step)]) }
            }}
            style={{ backgroundColor: `hsl(${h} 100% 50%)` }}
            className="relative h-32 w-full cursor-crosshair touch-none overflow-hidden rounded-xl ring-1 ring-outline-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
            <span
              aria-hidden="true"
              style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%`, backgroundColor: currentHex }}
              className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-black/40"
            />
          </div>

          {/* Hue slider */}
          <label className="block space-y-1">
            <span className="type-label text-on-surface-muted">Hue</span>
            <input
              type="range"
              min={0}
              max={359}
              value={Math.round(h)}
              aria-label="Hue"
              onChange={(e) => commitHsv([Number(e.target.value), s, v])}
              style={{
                background:
                  'linear-gradient(90deg, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
              }}
              className="h-3 w-full cursor-pointer appearance-none rounded-full outline-none ring-1 ring-outline-variant"
            />
          </label>

          {/* Swatches */}
          {swatches.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {swatches.map((swatch) => {
                const norm = normalizeHex(swatch) ?? swatch
                const active = norm === currentHex
                return (
                  <button
                    key={norm}
                    type="button"
                    aria-label={`Select color ${norm}`}
                    aria-pressed={active}
                    onClick={() => {
                      setHsv(hexToHsv(norm))
                      setHexDraft(norm)
                      onValueChange(norm)
                    }}
                    style={{ backgroundColor: norm }}
                    className={cn(
                      'h-6 w-6 cursor-pointer rounded-full ring-1 ring-outline-variant transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink',
                      active && 'ring-2 ring-primary-ink ring-offset-2 ring-offset-surface-container-high'
                    )}
                  />
                )
              })}
            </div>
          )}

          {/* Hex input */}
          <div className="flex items-center gap-2">
            <span
              className="h-7 w-7 shrink-0 rounded-lg ring-1 ring-outline-variant"
              style={{ backgroundColor: currentHex }}
            />
            <input
              type="text"
              value={hexDraft}
              aria-label="Hex color code"
              onChange={(e) => {
                const raw = e.target.value
                setHexDraft(raw)
                const norm = normalizeHex(raw)
                if (norm) {
                  setHsv(hexToHsv(norm))
                  onValueChange(norm)
                }
              }}
              onBlur={() => setHexDraft(currentHex)}
              className="h-8 min-w-0 flex-1 rounded-lg bg-surface-container px-2.5 font-mono text-[12.5px] uppercase text-on-surface outline-none focus:ring-2 focus:ring-primary-ink"
            />
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

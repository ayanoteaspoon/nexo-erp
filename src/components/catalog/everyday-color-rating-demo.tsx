import * as React from 'react'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'
import { ColorPicker } from '@/components/ui/color-picker'
import { CopyButton, CopyField } from '@/components/ui/copy-button'
import { Field } from '@/components/ui/field'
import { Rating } from '@/components/ui/rating'
import { Separator } from '@/components/ui/separator'

export function ColorRatingCopyDemo({ notify }: CatalogItemContext) {
  const [color, setColor] = React.useState('#F8F546')
  const [rating, setRating] = React.useState(4)

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Accent color" description="Drag plane, move hue, or enter hex.">
          <ColorPicker value={color} onValueChange={setColor} />
        </Field>
        <div className="flex flex-col justify-between rounded-2xl bg-surface-container/60 p-3 ring-1 ring-outline-variant/60">
          <span className="type-label text-on-surface-muted">Live preview</span>
          <div className="mt-2 flex items-center gap-2.5">
            <span
              className="h-7 w-7 shrink-0 rounded-full ring-1 ring-outline-variant"
              style={{ backgroundColor: color }}
            />
            <span className="font-mono text-xs text-on-surface">{color}</span>
          </div>
        </div>
      </div>

      <Separator />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="type-label text-on-surface-muted">Interactive rating ({rating}/5)</p>
          <Rating value={rating} onValueChange={setRating} aria-label="Rate response quality" />
        </div>
        <div className="space-y-1">
          <p className="type-label text-on-surface-muted">Read-only (4.5)</p>
          <Rating value={4.5} readOnly size="sm" />
        </div>
      </div>

      <Separator />

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="type-label text-on-surface-muted">Copy field & button</span>
          <CopyButton
            value="npm run build"
            label="Copy command"
            showLabel
            variant="surface"
            onCopied={(v) => notify({ title: `Copied “${v}”`, variant: 'default' })}
          />
        </div>
        <CopyField value="npx create-signal-app@latest --template workbench" />
      </div>
    </div>
  )
}

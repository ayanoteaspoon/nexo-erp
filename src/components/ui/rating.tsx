import * as React from 'react'
import '@/styles/rating.css'
import { cn } from '@/lib/utils'
import { useFieldControl } from './field'

export interface RatingProps {
  value: number
  onValueChange?: (value: number) => void
  max?: number
  readOnly?: boolean
  size?: 'sm' | 'md' | 'lg'
  /** Allow clicking the active star to clear back to 0. */
  clearable?: boolean
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  'aria-required'?: React.AriaAttributes['aria-required']
  className?: string
}

const STAR_SILHOUETTE =
  'M13.44 2.66Q14.32 1.78 14.52 3.01L15.35 8.13Q15.45 8.77 16.03 9.06L20.64 11.43Q21.75 12 20.64 12.57L16.03 14.94Q15.45 15.23 15.35 15.87L14.52 20.99Q14.32 22.22 13.44 21.34L9.76 17.69Q9.3 17.23 8.66 17.33L3.54 18.13Q2.3 18.32 2.87 17.2L5.21 12.58Q5.5 12 5.21 11.42L2.87 6.8Q2.3 5.68 3.54 5.87L8.66 6.67Q9.3 6.77 9.76 6.31Z'
const FACETS_HI =
  'M14.32 1.78L9.3 6.77L9.03 12.32ZM14.32 1.78L10.08 10.22L15.45 8.77ZM2.3 5.68L5.5 12L10.7 13.98ZM2.3 5.68L9.03 12.32L9.3 6.77Z'
const FACETS_MID =
  'M21.75 12L15.45 8.77L10.08 10.22ZM2.3 18.32L9.3 17.23L12.79 12.9ZM2.3 18.32L10.7 13.98L5.5 12Z'
const FACETS_LO =
  'M21.75 12L12.41 10.58L15.45 15.23ZM14.32 22.22L15.45 15.23L12.41 10.58ZM14.32 22.22L12.79 12.9L9.3 17.23Z'
const CORE_PENTAGON = 'M10.08 10.22L12.41 10.58L12.79 12.9L10.7 13.98L9.03 12.32Z'
const SWEPT_RIDGES =
  'M14.32 1.78L9.03 12.32M21.75 12L10.08 10.22M14.32 22.22L12.41 10.58M2.3 18.32L12.79 12.9M2.3 5.68L10.7 13.98'
const HALF_SPLIT_X = 12.03

const SIZES = {
  sm: { px: 20, step: 15.63, left: -9.17, padEnd: 2 },
  md: { px: 26, step: 20.31, left: -11.92, padEnd: 2 },
  lg: { px: 32, step: 25, left: -14.67, padEnd: 3 },
} as const

/** Shared clipPath definitions mounted once per Rating group instead of once per star. */
function SharedStarDefs({ silId, halfId, needHalf }: { silId: string; halfId: string; needHalf: boolean }) {
  return (
    <svg width="0" height="0" aria-hidden="true" className="pointer-events-none absolute overflow-hidden">
      <defs>
        <clipPath id={silId}>
          <path d={STAR_SILHOUETTE} />
        </clipPath>
        {needHalf && (
          <clipPath id={halfId}>
            <rect x="0" y="0" width={HALF_SPLIT_X} height="24" />
          </clipPath>
        )}
      </defs>
    </svg>
  )
}

function StarLayer({
  variant,
  silClipId,
  halfClipId,
  preview = false,
}: {
  variant: 'full' | 'empty'
  silClipId: string
  halfClipId?: string
  preview?: boolean
}) {
  return (
    <g
      className={variant === 'full' ? 'signal-star-full' : 'signal-star-empty'}
      clipPath={halfClipId ? `url(#${halfClipId})` : undefined}
      opacity={preview ? 0.72 : undefined}
    >
      <g clipPath={`url(#${silClipId})`}>
        <path d={FACETS_HI} fill="var(--star-hi)" />
        <path d={FACETS_MID} fill="var(--star-mid)" />
        <path d={FACETS_LO} fill="var(--star-lo)" />
        <path d={CORE_PENTAGON} fill="var(--star-core)" />
        <path
          d={SWEPT_RIDGES}
          fill="none"
          stroke="var(--star-ridge)"
          strokeWidth="var(--star-rw)"
          strokeLinecap="round"
        />
      </g>
      <path
        d={STAR_SILHOUETTE}
        fill="none"
        stroke="var(--star-edge)"
        strokeWidth="var(--star-ew)"
        strokeLinejoin="round"
      />
    </g>
  )
}

const SignalStarGlyph = React.memo(function SignalStarGlyph({
  fill,
  px,
  left,
  silId,
  halfId,
  preview = false,
  interactive = false,
}: {
  fill: 'empty' | 'half' | 'full'
  px: number
  left: number
  silId: string
  halfId: string
  preview?: boolean
  interactive?: boolean
}) {
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ left: `calc(50% + ${left}px)` }}
      className={cn(
        'pointer-events-none absolute top-1/2 block -translate-y-1/2 overflow-visible',
        interactive &&
          'transition-transform duration-150 ease-[cubic-bezier(0.2,0,0,1)] group-hover/star:scale-110 group-active/star:scale-95',
      )}
    >
      {fill !== 'full' && <StarLayer variant="empty" silClipId={silId} />}
      {fill !== 'empty' && (
        <StarLayer
          variant="full"
          silClipId={silId}
          halfClipId={fill === 'half' ? halfId : undefined}
          preview={preview}
        />
      )}
    </svg>
  )
})

export function Rating({
  value,
  onValueChange,
  max = 5,
  readOnly = false,
  size = 'md',
  clearable = true,
  className,
  ...fieldProps
}: RatingProps) {
  const { id, ...aria } = useFieldControl(fieldProps)
  const uid = React.useId()
  const silId = `${uid}-s`
  const halfId = `${uid}-h`
  const [hovered, setHovered] = React.useState<number | null>(null)
  const shown = hovered ?? value
  const { px, step, left, padEnd } = SIZES[size]

  if (readOnly) {
    const needHalf = value % 1 >= 0.5
    return (
      <div
        id={id}
        role="img"
        aria-label={aria['aria-label'] ?? `Rated ${value} out of ${max}`}
        style={{ paddingInlineEnd: padEnd }}
        className={cn('inline-flex items-center', className)}
      >
        <SharedStarDefs silId={silId} halfId={halfId} needHalf={needHalf} />
        {Array.from({ length: max }, (_, i) => {
          const star = i + 1
          const fill = value >= star ? 'full' : value >= star - 0.5 ? 'half' : 'empty'
          return (
            <span
              key={star}
              style={{ width: step, height: px }}
              className="relative inline-block shrink-0"
            >
              <SignalStarGlyph fill={fill} px={px} left={left} silId={silId} halfId={halfId} />
            </span>
          )
        })}
      </div>
    )
  }

  const pick = (star: number) => {
    if (!onValueChange) return
    onValueChange(clearable && value === star ? 0 : star)
  }

  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={aria['aria-label'] ?? 'Rating'}
      aria-describedby={aria['aria-describedby']}
      aria-invalid={aria['aria-invalid']}
      aria-required={aria['aria-required']}
      onMouseLeave={() => setHovered(null)}
      style={{ paddingInlineEnd: padEnd }}
      className={cn('inline-flex items-center', className)}
    >
      <SharedStarDefs silId={silId} halfId={halfId} needHalf={false} />
      {Array.from({ length: max }, (_, i) => {
        const star = i + 1
        const active = shown >= star
        const isPreview = hovered !== null && star > value && star <= hovered
        const checked = Math.round(value) === star
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            tabIndex={checked || (value === 0 && star === 1) ? 0 : -1}
            onMouseEnter={() => setHovered(star)}
            onClick={() => pick(star)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                e.preventDefault()
                onValueChange?.(Math.min(max, (value || 0) + 1))
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                e.preventDefault()
                onValueChange?.(Math.max(clearable ? 0 : 1, (value || 1) - 1))
              }
            }}
            style={{ width: step, height: px + 6 }}
            className="group/star relative inline-block shrink-0 cursor-pointer rounded-md focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink hover:z-10"
          >
            <SignalStarGlyph
              fill={active ? 'full' : 'empty'}
              px={px}
              left={left}
              silId={silId}
              halfId={halfId}
              preview={isPreview}
              interactive
            />
          </button>
        )
      })}
    </div>
  )
}

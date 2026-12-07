import { cn } from '@/lib/utils'

/**
 * Compact 6-node SVG equivalent of the `HudDecor` rail ornament (`viewBox 0 0 196 64`).
 * Kept outside `src/components/ui/` so `UI_COMPONENT_COUNT` matches the exact 55
 * design-system primitives, and split from `Orbit` in `hud-decor.tsx` so first
 * paint never loads the heavier ambient orbit ornament.
 */
const RAIL_STROKES =
  'M2 6h8M6 2v8M186 6h8M190 2v8' +
  'M0 36h8v8H0zM17 36l4 8h-8zM30 36a4 4 0 1 0 .01 0M43 36l4 4-4 4-4-4z' +
  'M52 36h8v8h-8zM52 36l8 8M60 36l-8 8M69 36l4 8h-8zM78 36h8v8h-8zM95 36a4 4 0 1 0 .01 0' +
  'M104 38h8M104 42h5' +
  'M0 58h196M0 58v-5M15 58v-3M30 58v-3M45 58v-3M60 58v-5M75 58v-3M90 58v-3M105 58v-3M120 58v-5M135 58v-3M150 58v-3M165 58v-3M180 58v-5M195 58v-3'

const HAZARD_LINES = 'M138 28l12-12M147 28l12-12M156 28l12-12M165 28l12-12M174 28l12-12M183 28l12-12M192 28l12-12'

export function HudRailDecor({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 196 64"
      aria-hidden="true"
      className={cn('pointer-events-none select-none', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
    >
      <path d={RAIL_STROKES} />
      <path d="M0 22h130" strokeDasharray="2 4" />
      <rect x={136} y={18} width={8} height={8} fill="var(--signal-yellow)" stroke="none" />
      <clipPath id="hud-hazard-rail">
        <rect x={150} y={16} width={46} height={12} />
      </clipPath>
      <path d={HAZARD_LINES} strokeWidth={3.5} clipPath="url(#hud-hazard-rail)" />
    </svg>
  )
}

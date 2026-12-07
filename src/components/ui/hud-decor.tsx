import { cn } from '@/lib/utils'

/**
 * Purely decorative HUD ornaments for otherwise blank space:
 * dashed orbits, crosshair plus signs, bracket frames, glyph rows,
 * hazard stripes and a dotted bow-tie box. Drawn in `currentColor`
 * (set it with a text-* class) with a single signal-yellow accent.
 *
 * Callers own positioning. When layering behind content, put it in an
 * `isolate` parent and pass `-z-1` so in-flow content paints on top.
 */
export function HudDecor({
  variant = 'orbit',
  className,
}: {
  variant?: 'orbit' | 'rail'
  className?: string
}) {
  return variant === 'orbit' ? <Orbit className={className} /> : <Rail className={className} />
}

function Plus({ x, y, s = 6 }: { x: number; y: number; s?: number }) {
  return <path d={`M${x - s} ${y}h${s * 2}M${x} ${y - s}v${s * 2}`} />
}

const GLYPHS = ['sq', 'tri', 'ring', 'dia', 'sq-x', 'tri', 'sq', 'ring', 'bar', 'dia', 'sq', 'tri']

function Glyph({ kind, x, y }: { kind: string; x: number; y: number }) {
  switch (kind) {
    case 'sq':
      return <rect x={x} y={y} width={8} height={8} />
    case 'sq-x':
      return <path d={`M${x} ${y}h8v8h-8zM${x} ${y}l8 8M${x + 8} ${y}l-8 8`} />
    case 'tri':
      return <path d={`M${x + 4} ${y}l4 8h-8z`} />
    case 'ring':
      return <circle cx={x + 4} cy={y + 4} r={4} />
    case 'dia':
      return <path d={`M${x + 4} ${y}l4 4-4 4-4-4z`} />
    default:
      return <path d={`M${x} ${y + 2}h8M${x} ${y + 6}h5`} />
  }
}

function HazardBlock({ x, y, w, h, id }: { x: number; y: number; w: number; h: number; id: string }) {
  const lines = []
  for (let i = -h; i < w; i += 9) lines.push(`M${x + i} ${y + h}l${h} ${-h}`)
  return (
    <g>
      <clipPath id={id}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      <path d={lines.join('')} strokeWidth={3.5} clipPath={`url(#${id})`} />
    </g>
  )
}

/** Shared props for the stacked SVG layers of the orbit ornament. */
const ORBIT_LAYER = {
  viewBox: '0 0 480 480',
  className: 'absolute inset-0 size-full',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1,
} as const

/*
 * The two dashed orbits are separate <svg> layers spun with a CSS transform on
 * the <svg> element itself. Rotating an SVG *child* forces a main-thread
 * repaint every frame; rotating the outer element runs on the compositor.
 * Layers stack in the original paint order (orbits under everything else).
 */
function Orbit({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none relative aspect-square select-none', className)}>
      <svg {...ORBIT_LAYER} className={cn(ORBIT_LAYER.className, 'hud-spin')}>
        <circle cx={240} cy={240} r={206} strokeDasharray="7 9" />
      </svg>
      <svg {...ORBIT_LAYER} className={cn(ORBIT_LAYER.className, 'hud-spin-reverse')}>
        <circle
          cx={240}
          cy={240}
          r={160}
          strokeDasharray="1 7"
          strokeLinecap="round"
          strokeWidth={1.5}
          opacity={0.7}
        />
      </svg>
      <svg {...ORBIT_LAYER}>
        {/* Bracket frame */}
        <path d="M196 150h-34v180h34M284 150h34v180h-34" strokeWidth={1.75} />
        <Plus x={268} y={196} />
        <Plus x={212} y={282} />

        {/* Scattered crosshairs */}
        <Plus x={58} y={92} s={5} />
        <Plus x={420} y={70} s={5} />
        <Plus x={452} y={300} s={4} />
        <Plus x={34} y={392} s={4} />
        <Plus x={372} y={432} s={5} />

        {/* Dotted bow-tie box */}
        <g transform="translate(300 28)">
          <rect width={150} height={34} />
          <path d="M0 0L60 17M0 34L60 17M150 0L90 17M150 34L90 17" strokeDasharray="2 3" />
          <path d="M66 17h18" strokeWidth={2} />
        </g>

        {/* Hazard stripes */}
        <HazardBlock x={22} y={250} w={64} h={22} id="hud-hazard-orbit" />

        {/* Glyph row under the frame */}
        <g strokeWidth={1}>
          {GLYPHS.map((kind, i) => (
            <Glyph key={i} kind={kind} x={164 + i * 13} y={344} />
          ))}
        </g>

        {/* Ruler */}
        <path d="M30 456h420" />
        <path
          d={Array.from({ length: 22 }, (_, i) => `M${30 + i * 20} 456v${i % 5 === 0 ? -8 : -4}`).join('')}
        />

        {/* Signal accent */}
        <rect x={406} y={92} width={10} height={10} fill="var(--signal-yellow)" stroke="none" />
        <rect x={60} y={300} width={4} height={18} fill="var(--signal-yellow)" stroke="none" />
      </svg>
    </div>
  )
}

function Rail({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 196 64"
      aria-hidden="true"
      className={cn('pointer-events-none select-none', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
    >
      <Plus x={6} y={6} s={4} />
      <Plus x={190} y={6} s={4} />
      <path d="M0 22h130" strokeDasharray="2 4" />
      <rect x={136} y={18} width={8} height={8} fill="var(--signal-yellow)" stroke="none" />
      <HazardBlock x={150} y={16} w={46} h={12} id="hud-hazard-rail" />
      <g>
        {GLYPHS.slice(0, 9).map((kind, i) => (
          <Glyph key={i} kind={kind} x={i * 13} y={36} />
        ))}
      </g>
      <path d="M0 58h196" />
      <path d={Array.from({ length: 14 }, (_, i) => `M${i * 15} 58v${i % 4 === 0 ? -5 : -3}`).join('')} />
    </svg>
  )
}

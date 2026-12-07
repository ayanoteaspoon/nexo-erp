import { clsx, type ClassValue } from 'clsx'

const words = (s: string) => new Set(s.split(' '))

const DISPLAY = words('block inline-block inline flex inline-flex grid inline-grid hidden table inline-table contents flow-root')
const POSITION = words('static fixed absolute relative sticky')
const TEXT_SIZE = words('xs sm base lg xl 2xl 3xl 4xl 5xl 6xl 7xl 8xl 9xl')
const TEXT_ALIGN = words('left center right justify start end')
const TEXT_WRAP = words('wrap nowrap balance pretty')
const FONT_FAMILY = words('sans serif mono display')
const FONT_WEIGHT = words('thin extralight light normal medium semibold bold extrabold black')
const BORDER_STYLE = words('solid dashed dotted double hidden none')
const SHADOW_SIZE = words('none 2xs xs sm md lg xl 2xl inner')
const DIRECT_HEAD = words(
  'p px py pt pr pb pl ps pe m mx my mt mr mb ml ms me w h size top right bottom left z opacity cursor duration delay ease items justify self content place leading tracking whitespace select resize fill stroke origin rotate scale'
)

const CONFLICTS: Record<string, string[]> = {
  p: 'px py pt pr pb pl ps pe'.split(' '),
  px: 'pl pr ps pe'.split(' '),
  py: 'pt pb'.split(' '),
  m: 'mx my mt mr mb ml ms me'.split(' '),
  mx: 'ml mr ms me'.split(' '),
  my: 'mt mb'.split(' '),
  size: 'w h'.split(' '),
  inset: 'inset-x inset-y top right bottom left'.split(' '),
  'inset-x': 'left right'.split(' '),
  'inset-y': 'top bottom'.split(' '),
  gap: 'gap-x gap-y'.split(' '),
  rounded: 'rounded-t rounded-b rounded-l rounded-r rounded-tl rounded-tr rounded-bl rounded-br'.split(' '),
  'border-w': 'border-x-w border-y-w border-t-w border-r-w border-b-w border-l-w'.split(' '),
  overflow: 'overflow-x overflow-y'.split(' '),
}

function splitVariant(token: string): [string, string] {
  let depth = 0
  let lastColon = -1
  for (let i = 0; i < token.length; i++) {
    const ch = token.charCodeAt(i)
    if (ch === 91 || ch === 40) depth++
    else if (ch === 93 || ch === 41) depth--
    else if (ch === 58 && depth === 0) lastColon = i
  }
  return lastColon === -1 ? ['', token] : [token.slice(0, lastColon + 1), token.slice(lastColon + 1)]
}

function groupOf(base: string): string | null {
  const u = base.charCodeAt(0) === 45 ? base.slice(1) : base
  if (DISPLAY.has(u)) return 'display'
  if (POSITION.has(u)) return 'position'
  if (u === 'truncate') return 'truncate'
  if (u === 'border') return 'border-w'
  if (u === 'ring') return 'ring-w'
  if (u === 'inset-ring') return 'inset-ring-w'
  if (u === 'shadow') return 'shadow'
  if (u === 'rounded') return 'rounded'
  if (u === 'transition') return 'transition'
  if (u === 'grow' || u === 'shrink') return u
  if (u === 'flex-1' || u === 'flex-auto' || u === 'flex-initial' || u === 'flex-none') return 'flex-val'
  if (u === 'flex-row' || u === 'flex-row-reverse' || u === 'flex-col' || u === 'flex-col-reverse') return 'flex-dir'
  if (u === 'flex-wrap' || u === 'flex-wrap-reverse' || u === 'flex-nowrap') return 'flex-wrap'

  const dash = u.indexOf('-')
  if (dash === -1) return null
  const head = u.slice(0, dash)
  const tail = u.slice(dash + 1)

  if (DIRECT_HEAD.has(head)) return head

  if (head === 'min' || head === 'max') {
    if (tail.startsWith('w-')) return `${head}-w`
    if (tail.startsWith('h-')) return `${head}-h`
    return null
  }
  if (head === 'gap' || head === 'overflow' || head === 'trans' + 'late') {
    if (tail.startsWith('x-')) return `${head}-x`
    if (tail.startsWith('y-')) return `${head}-y`
    return head
  }
  if (head === 'inset') {
    if (tail.startsWith('ring')) {
      const rest = tail.slice(5)
      if (!rest || /^\d/.test(rest) || rest.startsWith('[')) return 'inset-ring-w'
      return 'inset-ring-c'
    }
    if (tail.startsWith('x-')) return 'inset-x'
    if (tail.startsWith('y-')) return 'inset-y'
    return 'inset'
  }
  if (head === 'text') {
    if (TEXT_SIZE.has(tail) || /^\[[\d.]/.test(tail) || tail.startsWith('(length:')) return 'text-size'
    if (TEXT_ALIGN.has(tail)) return 'text-align'
    if (TEXT_WRAP.has(tail)) return 'text-wrap'
    return 'text-color'
  }
  if (head === 'font') {
    if (FONT_FAMILY.has(tail)) return 'font-family'
    if (FONT_WEIGHT.has(tail)) return 'font-weight'
    return null
  }
  if (head === 'bg') {
    if (tail.startsWith('clip-') || tail.startsWith('origin-') || tail.startsWith('rep' + 'eat') || tail === 'cover' || tail === 'contain') return null
    return 'bg-color'
  }
  if (head === 'ring') {
    if (tail === 'inset') return 'ring-inset'
    if (/^\d/.test(tail) || /^\[[\d.]/.test(tail)) return 'ring-w'
    if (tail.startsWith('offset-')) return 'ring-offset'
    return 'ring-c'
  }
  if (head === 'border') {
    if (BORDER_STYLE.has(tail)) return 'border-style'
    if (/^\d/.test(tail) || /^\[[\d.]/.test(tail)) return 'border-w'
    if (/^[xytrbl](?:-\d|$)/.test(tail)) return `border-${tail[0]}-w`
    if (tail.startsWith('spacing-') || tail === 'collapse' || tail === 'separate') return null
    return 'border-c'
  }
  if (head === 'rounded') {
    const side = tail.match(/^(tl|tr|bl|br|t|b|l|r)(?:-|$)/)?.[1]
    return side ? `rounded-${side}` : 'rounded'
  }
  if (head === 'shadow') return SHADOW_SIZE.has(tail) || tail.startsWith('[') ? 'shadow' : 'shadow-c'
  if (head === 'pointer') return tail.startsWith('events-') ? 'pointer-events' : null
  if (head === 'transition') return 'transition'
  if (head === 'grid') {
    if (tail.startsWith('cols-')) return 'grid-cols'
    if (tail.startsWith('rows-')) return 'grid-rows'
    return null
  }
  if (head === 'col') return tail.startsWith('span-') ? 'col-span' : null
  if (head === 'outline') return tail === 'none' || /^\d/.test(tail) ? 'outline' : null
  return null
}

const mergeCache = new Map<string, string>()

function mergeClasses(raw: string): string {
  if (!raw || raw.indexOf(' ') === -1) return raw
  const cached = mergeCache.get(raw)
  if (cached !== undefined) return cached

  const tokens = raw.split(/\s+/)
  const seen = new Set<string>()
  const kept: string[] = []

  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i]
    if (!t) continue
    const [variant, base] = splitVariant(t)
    const g = groupOf(base)
    if (!g) {
      kept.push(t)
      continue
    }
    const key = variant + g
    if (seen.has(key)) continue
    seen.add(key)
    const cleared = CONFLICTS[g]
    if (cleared) {
      for (let j = 0; j < cleared.length; j++) seen.add(variant + cleared[j])
    }
    kept.push(t)
  }

  kept.reverse()
  const out = kept.join(' ')
  if (mergeCache.size > 1000) mergeCache.clear()
  mergeCache.set(raw, out)
  return out
}

export function cn(...inputs: ClassValue[]) {
  return mergeClasses(clsx(inputs))
}

export function estimateTokens(text: string): number {
  if (!text.trim()) return 0
  return Math.max(1, Math.ceil(text.length / 3.7))
}

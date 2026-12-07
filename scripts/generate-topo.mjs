/**
 * Generates a seamlessly tiling topographic contour SVG (src/assets/topo.svg).
 * Periodic fractal value noise → marching squares → chained polylines →
 * Ramer-Douglas-Peucker simplification → compact relative integer SVG paths.
 *
 *   node scripts/generate-topo.mjs [seed]
 */
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const SIZE = 960 // SVG units per tile
const GRID = 160 // samples per axis
const LEVELS = 16
const EPSILON = 0.7 // RDP tolerance in tile units (960px tile; <0.08% of tile)
const seed = Number(process.argv[2] ?? 7)

function rng(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Periodic value noise: `cells` lattice cells per tile, wrapping at the edges. */
function periodicNoise(cells, rand) {
  const lattice = Array.from({ length: cells * cells }, rand)
  const at = (x, y) => lattice[(((y % cells) + cells) % cells) * cells + (((x % cells) + cells) % cells)]
  const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10)
  return (u, v) => {
    const x = u * cells
    const y = v * cells
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const sx = smooth(x - x0)
    const sy = smooth(y - y0)
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx
    return a + (b - a) * sy
  }
}

function rdp(pts, eps) {
  if (pts.length <= 2) return pts
  const eps2 = eps * eps
  const keep = new Uint8Array(pts.length)
  keep[0] = 1
  keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const [ax, ay] = pts[a]
    const [bx, by] = pts[b]
    const dx = bx - ax
    const dy = by - ay
    const len2 = dx * dx + dy * dy
    let maxD2 = -1
    let idx = -1
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i]
      let d2
      if (len2 === 0) {
        d2 = (px - ax) * (px - ax) + (py - ay) * (py - ay)
      } else {
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
        const ex = ax + t * dx - px
        const ey = ay + t * dy - py
        d2 = ex * ex + ey * ey
      }
      if (d2 > maxD2) {
        maxD2 = d2
        idx = i
      }
    }
    if (maxD2 > eps2 && idx !== -1) {
      keep[idx] = 1
      stack.push([a, idx], [idx, b])
    }
  }
  const out = []
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i])
  return out
}

const fmtCoord = (n, prev) => (n >= 0 && prev ? ' ' + n : String(n))

function encodeRelative(pts) {
  let x = Math.round(pts[0][0])
  let y = Math.round(pts[0][1])
  let d = `M${x}${fmtCoord(y, true)}`
  const closed =
    pts.length > 3 &&
    Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 2.5
  const end = closed ? pts.length - 1 : pts.length
  let cmd = ''
  for (let i = 1; i < end; i++) {
    const nx = Math.round(pts[i][0])
    const ny = Math.round(pts[i][1])
    const dx = nx - x
    const dy = ny - y
    if (dx === 0 && dy === 0) continue
    x = nx
    y = ny
    if (dy === 0) {
      d += (cmd === 'h' ? fmtCoord(dx, true) : `h${dx}`)
      cmd = 'h'
    } else if (dx === 0) {
      d += (cmd === 'v' ? fmtCoord(dy, true) : `v${dy}`)
      cmd = 'v'
    } else {
      d += (cmd === 'l' ? fmtCoord(dx, true) : `l${dx}`) + fmtCoord(dy, true)
      cmd = 'l'
    }
  }
  if (closed) d += 'z'
  return d
}

const rand = rng(seed)
const octaves = [
  [periodicNoise(4, rand), 1],
  [periodicNoise(8, rand), 0.42],
  [periodicNoise(16, rand), 0.14],
]
const field = (u, v) => octaves.reduce((sum, [fn, amp]) => sum + fn(u, v) * amp, 0)

const values = []
let min = Infinity
let max = -Infinity
for (let j = 0; j <= GRID; j++) {
  for (let i = 0; i <= GRID; i++) {
    const val = field((i % GRID) / GRID, (j % GRID) / GRID)
    values.push(val)
    min = Math.min(min, val)
    max = Math.max(max, val)
  }
}
const V = (i, j) => values[j * (GRID + 1) + i]
const cell = SIZE / GRID

const paths = []
for (let l = 1; l <= LEVELS; l++) {
  const level = min + ((max - min) * l) / (LEVELS + 1)
  const segs = []
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const c = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)]
      const p = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ]
      const pts = []
      for (let e = 0; e < 4; e++) {
        const a = c[e]
        const b = c[(e + 1) % 4]
        if ((a < level) !== (b < level)) {
          const t = (level - a) / (b - a)
          const [x0, y0] = p[e]
          const [x1, y1] = p[(e + 1) % 4]
          pts.push([(x0 + (x1 - x0) * t) * cell, (y0 + (y1 - y0) * t) * cell])
        }
      }
      if (pts.length === 2) segs.push(pts)
      else if (pts.length === 4) segs.push([pts[0], pts[1]], [pts[2], pts[3]])
    }
  }

  const key = ([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`
  const ends = new Map()
  segs.forEach((s, idx) => {
    for (const pt of s) {
      const k = key(pt)
      if (!ends.has(k)) ends.set(k, [])
      ends.get(k).push(idx)
    }
  })
  const used = new Uint8Array(segs.length)
  const extend = (line, fromEnd) => {
    for (;;) {
      const tip = fromEnd ? line[line.length - 1] : line[0]
      const next = (ends.get(key(tip)) ?? []).find((idx) => !used[idx])
      if (next === undefined) return
      used[next] = 1
      const [a, b] = segs[next]
      const other = key(a) === key(tip) ? b : a
      fromEnd ? line.push(other) : line.unshift(other)
    }
  }
  segs.forEach((s, idx) => {
    if (used[idx]) return
    used[idx] = 1
    const line = [...s]
    extend(line, true)
    extend(line, false)
    if (line.length < 6) return
    const simplified = rdp(line, EPSILON)
    if (simplified.length < 2) return
    paths.push(encodeRelative(simplified))
  })
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}"><path fill="none" stroke="#000" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" d="${paths.join('')}"/></svg>\n`
writeFileSync(new URL('../src/assets/topo.svg', import.meta.url), svg)
const gz = gzipSync(Buffer.from(svg), { level: 9 }).length
console.log(`topo.svg: ${paths.length} contours, ${(svg.length / 1024).toFixed(2)} KB raw, ${(gz / 1024).toFixed(2)} KB gzip`)

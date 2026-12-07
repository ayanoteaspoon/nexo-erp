#!/usr/bin/env node
/**
 * Repeatable headless-Chromium + CDP benchmark for Protocol APDS (`protocol-apds`).
 *
 *   node scripts/bench.mjs perf    --dist base=dist-base --dist opt=dist --runs 5 --out bench-out
 *   node scripts/bench.mjs shots   --dist base=dist-base --dist opt=dist --out bench-out  [--only desktop-hybrid,…]
 *   node scripts/bench.mjs compare --out bench-out            (pixel diff base vs opt screenshots)
 *   node scripts/bench.mjs bundle  --dist base=dist-base --dist opt=dist --out bench-out
 *
 * Each --dist is a production build served by an in-process static server.
 * Runs alternate between dists (A, B, A, B…) so machine noise favours neither.
 * Profiles: desktop 1440x900 and mobile 393x852 (touch, DPR 3), each at 1x and
 * 4x CPU throttling. Third-party font requests (Google Fonts) are answered
 * from a local disk cache so the network never adds variance; their bytes are
 * still counted.
 */
import { createServer } from 'node:http'
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { extname, join, relative, resolve } from 'node:path'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'

/* ------------------------------------------------------------------------ */
/* CLI                                                                       */
/* ------------------------------------------------------------------------ */

const [, , cmd = 'perf', ...rest] = process.argv
const opts = { dist: [], runs: 3, out: 'bench-out', profiles: null, only: null }
for (let i = 0; i < rest.length; i++) {
  const a = rest[i]
  const v = rest[i + 1]
  if (a === '--dist') (opts.dist.push(v), i++)
  else if (a === '--runs') ((opts.runs = Number(v)), i++)
  else if (a === '--out') ((opts.out = v), i++)
  else if (a === '--profiles') ((opts.profiles = v.split(',')), i++)
  else if (a === '--only') ((opts.only = v.split(',')), i++)
}
const DISTS = opts.dist.map((d) => {
  const [label, dir] = d.includes('=') ? d.split('=') : ['app', d]
  return { label, dir: resolve(dir) }
})
const OUT = resolve(opts.out)
mkdirSync(OUT, { recursive: true })
const CACHE = resolve('node_modules/.cache/bench-remote')
mkdirSync(CACHE, { recursive: true })

const PROFILES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, cpu: 1 },
  mobile: { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, cpu: 1 },
  'desktop-4x': { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, cpu: 4 },
  'mobile-4x': { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, cpu: 4 },
}
const MOBILE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'

/* ------------------------------------------------------------------------ */
/* Static server per dist                                                    */
/* ------------------------------------------------------------------------ */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.json': 'application/json',
}

function serve(dir) {
  return new Promise((res) => {
    const server = createServer((req, reply) => {
      const url = decodeURIComponent(new URL(req.url, 'http://x').pathname)
      let file = join(dir, url === '/' ? 'index.html' : url)
      if (!file.startsWith(dir) || !existsSync(file) || statSync(file).isDirectory()) file = join(dir, 'index.html')
      reply.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' })
      createReadStream(file).pipe(reply)
    })
    server.listen(0, '127.0.0.1', () => res({ server, url: `http://127.0.0.1:${server.address().port}/` }))
  })
}

async function routeRemote(context) {
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, async (route) => {
    const req = route.request()
    const key = createHash('sha1').update(req.url()).digest('hex')
    const file = join(CACHE, key)
    if (!existsSync(file)) {
      const resp = await route.fetch()
      writeFileSync(file, await resp.body())
      writeFileSync(file + '.json', JSON.stringify({ headers: resp.headers(), status: resp.status() }))
    }
    const meta = JSON.parse(readFileSync(file + '.json', 'utf8'))
    await route.fulfill({
      status: meta.status,
      headers: { 'content-type': meta.headers['content-type'], 'access-control-allow-origin': '*' },
      body: readFileSync(file),
    })
  })
}

/* ------------------------------------------------------------------------ */
/* In-page instrumentation (installed before any app script runs)            */
/* ------------------------------------------------------------------------ */

const INIT = `(() => {
  // React commit hook: counts function/class component renders per commit
  // (same PerformedWork test React DevTools uses), skipping bailed-out subtrees.
  const stats = { commits: 0, renders: 0, mounts: 0 };
  window.__rstats = stats;
  const COMP = new Set([0, 1, 11, 14, 15]);
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    supportsFiber: true, renderers: new Map(), isDisabled: false,
    inject() { return 1 }, checkDCE() {}, onScheduleFiberRoot() {}, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {},
    onCommitFiberRoot(_id, root) {
      stats.commits++;
      const stack = [root.current];
      while (stack.length) {
        const f = stack.pop();
        const prev = f.alternate;
        if (COMP.has(f.tag)) {
          if (!prev) stats.mounts++;
          else if (f.flags & 1) {
            stats.renders++;
            if (stats.byName) { const t = f.type?.render ?? f.type?.type ?? f.type; const n = (t && (t.displayName || t.name)) || '?'; stats.byName[n] = (stats.byName[n] ?? 0) + 1 }
          }
        }
        if (prev && prev.child === f.child) { if (f.sibling) stack.push(f.sibling); continue; }
        if (f.sibling) stack.push(f.sibling);
        if (f.child) stack.push(f.child);
      }
    },
  };
  window.__perf = { lcp: 0, longTasks: [], events: [] };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true }) } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.longTasks.push([e.startTime, e.duration]) }).observe({ type: 'longtask', buffered: true }) } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.events.push([e.name, e.duration, e.startTime]) }).observe({ type: 'event', durationThreshold: 16, buffered: true }) } catch {}
  window.__frames = { gen: 0, start() { const g = ++this.gen; const t = (this.t = []); const loop = (ts) => { if (this.gen !== g) return; t.push(ts); requestAnimationFrame(loop) }; requestAnimationFrame(loop) }, stop() { this.gen++; return this.t } };
})()`

/* ------------------------------------------------------------------------ */
/* Helpers                                                                   */
/* ------------------------------------------------------------------------ */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN
}

async function metrics(cdp) {
  const { metrics: m } = await cdp.send('Performance.getMetrics')
  return Object.fromEntries(m.map((x) => [x.name, x.value]))
}
async function gc(cdp) {
  for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage')
  await sleep(150)
}
function frameStats(ts) {
  const iv = []
  for (let i = 1; i < ts.length; i++) iv.push(ts[i] - ts[i - 1])
  const span = ts.length > 1 ? ts[ts.length - 1] - ts[0] : 0
  const budget = 1000 / 60
  return {
    fps: span ? ((ts.length - 1) / span) * 1000 : 0,
    dropped: iv.reduce((n, d) => n + Math.max(0, Math.round(d / budget) - 1), 0),
    longFrames: iv.filter((d) => d > 50).length,
    maxFrame: iv.length ? Math.max(...iv) : 0,
  }
}
const DELTA_KEYS = ['LayoutCount', 'RecalcStyleCount', 'TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration']

async function measure(page, cdp, fn, settleMs = 600) {
  const r0 = await page.evaluate(() => ({ ...window.__rstats, ev: window.__perf.events.length }))
  const m0 = await metrics(cdp)
  await page.evaluate(() => window.__frames.start())
  await fn()
  await sleep(settleMs)
  const ts = await page.evaluate(() => window.__frames.stop())
  const m1 = await metrics(cdp)
  const r1 = await page.evaluate((n) => ({ ...window.__rstats, events: window.__perf.events.slice(n) }), r0.ev)
  const d = {}
  for (const k of DELTA_KEYS) d[k] = k.endsWith('Duration') ? (m1[k] - m0[k]) * 1000 : m1[k] - m0[k]
  const evDur = r1.events.map((e) => e[1])
  return {
    ...frameStats(ts),
    ...d,
    commits: r1.commits - r0.commits,
    renders: r1.renders - r0.renders,
    mounts: r1.mounts - r0.mounts,
    slowEvents: evDur.length,
    maxEvent: evDur.length ? Math.max(...evDur) : 0,
  }
}

/** Visible once the catalog (the landing view) has rendered its hero. */
const CATALOG_READY = 'text=All-Purpose Design System'

const VIEWS = [
  { id: 'chat', query: 'Chat Playground', ready: 'textarea[placeholder="Start typing a prompt..."]' },
  { id: 'stream', query: 'Stream Realtime', ready: 'main header >> text=Stream' },
  { id: 'build', query: 'Build Live', ready: 'main header >> text=Build' },
  { id: 'library', query: 'My Library', ready: 'main header >> text=My Library' },
  { id: 'catalog', query: 'Component Catalog', ready: CATALOG_READY },
]

async function gotoView(page, view) {
  await page.keyboard.press('Control+k')
  const input = page.locator('[role="dialog"] input').first()
  await input.waitFor({ state: 'visible', timeout: 10000 })
  await input.fill(view.query)
  // Wait for the list to filter down to the single match, then click it
  // (Enter can race the filter under CPU throttling).
  const options = page.locator('[role="dialog"] button', { hasText: view.query })
  await options.first().waitFor({ state: 'visible', timeout: 10000 })
  await page.waitForFunction(() => document.querySelectorAll('[role="dialog"] .overflow-y-auto button').length === 1, null, { timeout: 10000 })
  await options.first().click()
  await page.locator(view.ready).first().waitFor({ state: 'visible', timeout: 15000 })
}

async function newSession(browser, base, profileName, theme = 'dark') {
  const p = PROFILES[profileName]
  const context = await browser.newContext({
    viewport: p.viewport,
    deviceScaleFactor: p.deviceScaleFactor,
    isMobile: p.isMobile,
    hasTouch: p.hasTouch,
    userAgent: p.isMobile ? MOBILE_UA : undefined,
    reducedMotion: 'no-preference',
  })
  await routeRemote(context)
  await context.addInitScript(`try{localStorage.setItem('protocol-apds:theme', ${JSON.stringify(theme)})}catch{}`)
  await context.addInitScript(INIT)
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`))
  const bytes = { total: 0, byType: {} }
  page.on('requestfinished', async (req) => {
    try {
      const sizes = await req.sizes()
      const resp = await req.response()
      const body = sizes.responseBodySize || (await resp?.body())?.length || 0
      const t = req.resourceType()
      bytes.total += body
      bytes.byType[t] = (bytes.byType[t] ?? 0) + body
    } catch {}
  })
  const cdp = await context.newCDPSession(page)
  await cdp.send('Performance.enable', { timeDomain: 'threadTicks' })
  if (p.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu })
  return { context, page, cdp, errors, bytes, profile: p }
}

async function load(s, base) {
  const t0 = Date.now()
  await s.page.goto(base, { waitUntil: 'load' })
  await s.page.evaluate(() => document.fonts.ready)
  await s.page.locator(CATALOG_READY).first().waitFor()
  await sleep(1800) // first-visit entrance animations (900ms) + charts
  const wall = Date.now() - t0
  const perf = await s.page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0]
    const fcp = performance.getEntriesByName('first-contentful-paint')[0]
    const tbt = window.__perf.longTasks.reduce((n, [, d]) => n + Math.max(0, d - 50), 0)
    return { fcp: fcp?.startTime ?? 0, lcp: window.__perf.lcp, dcl: nav.domContentLoadedEventEnd, loadEvent: nav.loadEventEnd, tbt, longTasks: window.__perf.longTasks.length }
  })
  const m = await metrics(s.cdp)
  return { wall, ...perf, TaskDuration: m.TaskDuration * 1000, ScriptDuration: m.ScriptDuration * 1000, LayoutDuration: m.LayoutDuration * 1000 }
}

async function memSnapshot(cdp) {
  await gc(cdp)
  const m = await metrics(cdp)
  return {
    JSHeapUsedMB: m.JSHeapUsedSize / 1048576,
    JSHeapTotalMB: m.JSHeapTotalSize / 1048576,
    Nodes: m.Nodes,
    Documents: m.Documents,
    JSEventListeners: m.JSEventListeners,
  }
}

/** Scroll a catalog card into view (as a user would), then centre the target inside it. */
async function reveal(page, cardTitle, locator) {
  const card = page.locator('main section', { has: page.locator('h2', { hasText: cardTitle }) }).first()
  await card.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await locator.first().waitFor({ state: 'visible', timeout: 15000 })
  await locator.first().evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await sleep(500)
}

/* ------------------------------------------------------------------------ */
/* perf                                                                      */
/* ------------------------------------------------------------------------ */

async function perfSession(browser, base, profileName) {
  const s = await newSession(browser, base, profileName)
  const { page, cdp } = s
  const result = { profile: profileName }
  result.load = await load(s, base)
  result.bytes = { ...s.bytes, byType: { ...s.bytes.byType } }
  result.memLoad = await memSnapshot(cdp)

  const ix = {}
  const isMobile = s.profile.isMobile
  const only = (k) => !opts.only || opts.only.includes(k)

  // Interactions on the catalog (initial view)
  if (only('interactions')) {
    const main = page.locator('main')
    // Sidebar: desktop collapse/expand + sub-menu slide; mobile nav drawer + sub-menu slide
    if (!isMobile) {
      ix.sidebarCollapse = await measure(page, cdp, () => page.getByRole('button', { name: 'Toggle sidebar' }).click(), 450)
      ix.sidebarExpand = await measure(page, cdp, () => page.getByRole('button', { name: 'Toggle sidebar' }).click(), 450)
      ix.sidebarSubmenu = await measure(page, cdp, () => page.locator('nav[aria-label="Main"] button', { hasText: 'UI Catalog' }).click(), 600)
      ix.sidebarBack = await measure(page, cdp, () => page.locator('button', { hasText: 'UI Catalog' }).filter({ has: page.locator('text=arrow_back') }).first().click().catch(() => page.keyboard.press('Escape')), 600)
    } else {
      ix.navDrawerOpen = await measure(page, cdp, () => page.getByRole('button', { name: 'Open navigation' }).click(), 450)
      ix.sidebarSubmenu = await measure(page, cdp, () => page.locator('[role="dialog"] nav[aria-label="Main"] button', { hasText: 'UI Catalog' }).click(), 600)
      ix.navDrawerClose = await measure(page, cdp, () => page.keyboard.press('Escape'), 450)
    }

    // Theme mode cycle Dark → Hybrid → Light → Dark (whole-document restyle).
    // On mobile the switch lives in the nav drawer, opened outside the measurement.
    if (isMobile) {
      await page.getByRole('button', { name: 'Open navigation' }).click()
      await sleep(500)
    }
    const themeGroup = page.getByRole('radiogroup', { name: 'Theme mode' }).first()
    ix.themeSwitch = await measure(page, cdp, async () => {
      for (const name of ['Hybrid', 'Light', 'Dark']) {
        await themeGroup.getByRole('radio', { name }).click()
        await sleep(350)
      }
    }, 400)
    if (isMobile) {
      await page.keyboard.press('Escape')
      await sleep(500)
    }

    // Segmented control & tabs sliding pills
    const flash = main.getByRole('radio', { name: 'Flash' }).first()
    await reveal(page, 'Segmented Control & Badges', flash)
    ix.segmented = await measure(page, cdp, async () => {
      await flash.click()
      await sleep(260)
      await main.getByRole('radio', { name: 'Ultra' }).first().click()
      await sleep(260)
      await main.getByRole('radio', { name: 'Pro' }).first().click()
    }, 400)
    const tabPy = main.getByRole('tab', { name: 'Python' }).first()
    await reveal(page, 'Tabs & Accordion', tabPy)
    ix.tabs = await measure(page, cdp, async () => {
      await tabPy.click()
      await sleep(260)
      await main.getByRole('tab', { name: 'REST' }).first().click()
      await sleep(260)
      await main.getByRole('tab', { name: 'TypeScript' }).first().click()
    }, 400)

    // Chip group expand / collapse / remove / add
    const group = main.getByRole('group', { name: 'Active dashboard tags' })
    await reveal(page, 'Chip Group', group)
    ix.chips = await measure(page, cdp, async () => {
      await group.getByRole('button', { name: /^Show \d+ more$/ }).click()
      await sleep(450)
      await group.getByRole('button', { name: 'Show fewer' }).click()
      await sleep(350)
      await group.getByRole('button', { name: 'Remove Streaming' }).click()
      await sleep(350)
      await main.getByRole('button', { name: 'Add chip' }).click()
    }, 450)

    // Dialog / sheet / drawer transitions
    const dlgBtn = main.getByRole('button', { name: 'Open Settings Modal' })
    await reveal(page, 'Animated Settings Modal & Side Sheets', dlgBtn)
    ix.dialog = await measure(page, cdp, async () => {
      await dlgBtn.click()
      await sleep(400)
      await page.keyboard.press('Escape')
    }, 400)
    ix.sheet = await measure(page, cdp, async () => {
      await main.getByRole('button', { name: 'Right Sheet' }).click()
      await sleep(450)
      await page.keyboard.press('Escape')
    }, 450)
    const drawerBtn = main.getByRole('button', { name: 'Open bottom drawer' })
    await reveal(page, 'Bottom Drawer', drawerBtn)
    ix.drawer = await measure(page, cdp, async () => {
      await drawerBtn.click()
      await sleep(450)
      await page.keyboard.press('Escape')
    }, 450)

    // Scroll the whole catalog (touch gesture on mobile, wheel on desktop)
    const scroller = page.locator('main .overflow-y-auto').first()
    await scroller.evaluate((el) => el.scrollTo(0, 0))
    await sleep(400)
    const box = await scroller.boundingBox()
    ix.scrollCatalog = await measure(page, cdp, () =>
      cdp.send('Input.synthesizeScrollGesture', {
        x: Math.round(box.x + box.width / 2),
        y: Math.round(box.y + box.height / 2),
        yDistance: -6000,
        speed: 3000,
        gestureSourceType: isMobile ? 'touch' : 'mouse',
        repeatCount: 0,
      }),
    300)
    // Scroll the data table (vertical inside its own scroller)
    const table = main.locator('div.overflow-auto:has(> table)').first()
    {
      await reveal(page, 'Data Table', table)
      const tb = await table.boundingBox()
      ix.scrollTable = await measure(page, cdp, () =>
        cdp.send('Input.synthesizeScrollGesture', {
          x: Math.round(tb.x + tb.width / 2),
          y: Math.round(tb.y + Math.min(tb.height / 2, 120)),
          yDistance: -600,
          xDistance: isMobile ? -300 : 0,
          speed: 1500,
          gestureSourceType: isMobile ? 'touch' : 'mouse',
        }),
      300)
    }
  }

  // View population (first visit animates) + composer typing
  for (const v of VIEWS.slice(0, 4)) {
    ix[`view_${v.id}`] = await measure(page, cdp, () => gotoView(page, v), 1100)
    if (v.id === 'chat' && only('interactions')) {
      const ta = page.locator(v.ready)
      await ta.click()
      await sleep(300)
      ix.typing = await measure(page, cdp, () => ta.pressSequentially('Write a fast React streaming component that never thrashes layout', { delay: 25 }), 300)
      ix.typing.keystrokes = 65
      await ta.fill('')
    }
  }
  ix.view_catalog_revisit = await measure(page, cdp, () => gotoView(page, VIEWS[4]), 800)
  result.memAfterNav = await memSnapshot(cdp)

  // Leak check: cycle all views 5x
  for (let c = 0; c < 5; c++) for (const v of VIEWS) await gotoView(page, v)
  await sleep(500)
  result.memAfterCycles = await memSnapshot(cdp)
  result.interactions = ix
  result.errors = s.errors
  await s.context.close()
  return result
}

async function cmdPerf() {
  const browser = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] })
  const servers = await Promise.all(DISTS.map((d) => serve(d.dir)))
  const profiles = opts.profiles ?? Object.keys(PROFILES)
  const all = []
  for (let r = 0; r < opts.runs; r++) {
    for (const profile of profiles) {
      // Alternate order each run so neither side always goes first.
      const order = DISTS.map((d, i) => i)
      if (r % 2) order.reverse()
      for (const i of order) {
        const t = Date.now()
        let res
        for (let attempt = 0; ; attempt++) {
          try {
            res = await perfSession(browser, servers[i].url, profile)
            break
          } catch (e) {
            console.log(`run ${r} ${profile} ${DISTS[i].label} attempt ${attempt} failed: ${e.message.split('\n')[0]}`)
            for (const c of browser.contexts()) await c.close().catch(() => {})
            if (attempt >= 2) throw e
          }
        }
        res.dist = DISTS[i].label
        res.run = r
        all.push(res)
        console.log(`run ${r} ${profile} ${DISTS[i].label} ${((Date.now() - t) / 1000).toFixed(1)}s heap=${res.memLoad.JSHeapUsedMB.toFixed(1)}MB nodes=${res.memLoad.Nodes} errors=${res.errors.length}`)
        writeFileSync(join(OUT, 'perf-raw.json'), JSON.stringify(all, null, 1))
      }
    }
  }
  writeFileSync(join(OUT, 'perf-raw.json'), JSON.stringify(all, null, 1))
  writeFileSync(join(OUT, 'perf-summary.md'), summarize(all, profiles))
  console.log(readFileSync(join(OUT, 'perf-summary.md'), 'utf8'))
  servers.forEach((s) => s.server.close())
  await browser.close()
}

function summarize(all, profiles) {
  const fmt = (vals, digits = 1) => {
    const m = median(vals)
    return `${m.toFixed(digits)} (${Math.min(...vals).toFixed(digits)}–${Math.max(...vals).toFixed(digits)})`
  }
  const labels = DISTS.map((d) => d.label)
  let md = `# Benchmark summary\n\nmedian (min–max) over ${opts.runs} run(s) per side, alternating order.\n`
  for (const profile of profiles) {
    md += `\n## ${profile}\n\n| metric | ${labels.join(' | ')} |\n|---|${labels.map(() => '---').join('|')}|\n`
    const rows = (label, pick, digits) => {
      md += `| ${label} | ${labels
        .map((l) => {
          const vals = all.filter((r) => r.dist === l && r.profile === profile).map(pick).filter((v) => v !== undefined && !Number.isNaN(v))
          return vals.length ? fmt(vals, digits) : '—'
        })
        .join(' | ')} |\n`
    }
    rows('load: FCP ms', (r) => r.load.fcp, 0)
    rows('load: LCP ms', (r) => r.load.lcp, 0)
    rows('load: DOMContentLoaded ms', (r) => r.load.dcl, 0)
    rows('load: TBT ms', (r) => r.load.tbt, 0)
    rows('load: main-thread TaskDuration ms', (r) => r.load.TaskDuration, 0)
    rows('load: ScriptDuration ms', (r) => r.load.ScriptDuration, 0)
    rows('load: bytes transferred KB', (r) => r.bytes.total / 1024, 0)
    for (const [k, name] of [['memLoad', 'initial'], ['memAfterNav', 'after all views'], ['memAfterCycles', 'after 5 view cycles']]) {
      rows(`RAM ${name}: JSHeapUsed MB`, (r) => r[k].JSHeapUsedMB, 2)
      rows(`RAM ${name}: JSHeapTotal MB`, (r) => r[k].JSHeapTotalMB, 2)
      rows(`RAM ${name}: DOM Nodes`, (r) => r[k].Nodes, 0)
      rows(`RAM ${name}: Documents`, (r) => r[k].Documents, 0)
      rows(`RAM ${name}: JSEventListeners`, (r) => r[k].JSEventListeners, 0)
    }
    rows('leak: heap Δ cycles−nav MB', (r) => r.memAfterCycles.JSHeapUsedMB - r.memAfterNav.JSHeapUsedMB, 2)
    rows('leak: nodes Δ cycles−nav', (r) => r.memAfterCycles.Nodes - r.memAfterNav.Nodes, 0)
    rows('leak: listeners Δ cycles−nav', (r) => r.memAfterCycles.JSEventListeners - r.memAfterNav.JSEventListeners, 0)
    const ixKeys = [...new Set(all.filter((r) => r.profile === profile).flatMap((r) => Object.keys(r.interactions)))]
    for (const k of ixKeys) {
      const pick = (f) => (r) => r.interactions[k]?.[f]
      rows(`${k}: FPS`, pick('fps'), 1)
      rows(`${k}: dropped frames`, pick('dropped'), 0)
      rows(`${k}: max frame ms`, pick('maxFrame'), 0)
      rows(`${k}: LayoutCount`, pick('LayoutCount'), 0)
      rows(`${k}: RecalcStyleCount`, pick('RecalcStyleCount'), 0)
      rows(`${k}: TaskDuration ms`, pick('TaskDuration'), 0)
      rows(`${k}: component renders`, pick('renders'), 0)
      if (k === 'typing') rows('typing: slow (≥16ms) key events', pick('slowEvents'), 0)
    }
    rows('console/page errors', (r) => r.errors.length, 0)
  }
  return md
}

/* ------------------------------------------------------------------------ */
/* shots + compare                                                           */
/* ------------------------------------------------------------------------ */

const SHOTS = [
  { name: 'desktop-dark', profile: 'desktop', theme: 'dark' },
  { name: 'desktop-light', profile: 'desktop', theme: 'light' },
  { name: 'mobile-dark', profile: 'mobile', theme: 'dark' },
  { name: 'mobile-light', profile: 'mobile', theme: 'light' },
  { name: 'desktop-hybrid', profile: 'desktop', theme: 'hybrid' },
  { name: 'mobile-hybrid', profile: 'mobile', theme: 'hybrid' },
]

async function settleForShot(page) {
  await page.mouse.move(0, 0) // park the pointer so no hover state leaks into a shot
  await page.evaluate(() => document.fonts.ready)
  await page.waitForLoadState('networkidle').catch(() => {})
  await sleep(2200)
}

async function cmdShots() {
  const browser = await chromium.launch()
  for (const d of DISTS) {
    const { server, url } = await serve(d.dir)
    const dir = join(OUT, 'shots', d.label)
    mkdirSync(dir, { recursive: true })
    for (const shot of SHOTS.filter((x) => !opts.only || opts.only.includes(x.name))) {
      const s = await newSession(browser, url, shot.profile, shot.theme)
      const { page } = s
      await page.goto(url, { waitUntil: 'load' })
      await page.locator(CATALOG_READY).first().waitFor()
      await settleForShot(page)
      const snap = (n) => page.screenshot({ path: join(dir, `${shot.name}-${n}.png`), animations: 'disabled', caret: 'hide' })
      await snap('catalog-top')
      // Walk the catalog: scroll by one viewport at a time and capture each.
      const scroller = page.locator('main .overflow-y-auto').first()
      const step = await scroller.evaluate((el) => el.clientHeight)
      let i = 1
      // Re-read scrollHeight every step: deferred cards grow as they mount.
      for (let y = step; y < (await scroller.evaluate((el) => el.scrollHeight)) && i <= 40; y += step, i++) {
        await scroller.evaluate((el, y) => el.scrollTo(0, y), y)
        await sleep(900)
        // Scroll a second time: lazily mounted content above may have changed height.
        await scroller.evaluate((el, y) => el.scrollTo(0, y), y)
        await page.mouse.move(0, 0)
        await sleep(600)
        await snap(`catalog-${String(i).padStart(2, '0')}`)
      }
      for (const v of VIEWS.slice(0, 4)) {
        await gotoView(page, v)
        await settleForShot(page)
        await snap(v.id)
      }
      // Overlays
      await gotoView(page, VIEWS[0])
      await page.keyboard.press('Control+k')
      await page.mouse.move(0, 0)
      await sleep(600)
      await snap('command-palette')
      await page.keyboard.press('Escape')
      const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
      if (overflowX) console.log(`${d.label} ${shot.name} horizontal overflow!`)
      if (s.errors.length) console.log(`${d.label} ${shot.name} errors:`, s.errors)
      await s.context.close()
      console.log(`shots ${d.label} ${shot.name} done (errors=${s.errors.length}, overflowX=${overflowX})`)
    }
    server.close()
  }
  await browser.close()
}

async function cmdCompare() {
  const [a, b] = DISTS.length >= 2 ? DISTS.map((d) => d.label) : ['base', 'opt']
  const da = join(OUT, 'shots', a)
  const db = join(OUT, 'shots', b)
  const browser = await chromium.launch()
  const page = await browser.newPage()
  const rows = []
  const names = readdirSync(da).filter((f) => f.endsWith('.png'))
  for (const n of names) {
    if (!existsSync(join(db, n))) {
      rows.push({ n, missing: true })
      continue
    }
    const res = await page.evaluate(
      async ([x, y]) => {
        const img = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src })
        const [ia, ib] = await Promise.all([img(x), img(y)])
        if (ia.width !== ib.width || ia.height !== ib.height) return { sizeMismatch: true }
        const c = new OffscreenCanvas(ia.width, ia.height)
        const g = c.getContext('2d', { willReadFrequently: true })
        g.drawImage(ia, 0, 0)
        const pa = g.getImageData(0, 0, ia.width, ia.height).data
        g.clearRect(0, 0, ia.width, ia.height)
        g.drawImage(ib, 0, 0)
        const pb = g.getImageData(0, 0, ia.width, ia.height).data
        let diff = 0, maxDelta = 0
        const w = ia.width, h = ia.height
        const out = new ImageData(w, h)
        const box = [w, h, 0, 0]
        for (let i = 0; i < pa.length; i += 4) {
          const d = Math.max(Math.abs(pa[i] - pb[i]), Math.abs(pa[i + 1] - pb[i + 1]), Math.abs(pa[i + 2] - pb[i + 2]))
          if (d > 0) {
            diff++
            const p = i / 4, x = p % w, y = (p / w) | 0
            box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y)
          }
          if (d > maxDelta) maxDelta = d
          const v = pa[i] * 0.3
          out.data[i] = d ? 255 : v; out.data[i + 1] = d ? 0 : v; out.data[i + 2] = d ? 0 : v; out.data[i + 3] = 255
        }
        let png = null
        if (diff) {
          // base | opt | diff (red = changed pixel)
          const sc = new OffscreenCanvas(w * 3, h)
          const sg = sc.getContext('2d')
          sg.drawImage(ia, 0, 0); sg.drawImage(ib, w, 0); sg.putImageData(out, w * 2, 0)
          png = Array.from(new Uint8Array(await (await sc.convertToBlob({ type: 'image/png' })).arrayBuffer()))
        }
        return { diff, total: pa.length / 4, maxDelta, box, png }
      },
      [`data:image/png;base64,${readFileSync(join(da, n)).toString('base64')}`, `data:image/png;base64,${readFileSync(join(db, n)).toString('base64')}`]
    )
    if (res.png) {
      mkdirSync(join(OUT, 'shots', 'diff'), { recursive: true })
      writeFileSync(join(OUT, 'shots', 'diff', n), Buffer.from(res.png))
      delete res.png
    }
    rows.push({ n, ...res })
  }
  await browser.close()
  let md = `# Screenshot comparison ${a} vs ${b}\n\n| shot | differing px | % | max channel Δ | diff bbox (x0,y0,x1,y1) |\n|---|---|---|---|---|\n`
  for (const r of rows) {
    md += r.missing
      ? `| ${r.n} | missing in ${b} | | |\n`
      : r.sizeMismatch
        ? `| ${r.n} | size mismatch | | |\n`
        : `| ${r.n} | ${r.diff} | ${((r.diff / r.total) * 100).toFixed(4)} | ${r.maxDelta} | ${r.diff ? r.box.join(',') : ''} |\n`
  }
  writeFileSync(join(OUT, 'shots-compare.md'), md)
  console.log(md)
}

/* ------------------------------------------------------------------------ */
/* bundle                                                                    */
/* ------------------------------------------------------------------------ */

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

async function coverage(base) {
  const browser = await chromium.launch()
  const s = await newSession(browser, base, 'desktop')
  const { page, cdp } = s
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.startPreciseCoverage', { callCount: false, detailed: true })
  await cdp.send('Debugger.enable')
  await cdp.send('DOM.enable')
  await cdp.send('CSS.enable')
  await cdp.send('CSS.startRuleUsageTracking')
  const fontReqs = []
  page.on('requestfinished', (r) => r.resourceType() === 'font' && fontReqs.push(r.url().split('/').pop().slice(0, 60)))
  await page.goto(base, { waitUntil: 'load' })
  await page.locator(CATALOG_READY).first().waitFor()
  await settleForShot(page)
  const { result } = await cdp.send('Profiler.takePreciseCoverage')
  const { ruleUsage } = await cdp.send('CSS.stopRuleUsageTracking')
  let jsTotal = 0
  let jsUsed = 0
  for (const script of result) {
    if (!script.url.startsWith(base)) continue
    const { scriptSource } = await cdp.send('Debugger.getScriptSource', { scriptId: script.scriptId }).catch(() => ({ scriptSource: '' }))
    if (!scriptSource) continue
    const len = scriptSource.length
    // Byte-level: mark used ranges (outermost function covers all; nested count-0 ranges are unused).
    const used = new Uint8Array(len)
    for (const fn of script.functions)
      for (const r of fn.ranges) used.fill(r.count > 0 ? 1 : 0, r.startOffset, Math.min(r.endOffset, len))
    jsTotal += len
    jsUsed += used.reduce((n, v) => n + v, 0)
  }
  // CSS
  // Rule ranges nest (@layer/@media wrap rules), so mark used bytes per sheet instead of summing.
  const sheets = new Map()
  for (const u of ruleUsage) {
    const list = sheets.get(u.styleSheetId) ?? []
    if (u.used) list.push(u)
    sheets.set(u.styleSheetId, list)
  }
  let cssTotal = 0
  let cssUsed = 0
  for (const [id, used] of sheets) {
    const { text } = await cdp.send('CSS.getStyleSheetText', { styleSheetId: id }).catch(() => ({ text: '' }))
    const mark = new Uint8Array(text.length)
    for (const u of used) mark.fill(1, u.startOffset, Math.min(u.endOffset, text.length))
    cssTotal += text.length
    cssUsed += mark.reduce((n, v) => n + v, 0)
  }
  await s.context.close()
  await browser.close()
  return { jsTotal, jsUsed, cssTotal, cssUsed, fontReqs }
}

async function cmdBundle() {
  let md = '# Bundle report\n'
  const report = {}
  for (const d of DISTS) {
    const files = walk(d.dir)
    const html = readFileSync(join(d.dir, 'index.html'), 'utf8')
    const initial = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => m[1])
    const row = (f) => {
      const buf = readFileSync(f)
      return { file: relative(d.dir, f), raw: buf.length, gzip: gzipSync(buf, { level: 9 }).length, br: brotliCompressSync(buf).length }
    }
    const all = files.map(row)
    const sum = (xs, k) => xs.reduce((n, x) => n + x[k], 0)
    const init = all.filter((x) => initial.includes(x.file))
    const js = all.filter((x) => x.file.endsWith('.js'))
    const css = all.filter((x) => x.file.endsWith('.css'))
    const fonts = all.filter((x) => x.file.endsWith('.woff2'))
    const { server, url } = await serve(d.dir)
    // Runtime: bytes actually fetched on first load (desktop), by type.
    const browser = await chromium.launch()
    const s = await newSession(browser, url, 'desktop')
    await s.page.goto(url, { waitUntil: 'load' })
    await s.page.locator(CATALOG_READY).first().waitFor()
    await settleForShot(s.page)
    const fetched = { total: s.bytes.total, byType: { ...s.bytes.byType } }
    await s.context.close()
    await browser.close()
    const cov = await coverage(url)
    server.close()
    report[d.label] = { all, initial, fetched, cov }
    const kb = (n) => (n / 1024).toFixed(1)
    md += `\n## ${d.label}\n\n`
    md += `- dist total: ${kb(sum(all, 'raw'))} KB raw (${all.length} files)\n`
    md += `- JS total: ${kb(sum(js, 'raw'))} KB raw / ${kb(sum(js, 'gzip'))} KB gzip / ${kb(sum(js, 'br'))} KB brotli (${js.length} chunks)\n`
    md += `- CSS total: ${kb(sum(css, 'raw'))} KB raw / ${kb(sum(css, 'gzip'))} KB gzip\n`
    md += `- fonts in dist: ${kb(sum(fonts, 'raw'))} KB (${fonts.length} files)\n`
    md += `- initial (index.html-referenced) assets: ${kb(sum(init, 'raw'))} KB raw / ${kb(sum(init, 'gzip'))} KB gzip — ${init.map((x) => x.file).join(', ')}\n`
    md += `- fetched on first load (desktop, catalog view): ${kb(fetched.total)} KB — ${Object.entries(fetched.byType).map(([k, v]) => `${k} ${kb(v)} KB`).join(', ')}\n`
    md += `- JS executed on first load: ${kb(cov.jsUsed)} of ${kb(cov.jsTotal)} KB parsed (${((1 - cov.jsUsed / cov.jsTotal) * 100).toFixed(1)}% unused)\n`
    md += `- CSS rules used on first load: ${kb(cov.cssUsed)} of ${kb(cov.cssTotal)} KB (${((1 - cov.cssUsed / cov.cssTotal) * 100).toFixed(1)}% unused)\n`
    md += `- font files fetched: ${cov.fontReqs.join(', ')}\n`
    md += `\n| file | raw KB | gzip KB |\n|---|---|---|\n`
    for (const x of all.sort((a, b) => b.raw - a.raw)) md += `| ${x.file} | ${kb(x.raw)} | ${kb(x.gzip)} |\n`
  }
  writeFileSync(join(OUT, 'bundle.json'), JSON.stringify(report, null, 1))
  writeFileSync(join(OUT, 'bundle.md'), md)
  console.log(md)
}

/** Which components re-render while typing in the chat composer (use an unminified build for names). */
async function cmdProfileTyping() {
  const browser = await chromium.launch()
  for (const d of DISTS) {
    const { server, url } = await serve(d.dir)
    const s = await newSession(browser, url, opts.profiles?.[0] ?? 'desktop')
    await s.page.goto(url, { waitUntil: 'load' })
    await s.page.locator(CATALOG_READY).first().waitFor()
    await sleep(1500)
    await gotoView(s.page, VIEWS[0])
    await sleep(1200)
    const ta = s.page.locator(VIEWS[0].ready)
    await ta.click()
    await sleep(300)
    await s.page.evaluate(() => { window.__rstats.byName = {}; window.__rstats.renders = 0 })
    await ta.pressSequentially('hello world', { delay: 30 })
    await sleep(300)
    const st = await s.page.evaluate(() => window.__rstats)
    console.log(`\n## ${d.label}: ${st.renders} renders for 11 keystrokes (${(st.renders / 11).toFixed(1)}/key)`)
    for (const [n, c] of Object.entries(st.byName).sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(String(c).padStart(5), n)
    await s.context.close()
    server.close()
  }
  await browser.close()
}

/** Re-summarize a (possibly partial) perf-raw.json, keeping only complete runs. */
function cmdReport() {
  const raw = JSON.parse(readFileSync(join(OUT, 'perf-raw.json'), 'utf8'))
  const profiles = [...new Set(raw.map((r) => r.profile))]
  const perRun = Math.max(...raw.map((r) => r.run)) + 1
  const complete = [...Array(perRun).keys()].filter((run) => raw.filter((r) => r.run === run).length === profiles.length * DISTS.length)
  const all = raw.filter((r) => complete.includes(r.run))
  opts.runs = complete.length
  writeFileSync(join(OUT, 'perf-summary.md'), summarize(all, profiles))
  console.log(readFileSync(join(OUT, 'perf-summary.md'), 'utf8'))
}

const commands = { report: cmdReport, 'profile-typing': cmdProfileTyping, perf: cmdPerf, shots: cmdShots, compare: cmdCompare, bundle: cmdBundle }
await commands[cmd]()

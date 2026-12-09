# Nexo ERP · demo de K-Invoicing

Nexo es un ERP de demostración que emite facturas reales a través de la API REST de **K-Invoicing**, contra el piloto en el ambiente de certificación del SII (`https://kinvoicing-desa.kolossus.tech`). Es la demo de la presentación final.

> **Con Claude Code:** clona el repo, abre `claude` en la carpeta y dile *"ayúdame a levantar la demo de K-Invoicing"*. Sigue estos mismos pasos ([`CLAUDE.md`](CLAUDE.md)).

## Levantar la demo

Necesitas Node 20 o superior y una cuenta en el piloto de K-Invoicing.

1. **Instalar y correr:**
   ```bash
   git clone https://github.com/ayanoteaspoon/nexo-erp.git
   cd nexo-erp
   npm install
   npm run dev
   ```
   Abre la URL que muestra Vite (por defecto `http://localhost:5173`). Nexo **solo funciona local**: el piloto no permite CORS, así que el servidor de Vite hace de pasarela (`/api/ki-pasarela`).
2. **Crear tu clave de API:** entra al piloto, menú **Claves de API**, y crea una para la empresa *Kolossus Asesorías SpA* (empresa ID `1`). Copia la clave `kik_…`: se muestra una sola vez.
3. **Conectar Nexo:** en Nexo, menú **Facturación SII**, completa *API URL* (`https://kinvoicing-desa.kolossus.tech`), *API Key* (tu clave) y *Empresa ID* (`1`), y aprieta **Guardar y conectar**. El punto verde junto a *Facturación SII* indica que quedó conectado. La clave queda solo en el `localStorage` de tu navegador; no la subas al repo.
4. **Antes de cada ensayo:** en **Facturación SII**, aprieta **Reiniciar datos demo**. Vuelven las órdenes de venta por facturar y se genera una tanda nueva, para que la API no confunda la emisión con una anterior (idempotencia).

## El recorrido

Sigue el guion de la presentación (sección 5, Demo):

1. **Órdenes de venta → Por facturar.**
2. **NV-1105** (Transportes Pehuén): *Emitir factura → Verificar datos*. K-Invoicing la rechaza porque falta la dirección del receptor. Cierra con `Esc`.
3. **NV-1102** (Inmobiliaria Costa Serena): *Emitir factura → Verificar datos* (folio propuesto en verde) *→ Emitir factura*.
4. Un aviso queda esperando: la factura se firma en segundos y el SII la recibe más o menos un minuto después; el aviso se pone verde (*recibida por el SII*).
5. En **Facturas (DTE) → Ver DTE**, Nexo muestra el PDF real que generó K-Invoicing. En el piloto, la factura aparece arriba en *Documentos*.

**Ojo:** cada emisión es real. Gasta un folio de la empresa y se envía al SII de certificación. K-Invoicing además manda el correo al receptor: el de *Inmobiliaria Costa Serena* está en `src/erp/datos.ts`; cámbialo por el tuyo si quieres recibirlo en el ensayo.

## Si algo falla

| Síntoma | Qué revisar |
| --- | --- |
| *Sin conexión con K-Invoicing* al verificar | La clave o la URL en **Facturación SII**; que `npm run dev` siga corriendo. |
| `401` al conectar | La clave está mal copiada o fue revocada: crea otra. |
| La orden no vuelve a *Por facturar* | **Reiniciar datos demo**. |
| El aviso no se pone verde | Abre la factura en el piloto: si dice *Pendiente de conciliación*, el envío al SII quedó incierto y K-Invoicing no lo reenvía hasta conciliarlo contra el portal del SII. Emite otra orden para seguir. |

---

# Protocol APDS

**All-Purpose Design System**: a fast React + Vite + Tailwind CSS v4 + Radix UI component system, plus a reference workbench app built entirely from it.

**Live demo:** https://ayanot1.github.io/protocol-apds/

The goal is that building or recreating an app's frontend should only take *arranging* existing components: no new CSS and no one-off components. Today's look (graphite, signal yellow, terrain contours, HUD ornaments) is the **default skin**, not the system itself. Swappable themes and textures are on the [roadmap](#roadmap).

## Architecture

The code is split into three layers. Each layer may import only from the layers below it.

| Layer | Path | What lives there |
| --- | --- | --- |
| **Primitives** | `src/components/ui/` | Source-owned, accessible components (Radix / shadcn pattern), tokens in `src/index.css`. Knows nothing about any app. |
| **Patterns** | `src/components/patterns/` | Shared app-scale building blocks made from primitives: `ThemeProvider`, `Page`, `Sidebar`, brand marks. The demo's motion and choreography live here, so any arrangement of the parts gets them. |
| **App** | `src/App.tsx`, `src/components/*.tsx` | This workbench: what goes in the sidebar, which views exist, sample data. Pure arrangement. |

### Composition over configuration

Variations are built by composing JSX, never by toggling props or feeding config arrays (full rules in [`AGENTS.md`](AGENTS.md)):

```tsx
<Sidebar.Menu label="Main">
  <Sidebar.Item icon="folder_open" label="My Library" active={is('library')} onSelect={…}>
    {!is('library') && <NotifyDot />}
    <Sidebar.Chevron />
  </Sidebar.Item>
  <Sidebar.Separator />
  <Sidebar.Label>Recent</Sidebar.Label>
  …
</Sidebar.Menu>
```

- **No boolean props that switch subtrees.** A variation that drops a piece simply doesn't render it.
- **JSX over config arrays.** Toolbars, menus and footers are small parts (`Composer.Action`, `Sidebar.Item`), so reordering, separators and custom rows are just markup.
- **`{ state, actions, meta }` providers.** Where state lives (local, `localStorage`, server) is decided once at `<X.Provider>`; the same parts work with any backend. Lift the provider when UI outside the frame needs the state.

Reference implementations are `composer.tsx` and `file-upload.tsx` (primitives) and `patterns/sidebar.tsx` (pattern), with their arrangements in `src/components/catalog/composer-demo.tsx` and `src/components/AppSidebar.tsx`.

### Modals and state machines

- **One modal at a time, by construction.** Every modal claims a single modal layer (`ui/modal-layer.tsx`); opening one closes the current one first. The only allowed stack is a `ConfirmDialog` over a generic modal. Popovers, menus, selects, tooltips and hover cards work freely on top of any modal.
- **Swap the body only when moving forward** (sign-in → 2FA). A step the user expects to back out of (a confirm) opens over the modal instead.
- **Invalid states are unrepresentable.** Stateful components use discriminated unions where each state carries only its own data (`AuthFlow`, `UploadPhase`, `RangeDraft`, the hover card machine), pure reducers that ignore events that don't apply, and value types validated at the boundary (`parseEmail` → `Email`). Tests cover the transitions, not the markup.

## Patterns (`src/components/patterns/`)

| Pattern | Parts | What it gives you |
| --- | --- | --- |
| `app-shell.tsx` | `AppShell.Provider`, `Root`, `Rail`, `TopBar`, `DrawerTrigger`, `Drawer`, `Main`, `Inspector`, `InspectorClose`, `useAppShell`, `useAppShellActions` | The app frame as regions you arrange; leave out the ones an app doesn't need. Owns the responsive layout (drawer on phones, rail on tablets and desktops), the rail collapse (`Ctrl/Cmd + B`) and its choreography with the workspace sheet, and the inspector (docked on wide screens, a sheet otherwise). Views subscribe to the slice they read, so a collapse doesn't re-render them. |
| `theme.tsx` | `ThemeProvider`, `useTheme`, `useThemeActions`, `usePersistentTheme` | Applies mode, accent and density to `<html>` (classes, `data-*`, meta theme-color). Persistence is a hook you can swap. |
| `page.tsx` | `Page.Root`, `Header`, `Leading`, `Title`, `Actions`, `Body`, `Center`, `Stagger`, `useFirstVisit` | A workspace view: header with the signal underline, padded body regions, and first-visit fade and cascade. Insets double as the collapse/expand morph's padding bands. |
| `sidebar.tsx` | `Sidebar.Root`, `Body`, `Header`, `Brand`, `Close`, `Action`, `Menus`, `Menu`, `SubMenu`, `Item`, `SubItem`, `Back`, `Separator`, `Label`, `Badge`, `Count`, `Dot`, `Chevron`, `Footer`, `FooterDecor`, `ThemeSwitch`, `FooterLink`, `Profile`, `SidebarTrigger` | Rail and phone-drawer navigation. Built in: drill-down sub-menus with an interruptible slide, the active-item glide, the collapse/expand morph with scroll preservation, a scrollable nav with fade masks, and the footer deck animation. |
| `brand.tsx` | `BrandMark`, `NotifyDot` | Brand mark and the "new or updated" marker. |

## Primitives (`src/components/ui/`)

The app opens on the **UI Catalog**: every primitive with live demos, token swatches and copyable JSX. The sidebar badge counts the files in `src/components/ui/` at build time.

**Base components:** `button`, `segmented-control`, `badge`, `icon`, `input`, `textarea`, `switch`, `checkbox`, `radio-group`, `slider`, `select`, `dialog`, `sheet`, `popover`, `dropdown-menu`, `command` (`Ctrl/Cmd + K` palette), `tooltip`, `alert`, `toast`, `progress`, `skeleton`, `tabs`, `accordion`, `card`, `table`, `avatar`, `breadcrumb`, `separator`.

### App-scale components (Tier 1)

| Component | Built on | What it covers |
| --- | --- | --- |
| `composer.tsx` | React Context + Radix patterns | Composable chat/Teams/Slack/AI input bar (`Composer.Provider` with `{ state, actions, meta }`, `DropZone`, `Frame`, `Header`, `Attachments`, `Input`, `Footer`, `Actions`, `Action`, `FormatAction`, `CommonActions`, `CharCount`, `ShortcutHint`, `Submit`) |
| `file-upload.tsx` | React Context + Radix Slot + Field | Dropzone + progress list, status-only indicator, compact bar + chips, avatar picker; per-file `UploadPhase` and automatic blob-URL cleanup |
| `chip.tsx` | — | Animated `Chip`, `usePresence` enter/exit tracking, collapsible `ChipGroup` (`+M` overflow) |
| `data-table.tsx` | TanStack Table v9 | Sort, search, Shift-click range selection + bulk actions, column resize without re-renders, pinning (RTL-aware), visibility, inline editing, density-aware rows, pagination |
| `chart.tsx` · `charts.tsx` | Apache ECharts (canvas, lazy-loaded) | `LineChart`, `BarChart`, `DonutChart`, `Sparkline`, `KpiTile`, `ChartCard` (chart ⇄ table); LTTB sampling + zoom past 5k points |
| `combobox.tsx` | cmdk + Radix Popover | Searchable single/multi select with groups, descriptions, disabled options, chips |
| `date-picker.tsx` · `calendar.tsx` · `date-interval.tsx` · `time-range.tsx` | DayPicker v10 | Single date, range with presets, steppable dashboard intervals, recurring cadence, single-box time and number ranges |
| `field.tsx` · `form.tsx` | react-hook-form 7 + zod 4 | Label, required mark, helper and error text wired to any control; invalid submit focuses the first invalid field |
| `confirm-dialog.tsx` | Radix AlertDialog | Default and destructive confirms, Cancel focused first, async busy state; the one modal allowed over another |
| `auth-dialog.tsx` | Radix Dialog + Field + OtpInput | Sign in / register with SSO, password strength, and a 2FA step driven by the `AuthFlow` reducer |
| `drawer.tsx` | Radix Dialog | Mobile bottom drawer with grab handle, swipe-down dismissal and safe-area padding |
| `stepper.tsx` | React Context | Compound `Stepper` and chronological `Timeline` |
| `tree-view.tsx` | WAI-ARIA Tree | Keyboard-navigable hierarchy with custom icons and metadata |
| `number-input.tsx` · `otp-input.tsx` · `locale.tsx` | `Intl` + Field | Locale-formatted stepper, OTP / masked PIN with paste support, shared `LocaleProvider` |
| `color-picker.tsx` · `rating.tsx` · `copy-button.tsx` | Radix Popover + Field | HSV/Hex color picker, keyboard star rating, clipboard copy |
| `empty-state.tsx` · `pagination.tsx` | — | Framed empty screens; fixed-width page window with rows-per-page |

### Everyday app components (Tier 2)

| Component | Built on | What it covers |
| --- | --- | --- |
| `context-menu.tsx` · `menu-styles.ts` | Radix Context Menu | Right-click / long-press menu with labels, shortcuts, submenus, checkbox and radio items; shares its surface with `DropdownMenu` |
| `hover-card.tsx` | Radix Popover + state machine | Opens on whichever comes first: hover (mouse or hovering stylus such as the S Pen) or a press, which pins it. Touch is the press path of the same machine |
| `resizable.tsx` | react-resizable-panels v4 | Panel groups with px or % bounds, collapsible and nested panels, keyboard resize, layout persistence |
| `tag-input.tsx` | `Chip` + `usePresence` + Field | Enter / comma / Tab add, pasted lists split, Backspace twice removes, `normalize`, `validate`, `max` |
| `inbox.tsx` | React Context + Popover | Notification inbox with `{ state, actions, meta }`; `useLocalInbox` or any hook with the same shape for a server feed |
| `banner.tsx` | — | Page/app banner from parts (`Root`, `Icon`, `Content`, `Actions`, `Dismiss`) |
| `spinner.tsx` | — | Compositor-only busy glyph |

## Default skin: Signal

Three modes, switched from the sidebar footer:

| Mode | Look |
| --- | --- |
| **Dark** | Graphite surfaces, signal-yellow accent |
| **Hybrid** | Dark graphite chrome (sidebar, headers) around a light stone workspace |
| **Light** | Light stone canvas with white cards |

In every mode, depth comes from tonal surface steps rather than shadows: cards sit lighter than the canvas. Hierarchy, contrast and accessibility rules are written as tokens (`--surface-*`, `--primary`, `--control` / `--on-control`, `--primary-ink`), so a new skin can change the palette without touching any component. Rules the current skin follows:

- Yellow marks primary actions, selection and the active item, and nothing else. Functional screens stay under about 0.3% bright-yellow pixels.
- Checked controls and meters use the control pair (graphite + yellow mark on light, yellow + graphite mark on dark), so nothing ever sits yellow-on-yellow.
- Charts use `--chart-1…5`, validated for colorblind safety (worst adjacent ΔE ≥ 26.6 in both modes). The yellow/cyan/magenta signal stripe is a brand mark and is never used for data.
- **Density:** `data-density` on `<html>` sizes every control from tokens; on touch screens targets grow toward 44px and compact is ignored.

**Type:** `Manrope` for UI text, `Archivo` Expanded for titles and numbers, `JetBrains Mono` for code and labels, Material Symbols for icons. All are self-hosted.

**Textures:** procedural terrain contours (`scripts/generate-topo.mjs` → `src/assets/topo.svg`), the tri-color signal stripe and HUD ornaments (`<HudDecor />`). Like the palette, these belong to this skin.

## Responsive shell

| Width | Layout |
| --- | --- |
| < 640px | Top app bar + slide-in navigation drawer; Run settings as a sheet |
| 640–1199px | Collapsed icon rail (expandable); Run settings as an overlay sheet |
| ≥ 1200px | Full sidebar (`Ctrl/Cmd + B` collapses it) + docked Run settings |

Uses `100dvh` and safe-area insets. Every change is checked at 393px and 1440px in all three modes, with no console errors and no horizontal overflow.

## The reference workbench

An AI-studio-style app built from the layers above:

- **Chat:** system instructions, inline turn editing, rerun, a collapsible thinking section, attachments, a live token counter, and `Ctrl/Cmd + Enter` to run. Works offline with a simulated token stream, or paste a Gemini API key in **Get API key** (kept only in `localStorage`) to stream live responses.
- **Get code:** TypeScript, Python and cURL snippets that follow the current prompt and settings.
- **Stream**, **Build** (live HTML/CSS sandbox) and **My Library** (searchable presets with categories).
- **UI Catalog:** every primitive with live demos.

## Performance

The app is meant to stay fast on low-end desktops and phones (full budget in [`AGENTS.md`](AGENTS.md)):

- Views, dialogs and catalog demos are code-split with `lazyNamed()` and preloaded in idle time. Heavy libraries never load on the first-paint path.
- Catalog demos mount as they approach the viewport (`DeferredMount`).
- A keystroke re-renders only what changed; the chrome around the composer is memoized.
- Motion animates `transform` and `opacity` only.
- The icon font is a subset that holds only the glyphs `src/` uses.

## Development

```bash
npm install
npm run dev          # dev server
npm test             # state-machine and interaction tests (Vitest)
npm run build        # typecheck + production build
npm run preview      # serve the build
```

| Command | Purpose |
| --- | --- |
| `npm run icons:subset` | Rebuild the icon font after using a new icon name |
| `npm run icons:check` | Fail if an icon used in `src/` is missing from the subset |
| `npm run bench -- perf --dist a=<dir> --dist b=<dir>` | Headless Chromium suite: RAM, DOM, FPS, layout and render counts, load timings |
| `npm run bench -- shots …` / `compare` | Pixel diff across themes and viewports |
| `npm run bench -- bundle` | Payload, chunk sizes and first-load coverage |

Nexo is not deployed: run it locally with `npm run dev` (or `npm run build && npm run preview`). K-Invoicing does not allow CORS, so the browser's calls to the API go through the local server's pass-through (`/api/ki-pasarela`), using the URL and API key entered in **Facturación SII**.

## Roadmap

- **Theming (coming soon).** Skins beyond graphite and signal yellow. The token layer already separates roles from colors; the next step is making a full palette swap a supported, documented operation rather than a fork of `index.css`. The archived cobalt accent (`src/styles/archive/cobalt.css`) is the first test case.
- **Texturing (coming soon).** Terrain contours, the signal stripe and HUD ornaments become an optional, swappable texture layer, so a skin can bring its own surface treatment or none at all.
- **Patterns layer, continued.** `App.tsx` as pure arrangement, with a check that enforces the import boundaries between layers; more shell regions (a second rail for Discord-style apps, a bottom tab bar, floating panels).
- **Replica test.** Recreate an existing app's frontend using only arrangement of existing primitives and patterns, to prove the "no new CSS, no new components" goal.

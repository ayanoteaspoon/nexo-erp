import type * as React from 'react'
import type { CatalogCategory } from '@/data/navigation'
import type { ToastItem } from '@/components/ui/toast'
import { lazyNamed } from '@/lib/lazy'

export interface CatalogItemContext {
  notify: (toast: Omit<ToastItem, 'id'>) => void
}

export interface CatalogItem {
  id: string
  title: string
  category: CatalogCategory
  keywords: string
  file: string
  description: string
  wide?: boolean
  render: (ctx: CatalogItemContext) => React.ReactNode
}

/* Demo bodies are code-split per heavy dependency so one card never pulls unrelated libraries. */
const FieldDemo = lazyNamed(() => import('@/components/catalog/form-field-demo'), 'FieldDemo')
const ValidatedFormDemo = lazyNamed(() => import('@/components/catalog/form-validated-demo'), 'ValidatedFormDemo')
const ComboboxDemo = lazyNamed(() => import('@/components/catalog/form-combobox-demo'), 'ComboboxDemo')
const DatePickerDemo = lazyNamed(() => import('@/components/catalog/form-datepicker-demo'), 'DatePickerDemo')
const tableMisc = () => import('@/components/catalog/table-misc-demos')
const ConfirmDemo = lazyNamed(tableMisc, 'ConfirmDemo')
const EmptyStateDemo = lazyNamed(tableMisc, 'EmptyStateDemo')
const PaginationDemo = lazyNamed(tableMisc, 'PaginationDemo')
const InventoryTableDemo = lazyNamed(() => import('@/components/catalog/table-inventory-demo'), 'InventoryTableDemo')
const charts = () => import('@/components/catalog/chart-demos')
const KpiDemo = lazyNamed(charts, 'KpiDemo')
const LineDemo = lazyNamed(charts, 'LineDemo')
const AreaDemo = lazyNamed(charts, 'AreaDemo')
const StackedBarDemo = lazyNamed(charts, 'StackedBarDemo')
const DonutDemo = lazyNamed(charts, 'DonutDemo')
const BigDataDemo = lazyNamed(charts, 'BigDataDemo')
const ComposerCompositionDemo = lazyNamed(() => import('@/components/catalog/composer-demo'), 'ComposerCompositionDemo')
const FileUploadCatalogDemo = lazyNamed(() => import('@/components/catalog/file-upload-demo'), 'FileUploadCatalogDemo')

export const TIER1_ITEMS: CatalogItem[] = [
  {
    id: 'composer',
    title: 'Composable Input Bar (Teams / Slack)',
    category: 'Inputs & Forms',
    keywords: 'composer composition compound provider lifted state slack teams chat input dropzone thread edit forward',
    file: 'ui/composer.tsx',
    description:
      'Zero boolean mode props: build Channel, Thread, Edit, and Forward-modal composers from one compound primitive + decoupled { state, actions, meta } provider.',
    wide: true,
    render: (ctx) => <ComposerCompositionDemo {...ctx} />,
  },
  {
    id: 'file-upload',
    title: 'File Upload (All Flavors)',
    category: 'Inputs & Forms',
    keywords: 'file upload dropzone drag drop attachment picker avatar progress chips validation',
    file: 'ui/file-upload.tsx',
    description:
      'Composable file upload primitives: dropzone + progress list, status-only indicator (1 / N files selected), inline form bar + filename chips, and avatar picker — with partial-batch validation, a11y announcements, and auto preview cleanup.',
    wide: true,
    render: (ctx) => <FileUploadCatalogDemo {...ctx} />,
  },
  {
    id: 'field',
    title: 'Form Field',
    category: 'Inputs & Forms',
    keywords: 'form field label description error validation required hint',
    file: 'ui/field.tsx',
    description: 'Label, helper text and errors wired to the control for screen readers. Errors carry an icon, never color alone.',
    render: () => <FieldDemo />,
  },
  {
    id: 'validated-form',
    title: 'Validated Form',
    category: 'Inputs & Forms',
    keywords: 'form validation zod react-hook-form schema submit errors required',
    file: 'ui/form.tsx · ui/field.tsx',
    description: 'react-hook-form + zod 4: FormField wires each control to its Field. Validates a field once you leave it, then live. Try Save with it empty.',
    wide: true,
    render: (ctx) => <ValidatedFormDemo {...ctx} />,
  },
  {
    id: 'combobox',
    title: 'Combobox',
    category: 'Inputs & Forms',
    keywords: 'combobox autocomplete searchable select multi-select cmdk tags',
    file: 'ui/combobox.tsx',
    description: 'Searchable select on cmdk: groups, descriptions, disabled options, single or multi with chips.',
    render: () => <ComboboxDemo />,
  },
  {
    id: 'date-picker',
    title: 'Date & Range Picker',
    category: 'Inputs & Forms',
    keywords: 'date picker calendar range presets daypicker period',
    file: 'ui/date-picker.tsx · ui/calendar.tsx',
    description: 'DayPicker v10 in Signal styling. Range picker leads with presets; selected days use the control pair.',
    render: () => <DatePickerDemo />,
  },
  {
    id: 'data-table',
    title: 'Data Table',
    category: 'Data & Layout',
    keywords: 'data table grid tanstack sort filter search selection bulk resize pin column visibility inline edit pagination density erp',
    file: 'ui/data-table.tsx',
    description:
      'TanStack Table v9: sort, search, select + bulk actions (Shift-click selects a range), resize (drag header edge), pinned SKU/actions, column visibility, inline edit (double-click Item or Qty). Try Density in the sidebar.',
    wide: true,
    render: (ctx) => <InventoryTableDemo {...ctx} />,
  },
  {
    id: 'pagination',
    title: 'Pagination',
    category: 'Data & Layout',
    keywords: 'pagination pages paging rows per page',
    file: 'ui/pagination.tsx',
    description: 'Fixed-width page window, rows-per-page and a live range readout.',
    render: () => <PaginationDemo />,
  },
  {
    id: 'confirm-dialog',
    title: 'Confirm Dialog',
    category: 'Overlays & Modals',
    keywords: 'confirm alert dialog destructive delete approve async',
    file: 'ui/confirm-dialog.tsx',
    description: 'Radix AlertDialog. Cancel gets initial focus; async confirms show a busy state; destructive tone for irreversible actions.',
    render: (ctx) => <ConfirmDemo {...ctx} />,
  },
  {
    id: 'empty-state',
    title: 'Empty State',
    category: 'Feedback & Status',
    keywords: 'empty state zero no results nothing placeholder',
    file: 'ui/empty-state.tsx',
    description: 'What is missing, why, and the next step — inside the HUD bracket frame so every app’s empty screens match.',
    render: () => <EmptyStateDemo />,
  },
  {
    id: 'kpi-tiles',
    title: 'KPI Tiles',
    category: 'Charts',
    keywords: 'kpi stat tile metric number delta sparkline dashboard',
    file: 'ui/charts.tsx',
    description: 'Archivo display value, delta with icon + words (a rise can be bad: goodWhen="down"), sparkline trend.',
    wide: true,
    render: () => <KpiDemo />,
  },
  {
    id: 'line-chart',
    title: 'Line Chart',
    category: 'Charts',
    keywords: 'line chart time series multi series echarts legend tooltip',
    file: 'ui/charts.tsx',
    description: 'Endfield rarity order (gold › blue › green › purple › coral), crosshair tooltip, chart ⇄ table.',
    render: () => <LineDemo />,
  },
  {
    id: 'area-chart',
    title: 'Area Chart',
    category: 'Charts',
    keywords: 'area chart single series control color',
    file: 'ui/charts.tsx',
    description: 'One series uses the control color — yellow on dark, graphite on light — with a faint fill that never turns olive.',
    render: () => <AreaDemo />,
  },
  {
    id: 'bar-chart',
    title: 'Stacked Bar Chart',
    category: 'Charts',
    keywords: 'bar chart stacked grouped horizontal',
    file: 'ui/charts.tsx',
    description: 'Rounded data-end on the outer segment only, surface gaps between segments.',
    render: () => <StackedBarDemo />,
  },
  {
    id: 'donut-chart',
    title: 'Donut Chart',
    category: 'Charts',
    keywords: 'donut pie part whole share',
    file: 'ui/charts.tsx',
    description: 'Parts of a whole, total in the middle; at most four slices, then a gray “Other” (the neutral rarity).',
    render: () => <DonutDemo />,
  },
  {
    id: 'big-data-chart',
    title: 'Large Datasets',
    category: 'Charts',
    keywords: 'big data 100k 500k points performance lttb sampling zoom canvas',
    file: 'ui/charts.tsx',
    description: 'Series past 5k points switch to LTTB sampling, progressive canvas rendering and zoom automatically.',
    wide: true,
    render: () => <BigDataDemo />,
  },
]

import type { CatalogItem } from '@/components/catalog/tier1-items'
import { lazyNamed } from '@/lib/lazy'

const basic = () => import('@/components/catalog/builtin-basic-demos')
const forms = () => import('@/components/catalog/builtin-form-demos')
const overlays = () => import('@/components/catalog/builtin-overlay-demos')
const display = () => import('@/components/catalog/builtin-display-demos')

const ButtonsDemo = lazyNamed(basic, 'ButtonsDemo')
const SegmentedDemo = lazyNamed(basic, 'SegmentedDemo')
const ChipGroupDemo = lazyNamed(basic, 'ChipGroupDemo')
const InputsDemo = lazyNamed(basic, 'InputsDemo')
const SwitchCheckboxRadioDemo = lazyNamed(forms, 'SwitchCheckboxRadioDemo')
const SliderSelectDemo = lazyNamed(forms, 'SliderSelectDemo')
const DialogSheetDemo = lazyNamed(overlays, 'DialogSheetDemo')
const PopoverDropdownCommandDemo = lazyNamed(overlays, 'PopoverDropdownCommandDemo')
const AlertsToastsDemo = lazyNamed(display, 'AlertsToastsDemo')
const ProgressSkeletonDemo = lazyNamed(display, 'ProgressSkeletonDemo')
const TabsAccordionDemo = lazyNamed(display, 'TabsAccordionDemo')
const AvatarBreadcrumbCardDemo = lazyNamed(display, 'AvatarBreadcrumbCardDemo')
const TableDemo = lazyNamed(display, 'TableDemo')

export const BUILTIN_ITEMS: CatalogItem[] = [
  {
    id: 'buttons',
    title: 'Button',
    category: 'Buttons & Actions',
    keywords: 'button pill filled tonal ghost danger icon cta',
    file: 'ui/button.tsx',
    description: 'Confirm is signal yellow, cancel is a neutral white plate; tonal fills for everything else.',
    render: () => <ButtonsDemo />,
  },
  {
    id: 'segmented',
    title: 'Segmented Control & Badges',
    category: 'Buttons & Actions',
    keywords: 'segmented toggle group badge chip pill tag',
    file: 'ui/segmented-control.tsx · ui/badge.tsx',
    description: 'Material 3 pill segmented selector and removable tonal filter chips.',
    render: () => <SegmentedDemo />,
  },
  {
    id: 'chip-group',
    title: 'Chip Group',
    category: 'Buttons & Actions',
    keywords: 'chip group badge overflow collapse expand animated pill tag dashboard +n',
    file: 'ui/chip.tsx',
    description:
      'Animated chip & badge rows: shows the first N, collapses overflow into +M, cascades open on click, and offers ‹ to collapse again.',
    render: () => <ChipGroupDemo />,
  },
  {
    id: 'inputs',
    title: 'Input & Textarea',
    category: 'Inputs & Forms',
    keywords: 'input field search textarea form error',
    file: 'ui/input.tsx · ui/textarea.tsx',
    description: 'Filled tonal fields with quiet focus rings instead of hard outer borders.',
    render: () => <InputsDemo />,
  },
  {
    id: 'switch-checkbox-radio',
    title: 'Switch, Checkbox & Radio Group',
    category: 'Inputs & Forms',
    keywords: 'switch toggle checkbox radio form radix',
    file: 'ui/switch.tsx · ui/checkbox.tsx · ui/radio-group.tsx',
    description: 'Authentic M3 checkmark pill switches, 18px checkboxes, and tonal radio options.',
    render: () => <SwitchCheckboxRadioDemo />,
  },
  {
    id: 'slider-select',
    title: 'Slider & Select',
    category: 'Inputs & Forms',
    keywords: 'slider range select dropdown combobox temperature',
    file: 'ui/slider.tsx · ui/select.tsx',
    description: '4px active-track M3 slider with focus halo and animated tonal dropdown select.',
    render: () => <SliderSelectDemo />,
  },
  {
    id: 'dialog-sheet',
    title: 'Animated Settings Modal & Side Sheets',
    category: 'Overlays & Modals',
    keywords: 'dialog modal settings animation sheet drawer overlay',
    file: 'ui/dialog.tsx · ui/sheet.tsx',
    description: 'Emphasized-decelerate Material 3 enter/exit animations on modals and drawers.',
    render: () => <DialogSheetDemo />,
  },
  {
    id: 'popover-dropdown-command',
    title: 'Popover, Dropdown Menu, Command & Tooltip',
    category: 'Overlays & Modals',
    keywords: 'popover dropdown menu command palette tooltip shortcut',
    file: 'ui/popover.tsx · ui/dropdown-menu.tsx · ui/command.tsx · ui/tooltip.tsx',
    description: 'Fast animated floating surfaces built on Radix portals.',
    render: () => <PopoverDropdownCommandDemo />,
  },
  {
    id: 'alerts-toasts',
    title: 'Alert Banners & Toast Snackbars',
    category: 'Feedback & Status',
    keywords: 'alert banner callout toast snackbar notification',
    file: 'ui/alert.tsx · ui/toast.tsx',
    description: 'Tonal semantic callouts and animated bottom-right snackbars with undo actions.',
    render: () => <AlertsToastsDemo />,
  },
  {
    id: 'progress-skeleton',
    title: 'Progress & Skeleton',
    category: 'Feedback & Status',
    keywords: 'progress bar loader indeterminate skeleton shimmer',
    file: 'ui/progress.tsx · ui/skeleton.tsx',
    description: 'Slim M3 linear progress indicators and quiet tonal skeleton placeholders.',
    render: () => <ProgressSkeletonDemo />,
  },
  {
    id: 'tabs-accordion',
    title: 'Tabs & Accordion',
    category: 'Data & Layout',
    keywords: 'tabs pill accordion collapsible expand',
    file: 'ui/tabs.tsx · ui/accordion.tsx',
    description: 'Tonal pill tabs and smooth height-animated Radix accordions.',
    render: () => <TabsAccordionDemo />,
  },
  {
    id: 'avatar-breadcrumb-card',
    title: 'Avatar, Breadcrumb & Cards',
    category: 'Data & Layout',
    keywords: 'avatar breadcrumb card tonal elevated outlined',
    file: 'ui/avatar.tsx · ui/breadcrumb.tsx · ui/card.tsx',
    description: 'Tonal initial avatars, crisp navigation breadcrumbs, and M3 card surfaces.',
    render: () => <AvatarBreadcrumbCardDemo />,
  },
  {
    id: 'table',
    title: 'Table',
    category: 'Data & Layout',
    keywords: 'table grid data rows selection tabular',
    file: 'ui/table.tsx',
    description: 'Quiet horizontal dividers, tabular numerals, and row selection without spreadsheet clutter.',
    wide: true,
    render: () => <TableDemo />,
  },
]

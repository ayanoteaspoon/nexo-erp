import type { CatalogItem } from '@/components/catalog/tier1-items'
import { lazyNamed } from '@/lib/lazy'

/* Each heavy everyday demo sits in its own chunk so viewing one never pulls unrelated libraries (like DayPicker). */
const DateIntervalDemo = lazyNamed(() => import('@/components/catalog/everyday-date-interval-demo'), 'DateIntervalDemo')
const TimeRangeDemo = lazyNamed(() => import('@/components/catalog/everyday-time-range-demo'), 'TimeRangeDemo')
const NumberOtpLocaleDemo = lazyNamed(() => import('@/components/catalog/everyday-number-otp-demo'), 'NumberOtpLocaleDemo')
const ColorRatingCopyDemo = lazyNamed(() => import('@/components/catalog/everyday-color-rating-demo'), 'ColorRatingCopyDemo')
const AuthModalDemo = lazyNamed(() => import('@/components/catalog/everyday-auth-demo'), 'AuthModalDemo')
const BottomDrawerDemo = lazyNamed(() => import('@/components/catalog/everyday-drawer-demo'), 'BottomDrawerDemo')
const layoutDemos = () => import('@/components/catalog/everyday-layout-demos')
const StepperTimelineDemo = lazyNamed(layoutDemos, 'StepperTimelineDemo')
const TreeViewDemo = lazyNamed(layoutDemos, 'TreeViewDemo')
const menuDemos = () => import('@/components/catalog/everyday-menu-demos')
const ContextMenuDemo = lazyNamed(menuDemos, 'ContextMenuDemo')
const HoverCardDemo = lazyNamed(menuDemos, 'HoverCardDemo')
const feedbackDemos = () => import('@/components/catalog/everyday-feedback-demos')
const BannerSpinnerDemo = lazyNamed(feedbackDemos, 'BannerSpinnerDemo')
const InboxDemo = lazyNamed(feedbackDemos, 'InboxDemo')
const TagInputDemo = lazyNamed(() => import('@/components/catalog/everyday-tag-input-demo'), 'TagInputDemo')
const ResizableDemo = lazyNamed(() => import('@/components/catalog/everyday-resizable-demo'), 'ResizableDemo')

export const EVERYDAY_ITEMS: CatalogItem[] = [
  {
    id: 'date-interval',
    title: 'Date Intervals, Trips & Recurrence',
    category: 'Inputs & Forms',
    keywords: 'date interval trip outbound inbound off-days pto range calendar period step compare recurrence schedule',
    file: 'ui/date-interval.tsx',
    description:
      '2-day inline calendar span selector (Outbound → Inbound trips or Off-days/PTO with live hover preview), steppable dashboard intervals (‹ range ›), and recurring cadence builder.',
    wide: true,
    render: () => <DateIntervalDemo />,
  },
  {
    id: 'time-range',
    title: 'Single-Box Range Inputs (Time, Dates, Years, Days)',
    category: 'Inputs & Forms',
    keywords: 'time range hour hh mm selector shift schedule overnight weekday monday tuesday year 2024 2026 nov dec min max price box',
    file: 'ui/time-range.tsx',
    description:
      'One-box [start → end] selectors for any domain: HH:MM → HH:MM hours (overnight +1d), ordered discrete ranges (Nov 27 → Dec 04, 2024 → 2026, Mon → Tue with wrap), and freeform numeric bounds.',
    wide: true,
    render: () => <TimeRangeDemo />,
  },
  {
    id: 'number-otp-locale',
    title: 'Number Input, OTP & Locale',
    category: 'Inputs & Forms',
    keywords: 'number input stepper currency locale intl rtl otp pin verification code',
    file: 'ui/number-input.tsx · ui/otp-input.tsx · ui/locale.tsx',
    description:
      'Locale-formatted numeric stepper (Shift+Arrow ×10, bounds, prefix/suffix), 6-digit OTP / masked PIN with full paste support, and a shared LocaleProvider with RTL.',
    wide: true,
    render: (ctx) => <NumberOtpLocaleDemo {...ctx} />,
  },
  {
    id: 'color-rating-copy',
    title: 'Color Picker, Rating & Copy',
    category: 'Inputs & Forms',
    keywords: 'color picker hex hsv swatches rating stars copy clipboard button field',
    file: 'ui/color-picker.tsx · ui/rating.tsx · ui/copy-button.tsx',
    description:
      '2D saturation/value color picker with hue slider & Signal swatches, keyboard-accessible star rating, and one-click clipboard copy controls.',
    render: (ctx) => <ColorRatingCopyDemo {...ctx} />,
  },
  {
    id: 'auth-modal',
    title: 'Auth Modal (SSO & 2FA)',
    category: 'Overlays & Modals',
    keywords: 'auth login register modal sso google github facebook oauth 2fa password strength',
    file: 'ui/auth-dialog.tsx',
    description:
      'Sign in & Register dialog with Google, GitHub, and Facebook SSO buttons, password reveal, live strength meter, and an integrated alphanumeric 2FA verification step.',
    render: (ctx) => <AuthModalDemo {...ctx} />,
  },
  {
    id: 'drawer',
    title: 'Bottom Drawer',
    category: 'Overlays & Modals',
    keywords: 'drawer bottom sheet mobile swipe dismiss gesture modal',
    file: 'ui/drawer.tsx',
    description:
      'Mobile-first bottom drawer on Radix Dialog with drag-handle swipe-down dismissal and safe-area-inset-bottom padding.',
    render: (ctx) => <BottomDrawerDemo {...ctx} />,
  },
  {
    id: 'stepper-timeline',
    title: 'Stepper & Timeline',
    category: 'Data & Layout',
    keywords: 'stepper wizard steps timeline activity audit log history',
    file: 'ui/stepper.tsx',
    description:
      'Compound Stepper ({ state, actions, meta } provider for multi-step flows) paired with chronological Timeline items for audit and deploy feeds.',
    wide: true,
    render: (ctx) => <StepperTimelineDemo {...ctx} />,
  },
  {
    id: 'tree-view',
    title: 'Tree View',
    category: 'Data & Layout',
    keywords: 'tree view hierarchy folder files keyboard aria outline',
    file: 'ui/tree-view.tsx',
    description:
      'WAI-ARIA keyboard-navigable TreeView (ArrowUp/Down move, Right expands, Left collapses/jumps to parent, Home/End).',
    render: () => <TreeViewDemo />,
  },
  {
    id: 'tag-input',
    title: 'Tag Input',
    category: 'Inputs & Forms',
    keywords: 'tag input tags labels chips free text email list paste token multi value',
    file: 'ui/tag-input.tsx',
    description:
      'Free-text tags in one field: Enter, comma or Tab adds, pasting a list adds each entry, Backspace twice removes the last. Dedupes, normalises and validates before a tag lands.',
    wide: true,
    render: (ctx) => <TagInputDemo {...ctx} />,
  },
  {
    id: 'context-menu',
    title: 'Context Menu',
    category: 'Overlays & Modals',
    keywords: 'context menu right click long press submenu shortcut checkbox destructive actions row',
    file: 'ui/context-menu.tsx · ui/menu-styles.ts',
    description:
      'Right-click (long-press on touch) menu with labels, shortcuts, submenus, checkbox items and destructive rows. Shares its surface and rows with DropdownMenu.',
    render: (ctx) => <ContextMenuDemo {...ctx} />,
  },
  {
    id: 'hover-card',
    title: 'Hover Card',
    category: 'Overlays & Modals',
    keywords: 'hover card preview mention profile popover link record id',
    file: 'ui/hover-card.tsx',
    description:
      'Rich preview for mentions, links and record IDs. Opens on whichever comes first, hover or press (click, tap, Enter); a press pins it open. Touch is just the press path, so mobile needs no special case.',
    render: () => <HoverCardDemo />,
  },
  {
    id: 'banner-spinner',
    title: 'Banner & Spinner',
    category: 'Feedback & Status',
    keywords: 'banner announcement maintenance trial offline dismiss spinner loading busy progress activity',
    file: 'ui/banner.tsx · ui/spinner.tsx',
    description:
      'Composable page/app Banner (Icon, Content, Actions, Dismiss: include only what the message needs) and a compositor-only Spinner for busy buttons and inline loading.',
    wide: true,
    render: (ctx) => <BannerSpinnerDemo {...ctx} />,
  },
  {
    id: 'inbox',
    title: 'Notification Inbox',
    category: 'Feedback & Status',
    keywords: 'notification inbox bell unread badge mark read all dismiss feed popover center',
    file: 'ui/inbox.tsx',
    description:
      'Inbox.Provider ({ state, actions, meta }) with a bell Trigger, unread badge, All/Unread filter, grouped list, mark read/unread, dismiss and empty state. One provider can feed a popover and an inline panel at once.',
    wide: true,
    render: (ctx) => <InboxDemo {...ctx} />,
  },
  {
    id: 'resizable',
    title: 'Resizable Split Panes',
    category: 'Data & Layout',
    keywords: 'resizable split pane panel divider drag collapse layout editor ide',
    file: 'ui/resizable.tsx',
    description:
      'Split panes on react-resizable-panels: px or % bounds, collapsible panels, nested groups, keyboard resize, double-click reset and optional saved layouts.',
    wide: true,
    render: () => <ResizableDemo />,
  },
]

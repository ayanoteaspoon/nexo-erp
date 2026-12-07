import { memo } from 'react'
import { Sidebar } from '@/components/patterns/sidebar'
import { BrandMark, NotifyDot } from '@/components/patterns/brand'
import { HudRailDecor } from '@/components/HudRailDecor'
import { ProfileAvatar } from '@/components/ProfileAvatar'
import { Icon } from '@/components/ui/icon'
import {
  CATALOG_SUBNAV,
  LIBRARY_CATEGORY_COUNTS,
  LIBRARY_SUBNAV,
  RECENT_PROMPTS,
  UI_COMPONENT_COUNT,
  type CatalogCategory,
  type LibraryCategory,
} from '@/data/navigation'
import { PROFILE } from '@/data/profile'
import type { NavSection } from '@/types/studio'

/*
 * This app's sidebar, arranged from Sidebar parts. The rail (desktop/tablet) and
 * the phone drawer share the groups below and differ only in their root and header.
 */

export interface AppSidebarNav {
  /** Section the main menu highlights (updates instantly, before the view swaps). */
  activeSection: NavSection
  onSelectSection: (section: NavSection) => void
  openMenu: NavSection | null
  onCloseMenu: () => void
  catalogCategory: CatalogCategory
  onSelectCatalogCategory: (category: CatalogCategory) => void
  libraryCategory: LibraryCategory
  onSelectLibraryCategory: (category: LibraryCategory) => void
  hasApiKey: boolean
  onOpenApiKeys: () => void
}

function AppSidebarBrand({ onSelect }: { onSelect: () => void }) {
  return (
    <Sidebar.Brand label="Protocol APDS — Go to Chat" mark={<BrandMark className="h-5 w-5 shrink-0 text-primary-ink" />} onSelect={onSelect}>
      Protocol<Sidebar.BrandMuted>/</Sidebar.BrandMuted>APDS
    </Sidebar.Brand>
  )
}

export function AppSidebarMenus({
  activeSection,
  onSelectSection,
  openMenu,
  onCloseMenu,
  catalogCategory,
  onSelectCatalogCategory,
  libraryCategory,
  onSelectLibraryCategory,
  hasApiKey,
  onOpenApiKeys,
}: AppSidebarNav) {
  const is = (section: NavSection) => activeSection === section
  return (
    <Sidebar.Menus openMenu={openMenu}>
      <Sidebar.Menu label="Main">
        <Sidebar.Item icon="widgets" label="UI Catalog" active={is('catalog')} onSelect={() => onSelectSection('catalog')}>
          <Sidebar.Badge>{UI_COMPONENT_COUNT}</Sidebar.Badge>
          <Sidebar.Chevron />
        </Sidebar.Item>
        <Sidebar.Item icon="chat_bubble_outline" label="Chat" active={is('chat')} onSelect={() => onSelectSection('chat')} />
        <Sidebar.Item icon="graphic_eq" label="Stream" active={is('stream')} onSelect={() => onSelectSection('stream')}>
          <Sidebar.Badge>Live</Sidebar.Badge>
        </Sidebar.Item>
        <Sidebar.Item icon="deployed_code" label="Build" active={is('build')} onSelect={() => onSelectSection('build')} />
        <Sidebar.Item icon="folder_open" label="My Library" active={is('library')} onSelect={() => onSelectSection('library')}>
          {!is('library') && <NotifyDot />}
          <Sidebar.Chevron />
        </Sidebar.Item>

        <Sidebar.Separator />

        <Sidebar.Item
          icon={<Icon name="key" size={19} className={hasApiKey ? 'text-tertiary' : undefined} />}
          label="Get API key"
          tooltip={hasApiKey ? 'API key connected' : 'Get / set API key'}
          onSelect={onOpenApiKeys}
        >
          {hasApiKey && <Sidebar.Dot label="Live API enabled" />}
        </Sidebar.Item>

        <Sidebar.Label>Recent</Sidebar.Label>
        {RECENT_PROMPTS.map((prompt) => (
          <Sidebar.Item key={prompt.id} icon="history" size="sm" label={prompt.title} onSelect={() => onSelectSection('chat')} />
        ))}
      </Sidebar.Menu>

      <Sidebar.SubMenu id="catalog" label="UI Catalog">
        <Sidebar.Back onSelect={onCloseMenu}>UI Catalog</Sidebar.Back>
        <Sidebar.Label>Browse</Sidebar.Label>
        {CATALOG_SUBNAV.map((item) => (
          <Sidebar.SubItem
            key={item.id}
            icon={item.icon}
            label={item.label}
            active={catalogCategory === item.id}
            onSelect={() => onSelectCatalogCategory(item.id)}
          />
        ))}
      </Sidebar.SubMenu>

      <Sidebar.SubMenu id="library" label="My Library">
        <Sidebar.Back onSelect={onCloseMenu}>My Library</Sidebar.Back>
        <Sidebar.Label>Browse</Sidebar.Label>
        {LIBRARY_SUBNAV.map((item) => (
          <Sidebar.SubItem
            key={item.id}
            icon={item.icon}
            label={item.label}
            active={libraryCategory === item.id}
            onSelect={() => onSelectLibraryCategory(item.id)}
          >
            <Sidebar.Count>{LIBRARY_CATEGORY_COUNTS[item.id]}</Sidebar.Count>
          </Sidebar.SubItem>
        ))}
      </Sidebar.SubMenu>
    </Sidebar.Menus>
  )
}

export function AppSidebarFooter({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <Sidebar.Footer>
      <Sidebar.FooterDecor>
        <HudRailDecor className="mx-2 mb-1.5 mt-1 h-[52px] w-[184px] text-on-surface-muted/50" />
      </Sidebar.FooterDecor>
      <Sidebar.ThemeSwitch />
      <Sidebar.FooterLink href="https://github.com/AyanoT1/protocol-apds" icon="code" flipId="github-icon" tooltip="View source on GitHub">
        GitHub repo
      </Sidebar.FooterLink>
      <Sidebar.Profile
        name={PROFILE.name}
        role={PROFILE.role}
        avatar={(size) => <ProfileAvatar size={size} />}
        onOpenSettings={onOpenSettings}
      />
    </Sidebar.Footer>
  )
}

export interface AppSidebarProps extends AppSidebarNav {
  onNewPrompt: () => void
  onOpenSettings: () => void
}

/** Desktop/tablet rail. Memoized: the workbench re-renders on every keystroke; the rail has nothing to update. */
export const AppSidebar = memo(function AppSidebar({ onNewPrompt, onOpenSettings, ...nav }: AppSidebarProps) {
  return (
    <Sidebar.Root>
      <Sidebar.Body>
        <Sidebar.Header>
          <AppSidebarBrand onSelect={() => nav.onSelectSection('chat')} />
        </Sidebar.Header>
        <Sidebar.Action icon="add" tooltip="Create new prompt" onSelect={onNewPrompt}>
          Create prompt
        </Sidebar.Action>
        <AppSidebarMenus {...nav} />
      </Sidebar.Body>
      <AppSidebarFooter onOpenSettings={onOpenSettings} />
    </Sidebar.Root>
  )
})

/** Phone navigation drawer content: same groups, full width, with a close button. */
export function AppSidebarDrawer({ onNewPrompt, onOpenSettings, ...nav }: AppSidebarProps) {
  return (
    <Sidebar.Root variant="drawer">
      <Sidebar.Body>
        <Sidebar.Header>
          <AppSidebarBrand onSelect={() => nav.onSelectSection('chat')} />
          <Sidebar.Close />
        </Sidebar.Header>
        <Sidebar.Action icon="add" tooltip="Create new prompt" onSelect={onNewPrompt}>
          Create prompt
        </Sidebar.Action>
        <AppSidebarMenus {...nav} />
      </Sidebar.Body>
      <AppSidebarFooter onOpenSettings={onOpenSettings} />
    </Sidebar.Root>
  )
}

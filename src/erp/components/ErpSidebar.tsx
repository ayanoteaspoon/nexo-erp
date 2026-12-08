import { memo } from 'react'
import { Sidebar } from '@/components/patterns/sidebar'
import { Icon } from '@/components/ui/icon'

export type ErpSection = 'panel' | 'pedidos' | 'facturas' | 'clientes' | 'catalogo' | 'configuracion'

export interface ErpSidebarProps {
  activeSection: ErpSection
  onSelectSection: (section: ErpSection) => void
  pendientesFacturar: number
  clientesIncompletos: number
  modoDte: 'local' | 'piloto'
  pilotoConectado: boolean
  onNuevaFacturaRapida: () => void
}

function ErpBrandMark() {
  return (
    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary text-[12px] font-bold text-on-primary">
      N
    </span>
  )
}

function ErpAvatar({ size }: { size: number }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-primary-container text-[11px] font-semibold text-on-primary-container"
    >
      CR
    </span>
  )
}

function ErpMenus({
  activeSection,
  onSelectSection,
  pendientesFacturar,
  clientesIncompletos,
  modoDte,
  pilotoConectado,
}: Omit<ErpSidebarProps, 'onNuevaFacturaRapida'>) {
  const is = (s: ErpSection) => activeSection === s
  return (
    <Sidebar.Menus openMenu={null}>
      <Sidebar.Menu label="Navegación principal">
        <Sidebar.Label>Comercial</Sidebar.Label>
        <Sidebar.Item icon="dashboard" label="Panel" active={is('panel')} onSelect={() => onSelectSection('panel')} />
        <Sidebar.Item
          icon="summarize"
          label="Órdenes de venta"
          active={is('pedidos')}
          onSelect={() => onSelectSection('pedidos')}
        >
          {pendientesFacturar > 0 && <Sidebar.Badge>{pendientesFacturar}</Sidebar.Badge>}
        </Sidebar.Item>
        <Sidebar.Item
          icon="description"
          label="Facturas (DTE)"
          active={is('facturas')}
          onSelect={() => onSelectSection('facturas')}
        />

        <Sidebar.Separator />
        <Sidebar.Label>Maestros</Sidebar.Label>
        <Sidebar.Item
          icon="group"
          label="Clientes"
          active={is('clientes')}
          onSelect={() => onSelectSection('clientes')}
        >
          {clientesIncompletos > 0 && <Sidebar.Badge>{clientesIncompletos}</Sidebar.Badge>}
        </Sidebar.Item>
        <Sidebar.Item
          icon="inventory_2"
          label="Catálogo"
          active={is('catalogo')}
          onSelect={() => onSelectSection('catalogo')}
        />

        <Sidebar.Separator />
        <Sidebar.Label>Sistema</Sidebar.Label>
        <Sidebar.Item
          icon={
            <Icon
              name="settings"
              size={19}
              className={modoDte === 'piloto' && pilotoConectado ? 'text-tertiary' : undefined}
            />
          }
          label="Facturación SII"
          active={is('configuracion')}
          onSelect={() => onSelectSection('configuracion')}
        >
          <Sidebar.Dot label={modoDte === 'piloto' && pilotoConectado ? 'Conectado al piloto SII' : 'Motor DTE activo'} />
        </Sidebar.Item>
      </Sidebar.Menu>
    </Sidebar.Menus>
  )
}

function ErpFooter({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <Sidebar.Footer>
      <Sidebar.ThemeSwitch />
      <Sidebar.Profile
        name="Camila Rojas"
        role="Administración y finanzas"
        avatar={(size) => <ErpAvatar size={size} />}
        onOpenSettings={onOpenSettings}
      />
    </Sidebar.Footer>
  )
}

export const ErpSidebar = memo(function ErpSidebar(props: ErpSidebarProps) {
  return (
    <Sidebar.Root>
      <Sidebar.Body>
        <Sidebar.Header>
          <Sidebar.Brand
            label="Nexo ERP — Panel"
            mark={<ErpBrandMark />}
            onSelect={() => props.onSelectSection('panel')}
          >
            Nexo<Sidebar.BrandMuted> ERP</Sidebar.BrandMuted>
          </Sidebar.Brand>
        </Sidebar.Header>
        <Sidebar.Action icon="summarize" tooltip="Facturar pendientes" onSelect={props.onNuevaFacturaRapida}>
          Facturar pendientes
        </Sidebar.Action>
        <ErpMenus {...props} />
      </Sidebar.Body>
      <ErpFooter onOpenSettings={() => props.onSelectSection('configuracion')} />
    </Sidebar.Root>
  )
})

export const ErpSidebarDrawer = memo(function ErpSidebarDrawer(props: ErpSidebarProps) {
  return (
    <Sidebar.Root variant="drawer">
      <Sidebar.Body>
        <Sidebar.Header>
          <Sidebar.Brand
            label="Nexo ERP — Panel"
            mark={<ErpBrandMark />}
            onSelect={() => props.onSelectSection('panel')}
          >
            Nexo<Sidebar.BrandMuted> ERP</Sidebar.BrandMuted>
          </Sidebar.Brand>
          <Sidebar.Close />
        </Sidebar.Header>
        <Sidebar.Action icon="summarize" tooltip="Facturar pendientes" onSelect={props.onNuevaFacturaRapida}>
          Facturar pendientes
        </Sidebar.Action>
        <ErpMenus {...props} />
      </Sidebar.Body>
      <ErpFooter onOpenSettings={() => props.onSelectSection('configuracion')} />
    </Sidebar.Root>
  )
})

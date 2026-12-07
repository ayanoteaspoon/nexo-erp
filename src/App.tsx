import { useCallback, useMemo, useState } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ToastViewport, type ToastItem } from '@/components/ui/toast'
import { AppShell, useAppShellActions } from '@/components/patterns/app-shell'
import { Page, useFirstVisit } from '@/components/patterns/page'
import { ThemeProvider, usePersistentTheme } from '@/components/patterns/theme'
import { ErpProvider, useErp } from '@/erp/store'
import { ErpSidebar, ErpSidebarDrawer, type ErpSection } from '@/erp/components/ErpSidebar'
import { EmitirDialog } from '@/erp/components/EmitirDialog'
import { FacturaInspector } from '@/erp/components/FacturaInspector'
import { PanelView } from '@/erp/views/PanelView'
import { PedidosView } from '@/erp/views/PedidosView'
import { FacturasView } from '@/erp/views/FacturasView'
import { ClientesView } from '@/erp/views/ClientesView'
import { CatalogoView } from '@/erp/views/CatalogoView'
import { ConfiguracionView } from '@/erp/views/ConfiguracionView'
import type { Pedido } from '@/erp/datos'

export default function App() {
  const theme = usePersistentTheme({
    prefix: 'john-erp-v2',
    defaults: { theme: 'light', accent: 'signal', density: 'comfortable' },
  })
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const notify = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4200)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return (
    <ThemeProvider state={theme.state} actions={theme.actions}>
      <AppShell.Provider>
        <ErpProvider onNotify={notify}>
          <ErpShell notify={notify} toasts={toasts} onDismissToast={dismissToast} />
        </ErpProvider>
      </AppShell.Provider>
    </ThemeProvider>
  )
}

function ErpShell({
  notify,
  toasts,
  onDismissToast,
}: {
  notify: (toast: Omit<ToastItem, 'id'>) => void
  toasts: ToastItem[]
  onDismissToast: (id: string) => void
}) {
  const { closeDrawer, setInspectorOpen } = useAppShellActions()
  const { pedidos, clientes, facturas, modoDte, estadoPiloto } = useErp()

  const [section, setSection] = useState<ErpSection>('panel')
  const isFirstVisit = useFirstVisit(section)
  const [pedidosAEmitir, setPedidosAEmitir] = useState<Pedido[]>([])
  const [emitirOpen, setEmitirOpen] = useState(false)
  const [facturaActivaId, setFacturaActivaId] = useState<string | null>(null)

  const pendientesFacturar = useMemo(
    () => pedidos.filter((p) => p.estado === 'por_facturar').length,
    [pedidos]
  )
  const clientesIncompletos = useMemo(
    () => clientes.filter((c) => !c.direccion.trim()).length,
    [clientes]
  )
  const facturaActiva = useMemo(
    () => (facturaActivaId ? facturas.find((f) => f.id === facturaActivaId) ?? null : null),
    [facturaActivaId, facturas]
  )

  const navigate = useCallback(
    (next: ErpSection) => {
      setSection(next)
      closeDrawer()
    },
    [closeDrawer]
  )

  const abrirEmision = useCallback((lista: Pedido[]) => {
    if (lista.length === 0) return
    setPedidosAEmitir(lista)
    setEmitirOpen(true)
  }, [])

  const abrirFactura = useCallback(
    (facturaId: string) => {
      setFacturaActivaId(facturaId)
      setInspectorOpen(true)
    },
    [setInspectorOpen]
  )

  const handleEmitido = useCallback(
    (ids: string[]) => {
      notify({
        title: ids.length === 1 ? 'Factura en proceso de emisión' : `${ids.length} facturas en proceso de emisión`,
        description: 'Siguiendo timbraje y respuesta del SII en vivo.',
      })
      if (ids[0]) {
        setSection('facturas')
        abrirFactura(ids[0])
      }
    },
    [abrirFactura, notify]
  )

  const sidebarProps = {
    activeSection: section,
    onSelectSection: navigate,
    pendientesFacturar,
    clientesIncompletos,
    modoDte,
    pilotoConectado: estadoPiloto.conectado,
    onNuevaFacturaRapida: () => navigate('pedidos'),
  }

  return (
    <TooltipProvider>
      <AppShell.Root>
        <AppShell.Rail>
          <ErpSidebar {...sidebarProps} />
        </AppShell.Rail>

        <AppShell.Drawer>
          <ErpSidebarDrawer {...sidebarProps} />
        </AppShell.Drawer>

        <AppShell.TopBar>
          <AppShell.DrawerTrigger />
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary text-[12px] font-bold text-on-primary">
              N
            </span>
            <span className="truncate text-[14px] font-semibold text-on-surface">Nexo ERP</span>
          </span>
        </AppShell.TopBar>

        <AppShell.Main>
          <Page.Root key={section} animateIn={isFirstVisit}>
            {section === 'panel' && (
              <PanelView
                onIrAPedidos={() => navigate('pedidos')}
                onFacturarPedido={(id) => {
                  const p = pedidos.find((x) => x.id === id)
                  if (p) abrirEmision([p])
                }}
              />
            )}
            {section === 'pedidos' && (
              <PedidosView
                onFacturarSeleccion={abrirEmision}
                onVerFactura={abrirFactura}
              />
            )}
            {section === 'facturas' && <FacturasView onSelectFactura={abrirFactura} />}
            {section === 'clientes' && <ClientesView onNotify={notify} />}
            {section === 'catalogo' && <CatalogoView />}
            {section === 'configuracion' && <ConfiguracionView />}
          </Page.Root>
        </AppShell.Main>

        {facturaActiva && (
          <AppShell.Inspector label="Detalle de factura">
            <FacturaInspector factura={facturaActiva} />
          </AppShell.Inspector>
        )}

        <EmitirDialog
          open={emitirOpen}
          onOpenChange={setEmitirOpen}
          pedidos={pedidosAEmitir}
          onEmitido={handleEmitido}
          onIrAClientes={() => navigate('clientes')}
        />

        {toasts.length > 0 && <ToastViewport toasts={toasts} onDismiss={onDismissToast} />}
      </AppShell.Root>
    </TooltipProvider>
  )
}

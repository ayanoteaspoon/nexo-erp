import * as React from 'react'
import { Page } from '@/components/patterns/page'
import { SidebarTrigger } from '@/components/patterns/sidebar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable, dataTableColumns } from '@/components/ui/data-table'
import { Icon } from '@/components/ui/icon'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { badgeEstadoSii } from '../components/FacturaInspector'
import { DTE_META, formatFecha, pesos, TIPOS_DTE_ORDEN, type EstadoSii, type FacturaDte, type TipoDte } from '../datos'
import { useErp } from '../store'

interface FilaFactura {
  id: string
  folio: number | null
  tipo: TipoDte
  pedidoId: string
  clienteNombre: string
  clienteRut: string
  fechaEmision: string
  montoTotal: number
  trackId: string
  estado: EstadoSii
  raw: FacturaDte
}

const col = dataTableColumns<FilaFactura>()

export function FacturasView({
  onSelectFactura,
}: {
  onSelectFactura: (facturaId: string) => void
}) {
  const { facturas, clientePorId } = useErp()
  const [tipoFiltro, setTipoFiltro] = React.useState<'todos' | String>('todos')

  const filas = React.useMemo<FilaFactura[]>(() => {
    return facturas.map((f) => {
      const c = clientePorId(f.clienteId)
      return {
        id: f.id,
        folio: f.folio,
        tipo: f.tipo,
        pedidoId: f.pedidoId,
        clienteNombre: c?.razonSocial ?? '—',
        clienteRut: c?.rut ?? '',
        fechaEmision: f.fechaEmision,
        montoTotal: f.montoTotal,
        trackId: f.trackId ?? '—',
        estado: f.estado,
        raw: f,
      }
    })
  }, [clientePorId, facturas])

  const visibles = React.useMemo(
    () => (tipoFiltro === 'todos' ? filas : filas.filter((f) => String(f.tipo) === tipoFiltro)),
    [filas, tipoFiltro]
  )

  const columns = React.useMemo(
    () => [
      col.accessor('tipo', {
        header: 'Tipo DTE',
        cell: (info) => {
          const t = info.getValue()
          return (
            <Badge variant={t === 61 ? 'danger' : t === 52 ? 'warning' : t === 34 ? 'tonal' : 'outlined'}>
              {DTE_META[t].corto}
            </Badge>
          )
        },
      }),
      col.accessor('folio', {
        header: 'Folio',
        meta: { mono: true },
        cell: (info) => (
          <span className="font-mono font-semibold text-on-surface">
            {info.getValue() ? `N° ${info.getValue()}` : 'Asignando…'}
          </span>
        ),
      }),
      col.accessor('pedidoId', {
        header: 'Referencia',
        meta: { mono: true },
      }),
      col.accessor('clienteNombre', {
        header: 'Receptor',
        cell: (info) => (
          <div className="min-w-[180px]">
            <div className="truncate font-medium text-on-surface">{info.getValue()}</div>
            <div className="font-mono text-[11px] text-on-surface-muted">{info.row.original.clienteRut}</div>
          </div>
        ),
      }),
      col.accessor('fechaEmision', {
        header: 'Emisión',
        cell: (info) => <span className="tabular-nums text-on-surface-variant">{formatFecha(info.getValue())}</span>,
      }),
      col.accessor('montoTotal', {
        header: 'Total',
        meta: { align: 'right' },
        cell: (info) => {
          const resta = DTE_META[info.row.original.tipo].restaVenta
          return (
            <span className={`font-mono font-medium tabular-nums ${resta ? 'text-danger' : ''}`}>
              {resta ? `−${pesos(info.getValue())}` : pesos(info.getValue())}
            </span>
          )
        },
      }),
      col.accessor('trackId', {
        header: 'Track ID SII',
        meta: { mono: true },
      }),
      col.accessor('estado', {
        header: 'Estado SII',
        cell: (info) => badgeEstadoSii(info.getValue()),
      }),
      col.display({
        id: 'ver',
        header: '',
        cell: ({ row }) => (
          <Button variant="neutral" size="sm" onClick={() => onSelectFactura(row.original.id)}>
            <Icon name="visibility" size={15} />
            Ver DTE
          </Button>
        ),
      }),
    ],
    [onSelectFactura]
  )

  return (
    <>
      <Page.Header>
        <Page.Leading>
          <SidebarTrigger />
          <Page.Title>Documentos tributarios (DTE)</Page.Title>
          <Badge variant="surface">{facturas.length} emitidos</Badge>
        </Page.Leading>
      </Page.Header>

      <div className="flex-1 overflow-y-auto py-5">
        <Page.Body>
          <DataTable
            caption="Documentos tributarios electrónicos"
            columns={columns}
            data={visibles}
            getRowId={(r) => r.id}
            searchPlaceholder="Buscar por folio, cliente, RUT o Track ID…"
            initialPageSize={10}
            toolbar={
              <Tabs value={String(tipoFiltro)} onValueChange={(v) => setTipoFiltro(v)}>
                <TabsList>
                  <TabsTrigger value="todos">Todos ({filas.length})</TabsTrigger>
                  {TIPOS_DTE_ORDEN.map((t) => (
                    <TabsTrigger key={t} value={String(t)}>
                      {t} ({filas.filter((f) => f.tipo === t).length})
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            }
          />
        </Page.Body>
      </div>
    </>
  )
}

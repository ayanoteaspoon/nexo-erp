import * as React from 'react'
import { Page } from '@/components/patterns/page'
import { SidebarTrigger } from '@/components/patterns/sidebar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable, dataTableColumns } from '@/components/ui/data-table'
import { Icon } from '@/components/ui/icon'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DTE_META, formatFecha, pesos, totalesPedido, type EstadoPedido, type Pedido, type TipoDte } from '../datos'
import { useErp } from '../store'

interface FilaPedido {
  id: string
  fecha: string
  clienteNombre: string
  clienteRut: string
  detalle: string
  ordenCompra: string
  tipoDte: TipoDte
  total: number
  estado: EstadoPedido
  folio: number | null
  raw: Pedido
}

const col = dataTableColumns<FilaPedido>()

export function PedidosView({
  onFacturarSeleccion,
  onVerFactura,
}: {
  onFacturarSeleccion: (pedidos: Pedido[]) => void
  onVerFactura: (pedidoId: string) => void
}) {
  const { pedidos, clientePorId, facturaDePedido, cerrarPedido } = useErp()
  const [filtro, setFiltro] = React.useState<'por_facturar' | 'abierto' | 'facturado' | 'todos'>('por_facturar')

  const filas = React.useMemo<FilaPedido[]>(() => {
    return [...pedidos]
      .reverse()
      .map((p) => {
        const c = clientePorId(p.clienteId)
        const f = facturaDePedido(p.id)
        return {
          id: p.id,
          fecha: p.fecha,
          clienteNombre: c?.razonSocial ?? '—',
          clienteRut: c?.rut ?? '',
          detalle:
            p.lineas.length > 1
              ? `${p.lineas[0].nombre} (+${p.lineas.length - 1})`
              : p.lineas[0]?.nombre ?? '—',
          ordenCompra: p.ordenCompra?.numero ?? '—',
          tipoDte: p.tipoDte,
          total: totalesPedido(p).montoTotal,
          estado: p.estado,
          folio: f?.folio ?? null,
          raw: p,
        }
      })
  }, [clientePorId, facturaDePedido, pedidos])

  const visibles = React.useMemo(
    () => (filtro === 'todos' ? filas : filas.filter((f) => f.estado === filtro)),
    [filas, filtro]
  )

  const cuenta = (e: EstadoPedido) => filas.filter((f) => f.estado === e).length

  const columns = React.useMemo(
    () => [
      col.accessor('id', {
        header: 'Orden',
        meta: { mono: true },
        cell: (info) => <span className="font-mono font-semibold text-on-surface">{info.getValue()}</span>,
      }),
      col.accessor('fecha', {
        header: 'Fecha',
        cell: (info) => <span className="tabular-nums text-on-surface-variant">{formatFecha(info.getValue())}</span>,
      }),
      col.accessor('clienteNombre', {
        header: 'Cliente',
        cell: (info) => (
          <div className="min-w-[180px]">
            <div className="truncate font-medium text-on-surface">{info.getValue()}</div>
            <div className="font-mono text-[11px] text-on-surface-muted">{info.row.original.clienteRut}</div>
          </div>
        ),
      }),
      col.accessor('detalle', {
        header: 'Concepto',
        cell: (info) => <span className="block max-w-[240px] truncate text-on-surface-variant">{info.getValue()}</span>,
      }),
      col.accessor('ordenCompra', {
        header: 'OC cliente',
        meta: { mono: true },
      }),
      col.accessor('tipoDte', {
        header: 'DTE',
        cell: (info) => (
          <Badge variant="outlined">{DTE_META[info.getValue()].corto}</Badge>
        ),
      }),
      col.accessor('total', {
        header: 'Total',
        meta: { align: 'right' },
        cell: (info) => <span className="font-mono font-medium tabular-nums">{pesos(info.getValue())}</span>,
      }),
      col.accessor('estado', {
        header: 'Estado',
        cell: (info) => {
          const v = info.getValue()
          if (v === 'facturado') return <Badge variant="success">Facturada</Badge>
          if (v === 'por_facturar') return <Badge variant="warning">Por facturar</Badge>
          return <Badge variant="surface">Abierta</Badge>
        },
      }),
      col.display({
        id: 'acciones',
        header: 'Documento',
        cell: ({ row }) => {
          const item = row.original
          if (item.estado === 'facturado') {
            return (
              <Button variant="ghost" size="sm" onClick={() => onVerFactura(item.id)}>
                <Icon name="description" size={15} />
                {item.folio ? `N° ${item.folio}` : 'Ver DTE'}
              </Button>
            )
          }
          if (item.estado === 'por_facturar') {
            return (
              <Button variant="tonal" size="sm" onClick={() => onFacturarSeleccion([item.raw])}>
                Emitir factura
              </Button>
            )
          }
          return (
            <Button variant="neutral" size="sm" onClick={() => cerrarPedido(item.id)}>
              Cerrar nota
            </Button>
          )
        },
      }),
    ],
    [cerrarPedido, onFacturarSeleccion, onVerFactura]
  )

  return (
    <>
      <Page.Header>
        <Page.Leading>
          <SidebarTrigger />
          <Page.Title>Órdenes de venta</Page.Title>
        </Page.Leading>
      </Page.Header>

      <div className="flex-1 overflow-y-auto py-5">
        <Page.Body className="flex flex-col gap-4">
          <DataTable
            caption="Órdenes de venta"
            columns={columns}
            data={visibles}
            getRowId={(r) => r.id}
            selectable={filtro === 'por_facturar'}
            searchPlaceholder="Buscar orden, cliente, RUT o concepto…"
            initialPageSize={10}
            toolbar={
              <Tabs value={filtro} onValueChange={(v) => setFiltro(v as typeof filtro)}>
                <TabsList>
                  <TabsTrigger value="por_facturar">Por facturar ({cuenta('por_facturar')})</TabsTrigger>
                  <TabsTrigger value="abierto">Abiertas ({cuenta('abierto')})</TabsTrigger>
                  <TabsTrigger value="facturado">Facturadas ({cuenta('facturado')})</TabsTrigger>
                  <TabsTrigger value="todos">Todas</TabsTrigger>
                </TabsList>
              </Tabs>
            }
            bulkActions={(selectedRows, clear) => {
              const facturables = selectedRows.filter((r) => r.estado === 'por_facturar').map((r) => r.raw)
              if (facturables.length === 0) return null
              const suma = facturables.reduce((s, p) => s + totalesPedido(p).montoTotal, 0)
              return (
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-medium text-on-surface-variant">
                    Total: <span className="font-mono tabular-nums text-on-surface">{pesos(suma)}</span>
                  </span>
                  <Button
                    variant="filled"
                    size="sm"
                    onClick={() => {
                      onFacturarSeleccion(facturables)
                      clear()
                    }}
                  >
                    <Icon name="summarize" size={15} />
                    Emitir {facturables.length} {facturables.length === 1 ? 'factura' : 'facturas'}
                  </Button>
                </div>
              )
            }}
          />
        </Page.Body>
      </div>
    </>
  )
}

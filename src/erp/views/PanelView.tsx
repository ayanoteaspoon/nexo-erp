import * as React from 'react'
import { Page } from '@/components/patterns/page'
import { SidebarTrigger } from '@/components/patterns/sidebar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BarChart, ChartCard, DonutChart, KpiTile } from '@/components/ui/charts'
import { Icon } from '@/components/ui/icon'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DTE_META, EMPRESA, formatFecha, pesos, TIPOS_DTE_ORDEN, totalesPedido, type TipoDte } from '../datos'
import { useErp } from '../store'

const MESES: Array<{ ym: string; label: string }> = [
  { ym: '2026-07', label: 'Jul' },
  { ym: '2026-08', label: 'Ago' },
  { ym: '2026-09', label: 'Sep' },
  { ym: '2026-10', label: 'Oct' },
  { ym: '2026-11', label: 'Nov' },
  { ym: '2026-12', label: 'Dic' },
]

type Periodo = '2026-12' | '6m'

export function PanelView({
  onIrAPedidos,
  onFacturarPedido,
}: {
  onIrAPedidos: () => void
  onFacturarPedido: (pedidoId: string) => void
}) {
  const { pedidos, facturas, clientes, foliosDisponibles, clientePorId } = useErp()
  const estadoFolios = React.useMemo(() => {
    const entradas = Object.entries(foliosDisponibles).filter(([, n]) => n !== null) as Array<[string, number]>
    return { conocidos: entradas.length, agotados: entradas.filter(([, n]) => n <= 0).map(([t]) => t) }
  }, [foliosDisponibles])
  const [periodo, setPeriodo] = React.useState<Periodo>('6m')

  const reporte = React.useMemo(() => {
    const docsPeriodo =
      periodo === '2026-12'
        ? facturas.filter((f) => f.fechaEmision.startsWith('2026-12'))
        : facturas

    // Desglose por tipo de DTE (estilo Libro de Ventas / RCV de ERP chileno)
    const porTipo = TIPOS_DTE_ORDEN.map((tipo) => {
      const lista = docsPeriodo.filter((f) => f.tipo === tipo)
      const exento = lista.reduce((s, f) => s + f.montoExento, 0)
      const neto = lista.reduce((s, f) => s + f.montoNeto, 0)
      const iva = lista.reduce((s, f) => s + f.iva, 0)
      const total = lista.reduce((s, f) => s + f.montoTotal, 0)
      const aceptados = lista.filter((f) => f.estado === 'accepted' || f.estado === 'accepted_with_reparos').length
      return {
        tipo,
        meta: DTE_META[tipo],
        cantidad: lista.length,
        aceptados,
        exento,
        neto,
        iva,
        total,
        folios: foliosDisponibles[tipo],
      }
    })

    // Consolidado tributario RCV: suma 33, 34, 39 y resta 61 (Notas de Crédito).
    // Las Guías de Despacho (52) respaldan traslado físico y no devengan IVA hasta facturarse.
    const rcv = porTipo.reduce(
      (acc, row) => {
        if (row.meta.esTraslado) return acc
        const signo = row.meta.restaVenta ? -1 : 1
        acc.cantidad += row.cantidad
        acc.exento += signo * row.exento
        acc.neto += signo * row.neto
        acc.iva += signo * row.iva
        acc.total += signo * row.total
        return acc
      },
      { cantidad: 0, exento: 0, neto: 0, iva: 0, total: 0 }
    )

    // Serie mensual desglosada por tipo de DTE
    const seriePorTipo = {
      33: MESES.map(({ ym }) =>
        facturas.filter((f) => f.tipo === 33 && f.fechaEmision.startsWith(ym)).reduce((s, f) => s + f.montoTotal, 0)
      ),
      34: MESES.map(({ ym }) =>
        facturas.filter((f) => f.tipo === 34 && f.fechaEmision.startsWith(ym)).reduce((s, f) => s + f.montoTotal, 0)
      ),
      39: MESES.map(({ ym }) =>
        facturas.filter((f) => f.tipo === 39 && f.fechaEmision.startsWith(ym)).reduce((s, f) => s + f.montoTotal, 0)
      ),
      52: MESES.map(({ ym }) =>
        facturas.filter((f) => f.tipo === 52 && f.fechaEmision.startsWith(ym)).reduce((s, f) => s + f.montoTotal, 0)
      ),
    }

    const totalMensual = MESES.map((_, idx) => seriePorTipo[33][idx] + seriePorTipo[34][idx] + seriePorTipo[39][idx])

    const porFacturar = pedidos.filter((p) => p.estado === 'por_facturar')
    const montoPorFacturar = porFacturar.reduce((s, p) => s + totalesPedido(p).montoTotal, 0)
    const guiasPendientes = facturas.filter((f) => f.tipo === 52 && f.fechaEmision.startsWith('2026-12')).length
    const clientesIncompletos = clientes.filter((c) => !c.direccion.trim()).length

    const totalDocs = docsPeriodo.length
    const totalAceptados = docsPeriodo.filter(
      (f) => f.estado === 'accepted' || f.estado === 'accepted_with_reparos'
    ).length
    const tasaAceptacion = totalDocs > 0 ? (totalAceptados / totalDocs) * 100 : 100

    const donutPorTipo = porTipo
      .filter((r) => r.cantidad > 0)
      .map((r) => ({ name: r.meta.corto, value: r.cantidad }))

    return {
      porTipo,
      rcv,
      seriePorTipo,
      totalMensual,
      porFacturar,
      montoPorFacturar,
      guiasPendientes,
      clientesIncompletos,
      totalDocs,
      totalAceptados,
      tasaAceptacion,
      donutPorTipo,
    }
  }, [clientes, facturas, foliosDisponibles, pedidos, periodo])

  return (
    <>
      <Page.Header>
        <Page.Leading>
          <SidebarTrigger />
          <Page.Title>Informe de operaciones</Page.Title>
          <Badge variant="surface">
            {EMPRESA.razonSocial} · {EMPRESA.rut}
          </Badge>
        </Page.Leading>
        <Page.Actions>
          <Tabs value={periodo} onValueChange={(v) => setPeriodo(v as Periodo)}>
            <TabsList>
              <TabsTrigger value="2026-12">Dic 2026</TabsTrigger>
              <TabsTrigger value="6m">Últimos 6 meses</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="filled" size="sm" onClick={onIrAPedidos}>
            <Icon name="summarize" size={16} />
            Facturar ({reporte.porFacturar.length})
          </Button>
        </Page.Actions>
      </Page.Header>

      <div className="flex-1 overflow-y-auto py-5">
        <Page.Body className="flex flex-col gap-5">
          {/* KPIs financieros y tributarios */}
          <Page.Stagger className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <KpiTile
              label={periodo === '2026-12' ? 'Ventas consolidadas (Dic)' : 'Ventas consolidadas (6 meses)'}
              value={pesos(reporte.rcv.total)}
              trend={reporte.totalMensual}
            />
            <KpiTile
              label="IVA Débito Fiscal (est. F29)"
              value={pesos(reporte.rcv.iva)}
            />
            <KpiTile
              label={`Por facturar (${reporte.porFacturar.length} órdenes)`}
              value={pesos(reporte.montoPorFacturar)}
            />
            <KpiTile
              label="Aceptación SII"
              value={`${reporte.tasaAceptacion.toFixed(1)}%`}
            />
          </Page.Stagger>

          {/* Tabla central: Resumen de Documentos Tributarios por Tipo (Libro de Ventas / RCV) */}
          <section className="rounded-2xl border border-outline-variant bg-surface-container p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-on-surface">
                  Resumen de documentos tributarios por tipo (DTE)
                </h2>
                <p className="text-[13.5px] text-on-surface-muted">
                  Desglose operacional y tributario (RCV) ·{' '}
                  {periodo === '2026-12' ? 'Período Diciembre 2026' : 'Acumulado Julio – Diciembre 2026'}
                </p>
              </div>
              <Badge variant="outlined">
                {reporte.totalDocs} DTE emitidos · {reporte.totalAceptados} aceptados SII
              </Badge>
            </div>

            <div className="overflow-x-auto rounded-xl border border-outline-variant">
              <table className="w-full border-collapse text-[14px]">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-container-low text-left text-[12.5px] font-semibold uppercase tracking-wide text-on-surface-muted">
                    <th className="px-4 py-3">Tipo DTE</th>
                    <th className="px-4 py-3">Documento</th>
                    <th className="px-4 py-3 text-right">Cant.</th>
                    <th className="px-4 py-3 text-right">Exento</th>
                    <th className="px-4 py-3 text-right">Neto</th>
                    <th className="px-4 py-3 text-right">IVA (19%)</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Folios CAF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {reporte.porTipo.map((row) => (
                    <tr key={row.tipo} className="hover:bg-surface-container-low/60">
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            row.tipo === 61
                              ? 'danger'
                              : row.tipo === 52
                                ? 'warning'
                                : row.tipo === 34
                                  ? 'tonal'
                                  : 'outlined'
                          }
                        >
                          DTE {row.tipo}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-on-surface">{row.meta.nombre}</div>
                        {row.meta.esTraslado && (
                          <div className="text-[12.5px] text-on-surface-muted">
                            Traslado físico · no devenga IVA hasta facturar
                          </div>
                        )}
                        {row.meta.restaVenta && (
                          <div className="text-[12.5px] text-on-surface-muted">
                            Rebaja débito fiscal y cuentas por cobrar
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-on-surface">
                        {row.cantidad}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-on-surface-variant">
                        {row.meta.esTraslado ? '—' : row.exento ? (row.meta.restaVenta ? `−${pesos(row.exento)}` : pesos(row.exento)) : '$0'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-on-surface-variant">
                        {row.neto ? (row.meta.restaVenta ? `−${pesos(row.neto)}` : pesos(row.neto)) : '$0'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-on-surface-variant">
                        {row.meta.esTraslado ? '—' : row.iva ? (row.meta.restaVenta ? `−${pesos(row.iva)}` : pesos(row.iva)) : '$0'}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                          row.meta.restaVenta ? 'text-danger' : 'text-on-surface'
                        }`}
                      >
                        {row.meta.restaVenta ? `−${pesos(row.total)}` : pesos(row.total)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[13px] tabular-nums text-on-surface-muted">
                        {row.folios === null ? '—' : `${row.folios} disp.`}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-outline-variant bg-surface-container-low font-semibold text-on-surface">
                    <td className="px-4 py-3" colSpan={2}>
                      Total consolidado RCV (33 + 34 + 39 − 61)
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{reporte.rcv.cantidad}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{pesos(reporte.rcv.exento)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{pesos(reporte.rcv.neto)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{pesos(reporte.rcv.iva)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{pesos(reporte.rcv.total)}</td>
                    <td className="px-4 py-3 text-right text-[12px] font-normal text-on-surface-muted">
                      Est. F29
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Gráficos desglosados por tipo DTE */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <ChartCard
              className="xl:col-span-2"
              title="Evolución mensual por tipo de DTE"
              description="Montos emitidos por mes desglosados por documento tributario (CLP)"
              table={{
                columns: ['Mes', 'Factura 33', 'Exenta 34', 'Boleta 39', 'Guía 52'],
                rows: MESES.map((m, idx) => [
                  m.label,
                  pesos(reporte.seriePorTipo[33][idx]),
                  pesos(reporte.seriePorTipo[34][idx]),
                  pesos(reporte.seriePorTipo[39][idx]),
                  pesos(reporte.seriePorTipo[52][idx]),
                ]),
              }}
            >
              <BarChart
                ariaLabel="Evolución mensual por tipo de DTE"
                categories={MESES.map((m) => m.label)}
                series={[
                  { name: '33 · Factura', data: reporte.seriePorTipo[33] },
                  { name: '34 · Exenta', data: reporte.seriePorTipo[34] },
                  { name: '39 · Boleta', data: reporte.seriePorTipo[39] },
                  { name: '52 · Guía Desp.', data: reporte.seriePorTipo[52] },
                ]}
                stacked
                height={300}
                valueFormatter={(v) => `$${(v / 1_000_000).toFixed(1)}M`}
              />
            </ChartCard>

            <ChartCard
              title="Composición por tipo de DTE"
              description="Volumen de documentos emitidos en el período"
              table={{
                columns: ['Tipo DTE', 'Cantidad'],
                rows: reporte.donutPorTipo.map((d) => [d.name, d.value]),
              }}
            >
              <DonutChart
                ariaLabel="Composición por tipo de DTE"
                data={reporte.donutPorTipo}
                centerLabel="DTE"
                height={300}
              />
            </ChartCard>
          </div>

          {/* Cola operativa: Pendientes de facturar + Alertas operativas */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <section className="rounded-2xl border border-outline-variant bg-surface-container p-4 xl:col-span-2">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[16px] font-semibold text-on-surface">Órdenes de venta pendientes de facturación</h3>
                  <p className="text-[13.5px] text-on-surface-muted">
                    Operaciones cerradas listas para emisión de DTE (33 / 34)
                  </p>
                </div>
                <Button variant="neutral" size="sm" onClick={onIrAPedidos}>
                  Ver todas
                  <Icon name="arrow_forward" size={16} />
                </Button>
              </div>

              {reporte.porFacturar.length === 0 ? (
                <div className="rounded-xl border border-dashed border-outline-variant py-8 text-center text-[14px] text-on-surface-muted">
                  Sin órdenes pendientes de facturación.
                </div>
              ) : (
                <div className="divide-y divide-outline-variant overflow-hidden rounded-xl border border-outline-variant">
                  {reporte.porFacturar.slice(0, 5).map((p) => {
                    const cli = clientePorId(p.clienteId)
                    const tot = totalesPedido(p).montoTotal
                    return (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[14px]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="font-mono text-[13.5px] font-semibold text-on-surface">{p.id}</span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-on-surface">{cli?.razonSocial}</p>
                            <p className="truncate text-[13px] text-on-surface-muted">
                              {formatFecha(p.fecha)} · {p.lineas[0]?.nombre}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Badge variant={p.tipoDte === 34 ? 'tonal' : 'outlined'}>
                            {DTE_META[p.tipoDte as TipoDte].corto}
                          </Badge>
                          <span className="w-28 text-right font-mono font-semibold tabular-nums text-on-surface">
                            {pesos(tot)}
                          </span>
                          <Button variant="tonal" size="sm" onClick={() => onFacturarPedido(p.id)}>
                            Emitir
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-outline-variant bg-surface-container p-4">
              <h3 className="text-[16px] font-semibold text-on-surface">Control operativo y alertas</h3>
              <p className="mb-3 text-[13.5px] text-on-surface-muted">Validaciones antes del cierre mensual</p>
              <ul className="flex flex-col gap-3 text-[13.5px]">
                <li className="flex items-start gap-2.5 rounded-xl bg-warning-container/45 p-3.5 text-on-warning-container">
                  <Icon name="warning" size={19} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">{reporte.guiasPendientes} guías de despacho (52) sin facturar</p>
                    <p className="text-[12.5px] opacity-85">Despachos de diciembre pendientes de cruce con factura 33.</p>
                  </div>
                </li>
                {reporte.clientesIncompletos > 0 && (
                  <li className="flex items-start gap-2.5 rounded-xl bg-danger-container/50 p-3.5 text-on-danger-container">
                    <Icon name="error" size={19} className="mt-0.5 shrink-0" />
                    <div>
                      <p className="font-medium">{reporte.clientesIncompletos} cliente con dirección fiscal incompleta</p>
                      <p className="text-[12.5px] opacity-85">
                        Transportes Pehuén SpA requiere dirección antes de emitir DTE.
                      </p>
                    </div>
                  </li>
                )}
                {estadoFolios.conocidos === 0 ? (
                  <li className="flex items-start gap-2.5 rounded-xl bg-surface-container-high p-3.5 text-on-surface-variant">
                    <Icon name="info" size={19} className="mt-0.5 shrink-0" />
                    <div>
                      <p className="font-medium">Folios CAF sin información</p>
                      <p className="text-[12.5px] opacity-85">K-Invoicing no está conectado; configúralo en Facturación SII.</p>
                    </div>
                  </li>
                ) : estadoFolios.agotados.length > 0 ? (
                  <li className="flex items-start gap-2.5 rounded-xl bg-danger-container/50 p-3.5 text-on-danger-container">
                    <Icon name="error" size={19} className="mt-0.5 shrink-0" />
                    <div>
                      <p className="font-medium">Sin folios CAF para DTE {estadoFolios.agotados.join(', ')}</p>
                      <p className="text-[12.5px] opacity-85">Según K-Invoicing. Hay que cargar un CAF antes de emitir esos tipos.</p>
                    </div>
                  </li>
                ) : (
                  <li className="flex items-start gap-2.5 rounded-xl bg-tertiary-container/45 p-3.5 text-on-tertiary-container">
                    <Icon name="check_circle" size={19} className="mt-0.5 shrink-0" />
                    <div>
                      <p className="font-medium">Folios CAF disponibles</p>
                      <p className="text-[12.5px] opacity-85">Según K-Invoicing, para los tipos que informa.</p>
                    </div>
                  </li>
                )}
              </ul>
            </section>
          </div>
        </Page.Body>
      </div>
    </>
  )
}

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Timeline } from '@/components/ui/stepper'
import { AppShell } from '@/components/patterns/app-shell'
import { DTE_META, EMPRESA, formatFecha, pesos, type EstadoSii, type FacturaDte } from '../datos'
import { useErp } from '../store'

export function badgeEstadoSii(estado: EstadoSii) {
  switch (estado) {
    case 'accepted':
      return <Badge variant="success">Aceptada SII</Badge>
    case 'accepted_with_reparos':
      return <Badge variant="warning">Aceptada con reparos</Badge>
    case 'rejected':
      return <Badge variant="danger">Rechazada SII</Badge>
    case 'sent':
      return <Badge variant="tonal">Enviada al SII</Badge>
    case 'issued':
      return <Badge variant="tonal">Emitida</Badge>
    default:
      return <Badge variant="surface">En proceso…</Badge>
  }
}

export function FacturaInspector({
  factura,
}: {
  factura: FacturaDte | null
}) {
  const { clientePorId, pedidos } = useErp()

  if (!factura) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-[13px] text-on-surface-muted">
        <Icon name="description" size={28} />
        <p>Selecciona una factura para ver su estado tributario y representación impresa.</p>
      </div>
    )
  }

  const cli = clientePorId(factura.clienteId)
  const ped = pedidos.find((p) => p.id === factura.pedidoId)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-outline-variant px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[13px] font-semibold text-on-surface">
              {factura.folio ? `DTE ${factura.tipo} · N° ${factura.folio}` : `DTE ${factura.tipo} · En curso`}
            </span>
            {badgeEstadoSii(factura.estado)}
          </div>
          <p className="truncate text-[12px] text-on-surface-muted">
            Orden {factura.pedidoId} · {cli?.razonSocial}
          </p>
        </div>
        <AppShell.InspectorClose label="Cerrar detalle" />
      </div>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
        {/* Resumen tributario */}
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-outline-variant bg-surface-container p-3.5 text-[12px]">
          <div>
            <span className="text-on-surface-muted">Emisión</span>
            <p className="font-mono font-medium text-on-surface">{formatFecha(factura.fechaEmision)}</p>
          </div>
          <div>
            <span className="text-on-surface-muted">Vencimiento</span>
            <p className="font-mono font-medium text-on-surface">{formatFecha(factura.fechaVencimiento)}</p>
          </div>
          <div>
            <span className="text-on-surface-muted">Track ID SII</span>
            <p className="font-mono font-medium text-on-surface">{factura.trackId ?? 'Asignando…'}</p>
          </div>
          <div>
            <span className="text-on-surface-muted">Total documento</span>
            <p className="font-mono text-[13px] font-semibold tabular-nums text-on-surface">
              {pesos(factura.montoTotal)}
            </p>
          </div>
        </div>

        {/* Ciclo de vida ante el SII */}
        <div>
          <h4 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-on-surface-muted">
            Seguimiento tributario (SII)
          </h4>
          <Timeline.Root>
            {factura.eventos.map((ev, idx) => (
              <Timeline.Item
                key={`${ev.titulo}-${idx}`}
                title={ev.titulo}
                description={ev.detalle}
                timestamp={ev.hora.slice(11, 16) || ev.hora}
                tone={ev.tono}
                icon={ev.tono === 'success' ? 'check' : ev.tono === 'tonal' ? 'cached' : 'summarize'}
                last={idx === factura.eventos.length - 1}
              />
            ))}
          </Timeline.Root>
        </div>

        {/* Representación impresa DTE */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-on-surface-muted">
              Representación impresa
            </h4>
            {factura.origen === 'api_piloto' && factura.documentoKiId && (
              <Button
                variant="neutral"
                size="sm"
                onClick={() => window.open(`/api/ki/pdf/${factura.documentoKiId}`, '_blank')}
              >
                <Icon name="open_in_new" size={14} />
                PDF oficial
              </Button>
            )}
          </div>

          <div className="rounded-xl border border-outline-variant bg-white p-4 text-[#0f172a] shadow-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="min-w-0">
                <p className="text-[12px] font-bold uppercase">{EMPRESA.razonSocial}</p>
                <p className="text-[10.5px] text-slate-600">{EMPRESA.giro}</p>
                <p className="text-[10.5px] text-slate-500">
                  {EMPRESA.direccion}, {EMPRESA.comuna}
                </p>
              </div>
              <div className="shrink-0 border-2 border-red-700 px-2.5 py-1.5 text-center text-red-700">
                <p className="text-[10px] font-bold">R.U.T.: {EMPRESA.rut}</p>
                <p className="text-[9.5px] font-bold uppercase">
                  {DTE_META[factura.tipo].nombre}
                </p>
                <p className="font-mono text-[11px] font-bold">N° {factura.folio ?? '—'}</p>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1 text-[10.5px] text-slate-700">
              <p className="truncate">
                <span className="font-semibold">Señor(es):</span> {cli?.razonSocial}
              </p>
              <p className="text-right font-mono">
                <span className="font-semibold">RUT:</span> {cli?.rut}
              </p>
              <p className="truncate">
                <span className="font-semibold">Dirección:</span> {cli?.direccion || '—'}
              </p>
              <p className="text-right">
                <span className="font-semibold">Comuna:</span> {cli?.comuna}
              </p>
            </div>

            <table className="mt-3 w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="border-y border-slate-300 bg-slate-50 text-left text-slate-600">
                  <th className="py-1 pr-2">Descripción</th>
                  <th className="py-1 text-right">Cant.</th>
                  <th className="py-1 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {(ped?.lineas ?? []).map((l, idx) => (
                  <tr key={idx} className="border-b border-slate-100">
                    <td className="py-1 pr-2">{l.nombre}</td>
                    <td className="py-1 text-right tabular-nums">{l.cantidad}</td>
                    <td className="py-1 text-right font-mono tabular-nums">{pesos(l.cantidad * l.precio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-3 flex items-end justify-between gap-3">
              <div className="rounded border border-slate-300 bg-slate-50 px-2 py-1.5 text-center">
                <div className="mx-auto h-8 w-24 bg-[repeating-linear-gradient(90deg,#1e293b_0_2px,transparent_2px_4px,#1e293b_4px_5px,transparent_5px_8px)] opacity-80" />
                <p className="mt-1 text-[8.5px] font-medium text-slate-500">Timbre Electrónico SII</p>
              </div>
              <div className="space-y-0.5 text-right text-[10.5px]">
                {factura.tipo === 33 ? (
                  <>
                    <p>
                      Neto: <span className="font-mono tabular-nums">{pesos(factura.montoNeto)}</span>
                    </p>
                    <p>
                      IVA (19%): <span className="font-mono tabular-nums">{pesos(factura.iva)}</span>
                    </p>
                  </>
                ) : (
                  <p>
                    Exento: <span className="font-mono tabular-nums">{pesos(factura.montoExento)}</span>
                  </p>
                )}
                <p className="border-t border-slate-300 pt-0.5 text-[12px] font-bold">
                  Total: <span className="font-mono tabular-nums">{pesos(factura.montoTotal)}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

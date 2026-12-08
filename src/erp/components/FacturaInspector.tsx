import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Spinner } from '@/components/ui/spinner'
import { Timeline } from '@/components/ui/stepper'
import { AppShell } from '@/components/patterns/app-shell'
import { formatFecha, pesos, type EstadoSii, type FacturaDte } from '../datos'
import { descargarPdfPiloto } from '../motor-dte'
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
  const { clientePorId } = useErp()

  if (!factura) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-[13px] text-on-surface-muted">
        <Icon name="description" size={28} />
        <p>Selecciona una factura para ver su estado tributario y representación impresa.</p>
      </div>
    )
  }

  const cli = clientePorId(factura.clienteId)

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

        {/* Representación impresa: el PDF real de K-Invoicing, nunca una imitación */}
        <div>
          <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-on-surface-muted">
            Representación impresa
          </h4>
          {factura.origen === 'api_piloto' && factura.documentoKiId && factura.folio ? (
            <PdfReal documentoId={factura.documentoKiId} folio={factura.folio} />
          ) : (
            <div className="rounded-xl border border-dashed border-outline-variant p-4 text-[12.5px] text-on-surface-muted">
              {factura.origen === 'api_piloto'
                ? 'K-Invoicing genera el PDF apenas la factura queda emitida con folio.'
                : 'Documento histórico de demostración: no fue emitido por K-Invoicing y no tiene PDF.'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function PdfReal({ documentoId, folio }: { documentoId: number; folio: number }) {
  const [estado, setEstado] = React.useState<
    { fase: 'cargando' } | { fase: 'listo'; url: string } | { fase: 'error'; mensaje: string }
  >({ fase: 'cargando' })

  React.useEffect(() => {
    let url: string | null = null
    let vivo = true
    setEstado({ fase: 'cargando' })
    descargarPdfPiloto(documentoId)
      .then((blob) => {
        url = URL.createObjectURL(blob)
        if (vivo) setEstado({ fase: 'listo', url })
      })
      .catch((e: unknown) => {
        if (vivo) setEstado({ fase: 'error', mensaje: e instanceof Error ? e.message : 'No se pudo obtener el PDF' })
      })
    return () => {
      vivo = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [documentoId, folio])

  if (estado.fase === 'cargando') {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-outline-variant p-4 text-[12.5px] text-on-surface-muted">
        <Spinner size={16} /> Descargando el PDF desde K-Invoicing…
      </div>
    )
  }
  if (estado.fase === 'error') {
    return (
      <div className="rounded-xl bg-danger-container/60 p-3 text-[12.5px] text-on-danger-container">
        No se pudo obtener el PDF: {estado.mensaje}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      <iframe
        title={`PDF factura N° ${folio}`}
        src={estado.url}
        className="h-[560px] w-full rounded-xl border border-outline-variant bg-white"
      />
      <Button variant="neutral" size="sm" className="self-end" onClick={() => window.open(estado.url, '_blank')}>
        <Icon name="open_in_new" size={14} />
        Abrir PDF
      </Button>
    </div>
  )
}

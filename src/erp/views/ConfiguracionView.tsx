import * as React from 'react'
import { Page } from '@/components/patterns/page'
import { SidebarTrigger } from '@/components/patterns/sidebar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { EMPRESA } from '../datos'
import { useErp } from '../store'

export function ConfiguracionView() {
  const { modoDte, setModoDte, estadoPiloto, refrescarPiloto, foliosDisponibles, reiniciarDemo } = useErp()
  const [probando, setProbando] = React.useState(false)

  async function handleProbar() {
    setProbando(true)
    await refrescarPiloto()
    setProbando(false)
  }

  return (
    <>
      <Page.Header>
        <Page.Leading>
          <SidebarTrigger />
          <Page.Title>Facturación electrónica (SII)</Page.Title>
        </Page.Leading>
        <Page.Actions>
          <Button variant="neutral" size="sm" onClick={reiniciarDemo}>
            <Icon name="restart_alt" size={16} />
            Reiniciar datos demo
          </Button>
        </Page.Actions>
      </Page.Header>

      <div className="flex-1 overflow-y-auto py-5">
        <Page.Body className="flex max-w-4xl flex-col gap-5">
          {/* Tarjeta principal del motor DTE */}
          <section className="rounded-2xl border border-outline-variant bg-surface-container p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[16px] font-semibold text-on-surface">Motor DTE conectado</h2>
                  <Badge variant="success">Activo</Badge>
                </div>
                <p className="mt-1 text-[13px] text-on-surface-variant">
                  Integración directa vía API con <strong>K-Invoicing</strong> (tecnología propia de Kolossus, sin
                  intermediarios externos).
                </p>
              </div>
              <Button variant="neutral" size="sm" onClick={handleProbar} disabled={probando}>
                <Icon name="refresh" size={15} />
                {probando ? 'Verificando…' : 'Probar conexión piloto'}
              </Button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-surface-container-low p-3.5">
                <span className="text-[11.5px] text-on-surface-muted">Emisor registrado</span>
                <p className="mt-0.5 font-medium text-on-surface">{EMPRESA.razonSocial}</p>
                <p className="font-mono text-[12px] text-on-surface-variant">RUT {EMPRESA.rut}</p>
              </div>
              <div className="rounded-xl bg-surface-container-low p-3.5">
                <span className="text-[11.5px] text-on-surface-muted">Ambiente SII</span>
                <p className="mt-0.5 font-medium text-on-surface">
                  {modoDte === 'piloto' && estadoPiloto.conectado
                    ? `Piloto · SII ${estadoPiloto.ambiente ?? 'certificación'}`
                    : 'Demostración local (SII certificación)'}
                </p>
                <p className="font-mono text-[11.5px] text-on-surface-muted">
                  {estadoPiloto.url ?? 'Sin .env.local (modo autónomo)'}
                </p>
              </div>
              <div className="rounded-xl bg-surface-container-low p-3.5">
                <span className="text-[11.5px] text-on-surface-muted">Folios CAF disponibles</span>
                <p className="mt-0.5 font-mono text-[14px] font-semibold text-on-surface">
                  34: {foliosDisponibles[34]} · 33: {foliosDisponibles[33]}
                </p>
                <p className="text-[11.5px] text-on-surface-muted">Asignación automática al emitir</p>
              </div>
            </div>

            {/* Selector de modo */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4">
              <div className="text-[12.5px] text-on-surface-variant">
                Modo de operación del conector:
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={modoDte === 'local' ? 'filled' : 'neutral'}
                  onClick={() => setModoDte('local')}
                >
                  Simulación local (datos de demo)
                </Button>
                <Button
                  size="sm"
                  variant={modoDte === 'piloto' ? 'filled' : 'neutral'}
                  disabled={!estadoPiloto.conectado}
                  onClick={() => setModoDte('piloto')}
                >
                  K-Invoicing Piloto (SII Certificación)
                </Button>
              </div>
            </div>
          </section>

          {/* Cómo cierra el círculo */}
          <section className="rounded-2xl border border-outline-variant bg-surface-container p-5">
            <h3 className="text-[14px] font-semibold text-on-surface">Cómo se integra con cualquier ERP</h3>
            <p className="mt-1 text-[12.5px] text-on-surface-variant">
              El ERP conserva el control de sus maestros y flujos comerciales. La API sólo cierra el último tramo
              tributario con el SII.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-outline-variant p-3.5">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-on-surface">
                  <Icon name="table_chart" size={18} className="text-primary-ink" />
                  1. Recursos ya mapeados
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-on-surface-variant">
                  Clientes (RUT, giro, dirección), catálogo (afecto/exento) y notas de venta siguen viviendo en tu ERP
                  actual.
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant p-3.5">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-on-surface">
                  <Icon name="data_object" size={18} className="text-primary-ink" />
                  2. Una llamada API
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-on-surface-variant">
                  Al facturar, el servidor del ERP envía el JSON con clave de idempotencia: nunca duplica un folio ni
                  expone credenciales.
                </p>
              </div>
              <div className="rounded-xl border border-outline-variant p-3.5">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-on-surface">
                  <Icon name="verified_user" size={18} className="text-tertiary" />
                  3. Cierre con el SII
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-on-surface-variant">
                  K-Invoicing asigna folio CAF, firma XML, timbra, envía al SII y devuelve Track ID, estado y PDF
                  directo al ERP.
                </p>
              </div>
            </div>
          </section>
        </Page.Body>
      </div>
    </>
  )
}

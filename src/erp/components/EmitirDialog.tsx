import * as React from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Spinner } from '@/components/ui/spinner'
import { pesos, totalesPedido, type Pedido } from '../datos'
import { construirPayloadDte, type ResultadoValidacion } from '../motor-dte'
import { useErp } from '../store'

export interface EmitirDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pedidos: Pedido[]
  onEmitido: (facturaIds: string[]) => void
  onIrAClientes: () => void
}

type Paso = 'revisar' | 'validando' | 'validado' | 'emitiendo'

export function EmitirDialog({ open, onOpenChange, pedidos, onEmitido, onIrAClientes }: EmitirDialogProps) {
  const { clientePorId, validarPedidos, emitirPedidos } = useErp()
  const [paso, setPaso] = React.useState<Paso>('revisar')
  const [validaciones, setValidaciones] = React.useState<Record<string, ResultadoValidacion>>({})
  const [verPayload, setVerPayload] = React.useState(false)

  const ids = React.useMemo(() => pedidos.map((p) => p.id), [pedidos])

  React.useEffect(() => {
    if (open) {
      setPaso('revisar')
      setValidaciones({})
      setVerPayload(false)
    }
  }, [open, ids.join(',')])

  const todosValidos = ids.length > 0 && ids.every((id) => validaciones[id]?.ok)
  const totalGeneral = pedidos.reduce((sum, p) => {
    const v = validaciones[p.id]
    return sum + (v ? v.totales.montoTotal : totalesPedido(p).montoTotal)
  }, 0)

  async function handleValidar() {
    setPaso('validando')
    const res = await validarPedidos(ids)
    setValidaciones(Object.fromEntries(res.map((r) => [r.pedidoId, r])))
    setPaso('validado')
  }

  async function handleEmitir() {
    setPaso('emitiendo')
    const creadas = await emitirPedidos(ids)
    if (creadas.length > 0) {
      onEmitido(creadas.map((f) => f.id))
      onOpenChange(false)
    } else {
      setPaso('validado')
    }
  }

  const primerPayload = React.useMemo(() => {
    const p = pedidos[0]
    if (!p) return null
    const c = clientePorId(p.clienteId)
    if (!c) return null
    return construirPayloadDte(p, c)
  }, [clientePorId, pedidos])

  return (
    <Dialog open={open} onOpenChange={(v) => paso !== 'emitiendo' && onOpenChange(v)}>
      <DialogContent className="w-[min(94vw,760px)]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon name="summarize" size={20} className="text-primary-ink" />
            Emitir {pedidos.length === 1 ? '1 factura electrónica' : `${pedidos.length} facturas electrónicas`}
          </DialogTitle>
          <DialogDescription>
            Se generará un documento tributario (DTE) por cada orden de venta seleccionada con los datos ya registrados en
            el ERP.
          </DialogDescription>
        </DialogHeader>

        {/* Indicador de pasos */}
        <div className="grid grid-cols-3 gap-2 text-[12px]">
          {[
            { n: 1, label: 'Revisar órdenes', done: paso !== 'revisar', active: paso === 'revisar' },
            {
              n: 2,
              label: 'Verificar datos SII',
              done: (paso === 'validado' && todosValidos) || paso === 'emitiendo',
              failed: paso === 'validado' && !todosValidos,
              active: paso === 'validando',
            },
            { n: 3, label: 'Emitir y timbrar', done: false, active: paso === 'emitiendo' },
          ].map((s) => (
            <div
              key={s.n}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
                s.active
                  ? 'border-primary bg-primary-container/50 text-on-primary-container font-medium'
                  : 'failed' in s && s.failed
                    ? 'border-danger/35 bg-danger-container/50 text-on-danger-container'
                  : s.done
                    ? 'border-tertiary/30 bg-tertiary-container/40 text-on-tertiary-container'
                    : 'border-outline-variant bg-surface-container text-on-surface-muted'
              }`}
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-container-highest text-[11px] font-semibold text-on-surface">
                {'failed' in s && s.failed ? '✕' : s.done ? '✓' : s.n}
              </span>
              <span className="truncate">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Lista de órdenes */}
        <div className="max-h-[42vh] divide-y divide-outline-variant overflow-y-auto rounded-2xl border border-outline-variant bg-surface-dialog-card">
          {pedidos.map((p) => {
            const c = clientePorId(p.clienteId)
            const v = validaciones[p.id]
            const tot = v?.totales ?? totalesPedido(p)
            return (
              <div key={p.id} className="flex items-start gap-3 p-3.5">
                <div className="pt-0.5">
                  {paso === 'validando' ? (
                    <Spinner size={16} />
                  ) : v?.ok ? (
                    <Icon name="check_circle" size={18} className="text-tertiary" />
                  ) : v ? (
                    <Icon name="error" size={18} className="text-danger" />
                  ) : (
                    <Icon name="circle" size={16} className="text-on-surface-muted/50" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold text-on-surface">{p.id}</span>
                    <Badge variant="outlined">{p.tipoDte === 34 ? '34 · Exenta' : '33 · Afecta'}</Badge>
                    <span className="truncate text-[13px] font-medium text-on-surface">{c?.razonSocial}</span>
                  </div>
                  <p className="mt-0.5 truncate text-[12px] text-on-surface-muted">
                    {c?.rut} · {p.lineas.map((l) => `${l.cantidad} × ${l.nombre}`).join(' · ')}
                    {p.ordenCompra ? ` · OC ${p.ordenCompra.numero}` : ''}
                  </p>
                  {v?.ok && (
                    <p className="mt-1 text-[12px] text-tertiary">
                      Datos tributarios conformes · Próximo folio disponible: N° {v.folioPropuesto}
                    </p>
                  )}
                  {v && !v.ok && (
                    <div className="mt-1.5 rounded-lg bg-danger-container/60 px-2.5 py-1.5 text-[12px] text-on-danger-container">
                      <ul className="list-disc pl-4">
                        {v.errores.map((e, i) => (
                          <li key={i}>
                            <span className="font-mono text-[11px]">{e.campo}</span>: {e.mensaje}
                          </li>
                        ))}
                      </ul>
                      {v.errores.some((e) => e.campo !== 'api') && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenChange(false)
                          onIrAClientes()
                        }}
                        className="mt-1 inline-flex cursor-pointer items-center gap-1 font-medium underline underline-offset-2"
                      >
                        Completar ficha en Clientes →
                      </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-mono text-[13px] font-semibold tabular-nums text-on-surface">
                    {pesos(tot.montoTotal)}
                  </div>
                  {tot.iva > 0 && (
                    <div className="text-[11px] tabular-nums text-on-surface-muted">IVA {pesos(tot.iva)}</div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Peek técnico opcional (cerrado por defecto) */}
        {primerPayload && (
          <div className="rounded-xl border border-outline-variant bg-surface-container">
            <button
              type="button"
              onClick={() => setVerPayload((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-[12px] text-on-surface-muted hover:text-on-surface"
            >
              <span className="flex items-center gap-1.5">
                <Icon name="code" size={15} />
                Inspeccionar mapeo hacia API de facturación (opcional)
              </span>
              <Icon name="expand_more" size={16} className={verPayload ? 'rotate-180 transition-transform' : 'transition-transform'} />
            </button>
            {verPayload && (
              <pre className="max-h-48 overflow-auto border-t border-outline-variant bg-code-bg p-3 font-mono text-[11px] leading-relaxed text-on-surface">
                {JSON.stringify(primerPayload, null, 2)}
              </pre>
            )}
          </div>
        )}

        {/* Footer de acciones */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-[13px] text-on-surface-variant">
            Total a emitir:{' '}
            <span className="font-mono text-[15px] font-semibold tabular-nums text-on-surface">
              {pesos(totalGeneral)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="neutral"
              onClick={handleValidar}
              disabled={paso === 'validando' || paso === 'emitiendo'}
            >
              {paso === 'validando' ? <Spinner size={14} /> : <Icon name="verified_user" size={16} />}
              {paso === 'validado' ? 'Verificar de nuevo' : 'Verificar datos'}
            </Button>
            <Button
              variant="filled"
              onClick={handleEmitir}
              disabled={!todosValidos || paso !== 'validado'}
            >
              {paso === 'emitiendo' ? <Spinner size={14} /> : <Icon name="send" size={16} />}
              Emitir {pedidos.length === 1 ? 'factura' : `${pedidos.length} facturas`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

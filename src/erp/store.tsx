import * as React from 'react'
import {
  CLIENTES_INICIALES,
  HOY,
  generarDatosIniciales,
  sumarDias,
  totalesPedido,
  type Cliente,
  type EstadoSii,
  type FacturaDte,
  type Pedido,
  type TipoDte,
} from './datos'
import {
  consultarDocumentoPiloto,
  consultarEstadoPiloto,
  emitirEnPiloto,
  entregarAlReceptorPiloto,
  validarEnPiloto,
  type EstadoPiloto,
  type ResultadoValidacion,
} from './motor-dte'

export interface ErpContextValue {
  clientes: Cliente[]
  pedidos: Pedido[]
  facturas: FacturaDte[]
  foliosDisponibles: Record<TipoDte, number | null>
  estadoPiloto: EstadoPiloto
  refrescarPiloto: () => Promise<void>
  clientePorId: (id: string) => Cliente | undefined
  facturaDePedido: (pedidoId: string) => FacturaDte | undefined
  actualizarCliente: (id: string, cambios: Partial<Cliente>) => void
  cerrarPedido: (id: string) => void
  validarPedidos: (ids: string[]) => Promise<ResultadoValidacion[]>
  emitirPedidos: (ids: string[]) => Promise<FacturaDte[]>
  reiniciarDemo: () => void
}

const STORAGE_KEY = 'john-erp-demo:v2'

interface PersistedState {
  clientes: Cliente[]
  pedidos: Pedido[]
  facturas: FacturaDte[]
  proximoFolio: Record<TipoDte, number>
  foliosDisponibles: Record<TipoDte, number>
  /**
   * Prefijo de las Idempotency-Key. Se mantiene mientras dure esta tanda de datos (un doble clic
   * o un reintento no duplica) y cambia con "Reiniciar datos demo", para poder repetir la demo
   * sin que K-Invoicing devuelva la factura de un ensayo anterior.
   */
  tanda?: string
}

function nuevaTanda(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function crearEstadoInicial(): PersistedState {
  const { pedidos, facturas } = generarDatosIniciales()
  const maxOf = (tipo: TipoDte, base: number) =>
    facturas.filter((f) => f.tipo === tipo).reduce((m, f) => Math.max(m, f.folio ?? 0), base)
  return {
    tanda: nuevaTanda(),
    clientes: CLIENTES_INICIALES.map((c) => ({ ...c })),
    pedidos,
    facturas,
    proximoFolio: {
      33: maxOf(33, 90) + 1,
      34: maxOf(34, 1260) + 1,
      61: maxOf(61, 20) + 1,
      52: maxOf(52, 108) + 1,
      39: maxOf(39, 405) + 1,
    },
    foliosDisponibles: { 33: 184, 34: 412, 61: 95, 52: 140, 39: 920 },
  }
}

function cargarEstado(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return crearEstadoInicial()
    const parsed = JSON.parse(raw) as PersistedState
    if (!Array.isArray(parsed.clientes) || !Array.isArray(parsed.pedidos) || !Array.isArray(parsed.facturas)) {
      return crearEstadoInicial()
    }
    return parsed.tanda ? parsed : { ...parsed, tanda: nuevaTanda() }
  } catch {
    return crearEstadoInicial()
  }
}

function horaAhora(): string {
  const d = new Date()
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return `${HOY} ${hh}:${mm}:${ss}`
}

type AvisoErp = { title: string; description?: string; variant?: 'default' | 'success' | 'danger' | 'loading' }

const ESTADOS_RECIBIDOS = ['sent', 'accepted', 'accepted_with_reparos']
const ESTADOS_FINALES = ['accepted', 'accepted_with_reparos', 'rejected']
const SEGUIMIENTO_INTERVALO_MS = 1500
const SEGUIMIENTO_MAX_MS = 5 * 60 * 1000

const ErpContext = React.createContext<ErpContextValue | null>(null)

export function ErpProvider({
  children,
  onNotify,
  onUpdateNotify,
}: {
  children: React.ReactNode
  onNotify?: (msg: AvisoErp) => string | void
  onUpdateNotify?: (id: string, msg: AvisoErp) => void
}) {
  const [data, setData] = React.useState<PersistedState>(cargarEstado)
  const [estadoPiloto, setEstadoPiloto] = React.useState<EstadoPiloto>({ conectado: false })

  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // ignore storage quota errors
    }
  }, [data])

  const refrescarPiloto = React.useCallback(async () => {
    const est = await consultarEstadoPiloto()
    setEstadoPiloto(est)
  }, [])

  React.useEffect(() => {
    void refrescarPiloto()
  }, [refrescarPiloto])

  const clientePorId = React.useCallback(
    (id: string) => data.clientes.find((c) => c.id === id),
    [data.clientes]
  )

  const facturaDePedido = React.useCallback(
    (pedidoId: string) => data.facturas.find((f) => f.pedidoId === pedidoId),
    [data.facturas]
  )

  const actualizarCliente = React.useCallback((id: string, cambios: Partial<Cliente>) => {
    setData((prev) => ({
      ...prev,
      clientes: prev.clientes.map((c) => (c.id === id ? { ...c, ...cambios } : c)),
    }))
  }, [])

  const cerrarPedido = React.useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      pedidos: prev.pedidos.map((p) => (p.id === id && p.estado === 'abierto' ? { ...p, estado: 'por_facturar' } : p)),
    }))
  }, [])

  const validarPedidos = React.useCallback(
    async (ids: string[]): Promise<ResultadoValidacion[]> => {
      const results: ResultadoValidacion[] = []
      for (const id of ids) {
        const p = data.pedidos.find((x) => x.id === id)
        if (!p) continue
        const c = data.clientes.find((x) => x.id === p.clienteId)
        if (!c) continue
        // Sin K-Invoicing no hay validación real ni folio: se dice, no se simula.
        const sinConexion = (mensaje: string): ResultadoValidacion => ({
          pedidoId: p.id,
          ok: false,
          totales: totalesPedido(p),
          errores: [{ campo: 'api', mensaje }],
        })
        if (!estadoPiloto.conectado) {
          results.push(sinConexion('Sin conexión con K-Invoicing. Configura la API en Facturación SII.'))
          continue
        }
        try {
          results.push(await validarEnPiloto(p, c))
        } catch {
          results.push(sinConexion('No se pudo contactar a K-Invoicing. Revisa la conexión en Facturación SII.'))
        }
      }
      return results
    },
    [data.clientes, data.pedidos, estadoPiloto.conectado]
  )

  const actualizarFactura = React.useCallback((id: string, cambio: (f: FacturaDte) => FacturaDte) => {
    setData((prev) => ({ ...prev, facturas: prev.facturas.map((f) => (f.id === id ? cambio(f) : f)) }))
  }, [])

  /** POST de emisión y seguimiento del estado en K-Invoicing, con un toast que espera hasta que el SII lo recibe. */
  const seguirEmisionPiloto = React.useCallback(
    async (p: Pedido, c: Cliente, key: string): Promise<void> => {
      const aviso = (msg: AvisoErp, id?: string): string | undefined => {
        if (id && onUpdateNotify) {
          onUpdateNotify(id, msg)
          return id
        }
        return onNotify?.(msg) ?? undefined
      }
      let toastId = aviso({ title: `Emitiendo factura ${p.id}`, description: `${c.razonSocial} · en cola`, variant: 'loading' })

      const res = await emitirEnPiloto(p, c, key).catch((e: unknown) => ({
        ok: false as const,
        error: e instanceof Error ? e.message : 'Sin conexión con K-Invoicing',
        documentoId: undefined,
      }))
      if (!res.ok || res.documentoId === undefined) {
        // Se deshace la factura provisoria: la orden vuelve a quedar por facturar.
        setData((prev) => ({
          ...prev,
          pedidos: prev.pedidos.map((x) => (x.id === p.id ? { ...x, estado: 'por_facturar' } : x)),
          facturas: prev.facturas.filter((f) => f.id !== p.id),
        }))
        aviso({ title: `No se pudo emitir ${p.id}`, description: res.error, variant: 'danger' }, toastId)
        return
      }

      const documentoId = res.documentoId
      actualizarFactura(p.id, (f) => ({
        ...f,
        documentoKiId: documentoId,
        glosaSii: 'En cola en K-Invoicing',
        eventos: [...f.eventos, { titulo: 'Aceptada por K-Invoicing', detalle: `Documento #${documentoId} en cola`, hora: horaAhora(), tono: 'tonal' }],
      }))

      let ultimoEstado = 'queued'
      let entregaPedida = false
      let recibidaAvisada = false
      const inicio = Date.now()

      while (Date.now() - inicio < SEGUIMIENTO_MAX_MS) {
        await new Promise((r) => window.setTimeout(r, SEGUIMIENTO_INTERVALO_MS))
        const d = await consultarDocumentoPiloto(documentoId)
        if (!d) continue

        if (d.estado !== ultimoEstado) {
          ultimoEstado = d.estado
          const evento =
            d.estado === 'issued'
              ? { titulo: 'DTE emitido y timbrado', detalle: `Folio N° ${d.folio ?? '—'} firmado`, tono: 'tonal' as const }
              : d.estado === 'sent'
                ? { titulo: 'Recibido por el SII', detalle: `Track ID ${d.trackId ?? '—'}`, tono: 'tonal' as const }
                : d.estado === 'accepted' || d.estado === 'accepted_with_reparos'
                  ? { titulo: 'Aceptado por el SII', detalle: d.estado === 'accepted' ? 'Sin reparos' : 'Con reparos', tono: 'success' as const }
                  : d.estado === 'rejected'
                    ? { titulo: 'Rechazado por el SII', detalle: d.mensaje ?? 'Revisar en K-Invoicing', tono: 'danger' as const }
                    : null
          actualizarFactura(p.id, (f) => ({
            ...f,
            estado: (d.estado as EstadoSii) ?? f.estado,
            folio: d.folio ?? f.folio,
            trackId: d.trackId ?? f.trackId,
            glosaSii: d.mensaje ?? evento?.detalle ?? f.glosaSii,
            eventos: evento ? [...f.eventos, { ...evento, hora: horaAhora() }] : f.eventos,
          }))
        }

        if (!entregaPedida && c.email.trim() && ['issued', ...ESTADOS_RECIBIDOS].includes(d.estado)) {
          entregaPedida = true
          void entregarAlReceptorPiloto(documentoId, c.email)
        }

        if (!recibidaAvisada) {
          if (d.estado === 'rejected') {
            aviso({ title: `Factura ${p.id} rechazada por el SII`, description: d.mensaje ?? undefined, variant: 'danger' }, toastId)
            return
          }
          if (ESTADOS_RECIBIDOS.includes(d.estado)) {
            recibidaAvisada = true
            aviso(
              {
                title: `Factura N° ${d.folio ?? '—'} recibida por el SII`,
                description: `${c.razonSocial} · Track ID ${d.trackId ?? '—'}`,
                variant: 'success',
              },
              toastId
            )
          } else {
            const paso =
              d.estado === 'issued'
                ? `Folio N° ${d.folio ?? '—'} firmado · enviando al SII`
                : d.estado === 'awaiting_folios'
                  ? d.mensaje ?? 'Esperando folios'
                  : 'en cola'
            toastId = aviso({ title: `Emitiendo factura ${p.id}`, description: `${c.razonSocial} · ${paso}`, variant: 'loading' }, toastId)
          }
        }

        if (ESTADOS_FINALES.includes(d.estado)) return
      }

      if (!recibidaAvisada) {
        aviso(
          { title: `Factura ${p.id} sigue en proceso`, description: 'Revisa su estado en K-Invoicing.', variant: 'default' },
          toastId
        )
      }
    },
    [actualizarFactura, onNotify, onUpdateNotify]
  )

  const emitirPedidos = React.useCallback(
    async (ids: string[]): Promise<FacturaDte[]> => {
      const creadas: FacturaDte[] = []
      const seguimientos: Array<() => Promise<void>> = []

      if (!estadoPiloto.conectado) {
        onNotify?.({
          title: 'No se puede emitir',
          description: 'Sin conexión con K-Invoicing. Configura la API en Facturación SII.',
          variant: 'danger',
        })
        return creadas
      }

      for (const id of ids) {
        const p = data.pedidos.find((x) => x.id === id)
        if (!p || p.estado !== 'por_facturar') continue
        const c = data.clientes.find((x) => x.id === p.clienteId)
        if (!c) continue

        const tot = totalesPedido(p)
        const key = `nexo-erp-${data.tanda}-${p.id}`

        {
          // Asíncrono: la factura aparece al instante en cola y se sigue en segundo plano.
          const nueva: FacturaDte = {
            id: p.id,
            pedidoId: p.id,
            clienteId: p.clienteId,
            tipo: p.tipoDte,
            folio: null,
            fechaEmision: HOY,
            fechaVencimiento: sumarDias(HOY, 30),
            ...tot,
            estado: 'queued',
            trackId: null,
            glosaSii: 'Enviando a K-Invoicing…',
            origen: 'api_piloto',
            idempotencyKey: key,
            eventos: [
              { titulo: 'Solicitud de emisión enviada', detalle: `Orden ${p.id} enviada a K-Invoicing`, hora: horaAhora(), tono: 'tonal' },
            ],
          }
          creadas.push(nueva)
          seguimientos.push(() => seguirEmisionPiloto(p, c, key))
        }
      }

      if (creadas.length > 0) {
        const idsEmitidos = new Set(creadas.map((f) => f.pedidoId))
        setData((prev) => ({
          ...prev,
          pedidos: prev.pedidos.map((p) => (idsEmitidos.has(p.id) ? { ...p, estado: 'facturado' } : p)),
          facturas: [...creadas, ...prev.facturas.filter((f) => !idsEmitidos.has(f.pedidoId))],
        }))
      }

      // Se lanzan después de registrar las facturas, sin esperar: el diálogo se cierra de inmediato.
      for (const seguir of seguimientos) void seguir()

      return creadas
    },
    [data.clientes, data.pedidos, data.tanda, estadoPiloto.conectado, onNotify, seguirEmisionPiloto]
  )

  const reiniciarDemo = React.useCallback(() => {
    const fresh = crearEstadoInicial()
    setData(fresh)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    onNotify?.({ title: 'Datos de demostración reiniciados' })
  }, [onNotify])

  /** Folios que informa K-Invoicing; null cuando no hay conexión (no se inventan). */
  const foliosEfectivos = React.useMemo<Record<TipoDte, number | null>>(() => {
    const f = estadoPiloto.conectado ? estadoPiloto.foliosDisponibles : undefined
    const de = (t: TipoDte) => (f && typeof f[String(t)] === 'number' ? f[String(t)] : null)
    return { 33: de(33), 34: de(34), 61: de(61), 52: de(52), 39: de(39) }
  }, [estadoPiloto])

  const value = React.useMemo<ErpContextValue>(
    () => ({
      clientes: data.clientes,
      pedidos: data.pedidos,
      facturas: data.facturas,
      foliosDisponibles: foliosEfectivos,
      estadoPiloto,
      refrescarPiloto,
      clientePorId,
      facturaDePedido,
      actualizarCliente,
      cerrarPedido,
      validarPedidos,
      emitirPedidos,
      reiniciarDemo,
    }),
    [
      actualizarCliente,
      cerrarPedido,
      clientePorId,
      data.clientes,
      data.facturas,
      data.pedidos,
      emitirPedidos,
      estadoPiloto,
      facturaDePedido,
      foliosEfectivos,
      refrescarPiloto,
      reiniciarDemo,
      validarPedidos,
    ]
  )

  return <ErpContext.Provider value={value}>{children}</ErpContext.Provider>
}

export function useErp(): ErpContextValue {
  const ctx = React.useContext(ErpContext)
  if (!ctx) throw new Error('useErp must be used inside <ErpProvider>')
  return ctx
}

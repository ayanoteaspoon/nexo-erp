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
  consultarEstadoPiloto,
  emitirEnPiloto,
  validarEnPiloto,
  validarLocal,
  type EstadoPiloto,
  type ResultadoValidacion,
} from './motor-dte'

export type ModoDte = 'local' | 'piloto'

export interface ErpContextValue {
  clientes: Cliente[]
  pedidos: Pedido[]
  facturas: FacturaDte[]
  foliosDisponibles: Record<TipoDte, number>
  modoDte: ModoDte
  setModoDte: (modo: ModoDte) => void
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
}

function crearEstadoInicial(): PersistedState {
  const { pedidos, facturas } = generarDatosIniciales()
  const maxOf = (tipo: TipoDte, base: number) =>
    facturas.filter((f) => f.tipo === tipo).reduce((m, f) => Math.max(m, f.folio ?? 0), base)
  return {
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
    return parsed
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

const ErpContext = React.createContext<ErpContextValue | null>(null)

export function ErpProvider({
  children,
  onNotify,
}: {
  children: React.ReactNode
  onNotify?: (msg: { title: string; description?: string; variant?: 'default' | 'success' | 'danger' }) => void
}) {
  const [data, setData] = React.useState<PersistedState>(cargarEstado)
  const [modoDte, setModoDte] = React.useState<ModoDte>('local')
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
    if (est.conectado) {
      setModoDte('piloto')
    }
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
      const foliosTemp = { ...data.proximoFolio }
      for (const id of ids) {
        const p = data.pedidos.find((x) => x.id === id)
        if (!p) continue
        const c = data.clientes.find((x) => x.id === p.clienteId)
        if (!c) continue
        if (modoDte === 'piloto' && estadoPiloto.conectado) {
          results.push(await validarEnPiloto(p, c))
        } else {
          // Simula breve latencia de validación tributaria
          await new Promise((res) => window.setTimeout(res, 180))
          const v = validarLocal(p, c, foliosTemp)
          if (v.ok) foliosTemp[p.tipoDte] += 1
          results.push(v)
        }
      }
      return results
    },
    [data.clientes, data.pedidos, data.proximoFolio, estadoPiloto.conectado, modoDte]
  )

  const emitirPedidos = React.useCallback(
    async (ids: string[]): Promise<FacturaDte[]> => {
      const creadas: FacturaDte[] = []
      const foliosLocales = { ...data.proximoFolio }

      for (const id of ids) {
        const p = data.pedidos.find((x) => x.id === id)
        if (!p || p.estado !== 'por_facturar') continue
        const c = data.clientes.find((x) => x.id === p.clienteId)
        if (!c) continue

        const tot = totalesPedido(p)
        const key = `nexo-erp-${p.id}`

        if (modoDte === 'piloto' && estadoPiloto.conectado) {
          const res = await emitirEnPiloto(p, c, key)
          if (!res.ok) {
            onNotify?.({ title: `No se pudo emitir ${p.id}`, description: res.error, variant: 'danger' })
            continue
          }
          const nueva: FacturaDte = {
            id: p.id,
            pedidoId: p.id,
            clienteId: p.clienteId,
            tipo: p.tipoDte,
            folio: res.folio ?? null,
            fechaEmision: HOY,
            fechaVencimiento: sumarDias(HOY, 30),
            ...tot,
            estado: (res.estado as EstadoSii) ?? 'queued',
            trackId: res.trackId ?? null,
            glosaSii: 'Solicitud aceptada en ambiente de certificación SII',
            origen: 'api_piloto',
            documentoKiId: res.documentoId,
            idempotencyKey: key,
            eventos: [
              { titulo: 'Solicitud de emisión enviada', detalle: `Nota ${p.id} aceptada para timbraje`, hora: horaAhora(), tono: 'tonal' },
            ],
          }
          creadas.push(nueva)
        } else {
          const folio = foliosLocales[p.tipoDte]++
          const trackId = String(4092000000 + Math.floor(Math.random() * 899999))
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
            glosaSii: 'Procesando firma electrónica y timbre CAF…',
            origen: 'api_local',
            idempotencyKey: key,
            eventos: [
              { titulo: 'Emisión solicitada', detalle: `Nota ${p.id} enviada al motor tributario`, hora: horaAhora(), tono: 'tonal' },
            ],
          }
          creadas.push(nueva)

          // Progresión realista asíncrona: queued → issued → sent → accepted
          window.setTimeout(() => {
            setData((prev) => ({
              ...prev,
              facturas: prev.facturas.map((f) =>
                f.id === p.id
                  ? {
                      ...f,
                      folio,
                      estado: 'issued',
                      glosaSii: `Folio N° ${folio} timbrado y firmado`,
                      eventos: [
                        ...f.eventos,
                        { titulo: 'DTE emitido y timbrado', detalle: `Tipo ${p.tipoDte} · Folio N° ${folio} (CAF)`, hora: horaAhora(), tono: 'tonal' },
                      ],
                    }
                  : f
              ),
            }))
          }, 700)

          window.setTimeout(() => {
            setData((prev) => ({
              ...prev,
              facturas: prev.facturas.map((f) =>
                f.id === p.id
                  ? {
                      ...f,
                      estado: 'sent',
                      trackId,
                      glosaSii: `Sobre enviado al SII · Track ID ${trackId}`,
                      eventos: [
                        ...f.eventos,
                        { titulo: 'Enviado al SII', detalle: `EnvioDTE recibido · Track ID ${trackId}`, hora: horaAhora(), tono: 'tonal' },
                      ],
                    }
                  : f
              ),
            }))
          }, 1600)

          window.setTimeout(() => {
            setData((prev) => ({
              ...prev,
              facturas: prev.facturas.map((f) =>
                f.id === p.id
                  ? {
                      ...f,
                      estado: 'accepted',
                      glosaSii: 'EPR · Envío procesado y aceptado por el SII',
                      eventos: [
                        ...f.eventos,
                        { titulo: 'Aceptado por el SII', detalle: 'Documento tributario válido sin reparos', hora: horaAhora(), tono: 'success' },
                      ],
                    }
                  : f
              ),
            }))
            onNotify?.({
              title: `Factura ${p.tipoDte} N° ${folio} aceptada por el SII`,
              description: `${c.razonSocial} · Track ID ${trackId}`,
              variant: 'success',
            })
          }, 2800)
        }
      }

      if (creadas.length > 0) {
        const idsEmitidos = new Set(creadas.map((f) => f.pedidoId))
        setData((prev) => ({
          ...prev,
          pedidos: prev.pedidos.map((p) => (idsEmitidos.has(p.id) ? { ...p, estado: 'facturado' } : p)),
          facturas: [...creadas, ...prev.facturas.filter((f) => !idsEmitidos.has(f.pedidoId))],
          proximoFolio: foliosLocales,
          foliosDisponibles: {
            33: prev.foliosDisponibles[33] - creadas.filter((f) => f.tipo === 33).length,
            34: prev.foliosDisponibles[34] - creadas.filter((f) => f.tipo === 34).length,
            61: prev.foliosDisponibles[61] - creadas.filter((f) => f.tipo === 61).length,
            52: prev.foliosDisponibles[52] - creadas.filter((f) => f.tipo === 52).length,
            39: prev.foliosDisponibles[39] - creadas.filter((f) => f.tipo === 39).length,
          },
        }))
      }

      return creadas
    },
    [data.clientes, data.pedidos, data.proximoFolio, estadoPiloto.conectado, modoDte, onNotify]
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

  const foliosEfectivos = React.useMemo<Record<TipoDte, number>>(() => {
    if (modoDte === 'piloto' && estadoPiloto.conectado && estadoPiloto.foliosDisponibles) {
      return {
        33: estadoPiloto.foliosDisponibles['33'] ?? data.foliosDisponibles[33],
        34: estadoPiloto.foliosDisponibles['34'] ?? data.foliosDisponibles[34],
        61: estadoPiloto.foliosDisponibles['61'] ?? data.foliosDisponibles[61],
        52: estadoPiloto.foliosDisponibles['52'] ?? data.foliosDisponibles[52],
        39: estadoPiloto.foliosDisponibles['39'] ?? data.foliosDisponibles[39],
      }
    }
    return data.foliosDisponibles
  }, [data.foliosDisponibles, estadoPiloto, modoDte])

  const value = React.useMemo<ErpContextValue>(
    () => ({
      clientes: data.clientes,
      pedidos: data.pedidos,
      facturas: data.facturas,
      foliosDisponibles: foliosEfectivos,
      modoDte,
      setModoDte,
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
      modoDte,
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

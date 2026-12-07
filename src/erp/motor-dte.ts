import { HOY, sumarDias, totalesPedido, type Cliente, type Pedido, type TipoDte } from './datos'

export interface PayloadDte {
  tipo: TipoDte
  receptorRut: string
  receptorRazonSocial: string
  receptorGiro: string
  receptorDireccion: string | null
  receptorComuna: string
  receptorCiudad: string
  receptorEmail: string
  formaPago: number
  fechaVencimiento: string
  codigoVendedor: string
  lineas: Array<{
    nombreItem: string
    descripcion?: string
    codigoItem: string
    tipoCodigo: string
    cantidad: string
    unidadMedida: string
    precioUnitario: string
    indicadorExencion?: number
  }>
  referencias: Array<{
    tipoDocumento: string
    folio: string
    fecha: string
    razon: string
  }>
}

/**
 * Mapeo 1-a-1 desde una Nota de Venta + Cliente del ERP al contrato de emisión
 * de K-Invoicing (POST /api/dte/empresas/{id}/documentos).
 */
export function construirPayloadDte(pedido: Pedido, cliente: Cliente): PayloadDte {
  return {
    tipo: pedido.tipoDte,
    receptorRut: cliente.rut,
    receptorRazonSocial: cliente.razonSocial,
    receptorGiro: cliente.giro.slice(0, 40),
    receptorDireccion: cliente.direccion.trim() || null,
    receptorComuna: cliente.comuna,
    receptorCiudad: cliente.ciudad,
    receptorEmail: cliente.email,
    formaPago: 2,
    fechaVencimiento: sumarDias(HOY, 30),
    codigoVendedor: pedido.vendedor,
    lineas: pedido.lineas.map((l) => ({
      nombreItem: l.nombre,
      ...(l.descripcion ? { descripcion: l.descripcion } : {}),
      codigoItem: l.codigo,
      tipoCodigo: 'INT1',
      cantidad: String(l.cantidad),
      unidadMedida: l.unidad,
      precioUnitario: String(l.precio),
      ...(pedido.tipoDte === 34 ? { indicadorExencion: 1 } : {}),
    })),
    referencias: [
      ...(pedido.ordenCompra
        ? [{ tipoDocumento: '801', folio: pedido.ordenCompra.numero, fecha: pedido.ordenCompra.fecha, razon: 'Orden de compra del cliente' }]
        : []),
      { tipoDocumento: 'NV', folio: pedido.id, fecha: pedido.fecha, razon: 'Nota de venta ERP' },
    ],
  }
}

export interface ResultadoValidacion {
  pedidoId: string
  ok: boolean
  folioPropuesto?: number
  totales: { montoNeto: number; montoExento: number; iva: number; montoTotal: number }
  errores: Array<{ campo: string; mensaje: string }>
}

/** Validación en seco (local): comprueba los mismos campos obligatorios que exige el SII. */
export function validarLocal(
  pedido: Pedido,
  cliente: Cliente,
  proximoFolio: Record<TipoDte, number>
): ResultadoValidacion {
  const errores: Array<{ campo: string; mensaje: string }> = []
  if (!cliente.rut.trim()) errores.push({ campo: 'receptorRut', mensaje: 'Falta el RUT del cliente' })
  if (!cliente.razonSocial.trim()) errores.push({ campo: 'receptorRazonSocial', mensaje: 'Falta la razón social' })
  if (!cliente.giro.trim()) errores.push({ campo: 'receptorGiro', mensaje: 'Falta el giro comercial' })
  if (!cliente.direccion.trim()) {
    errores.push({ campo: 'receptorDireccion', mensaje: 'La dirección fiscal es obligatoria para el SII' })
  }
  if (!cliente.comuna.trim()) errores.push({ campo: 'receptorComuna', mensaje: 'Falta la comuna del receptor' })
  if (pedido.lineas.length === 0) errores.push({ campo: 'lineas', mensaje: 'La nota de venta no tiene ítems' })

  const totales = totalesPedido(pedido)
  return {
    pedidoId: pedido.id,
    ok: errores.length === 0,
    folioPropuesto: errores.length === 0 ? proximoFolio[pedido.tipoDte] : undefined,
    totales,
    errores,
  }
}

export interface EstadoPiloto {
  conectado: boolean
  url?: string
  ambiente?: string
  foliosDisponibles?: Record<string, number>
  error?: string
}

/** Consulta el proxy local (/api/ki/estado) si está configurado en .env.local. */
export async function consultarEstadoPiloto(): Promise<EstadoPiloto> {
  try {
    const r = await fetch('/api/ki/estado', { cache: 'no-store' })
    if (!r.ok) return { conectado: false, error: `HTTP ${r.status}` }
    const data = (await r.json()) as {
      conectado?: boolean
      url?: string
      estado?: { ambienteSii?: string; foliosDisponibles?: Record<string, number> }
      error?: string
    }
    if (!data.conectado) return { conectado: false, url: data.url, error: data.error }
    return {
      conectado: true,
      url: data.url,
      ambiente: data.estado?.ambienteSii ?? 'certificacion',
      foliosDisponibles: data.estado?.foliosDisponibles,
    }
  } catch {
    return { conectado: false }
  }
}

export async function validarEnPiloto(
  pedido: Pedido,
  cliente: Cliente
): Promise<ResultadoValidacion> {
  const payload = construirPayloadDte(pedido, cliente)
  const r = await fetch('/api/ki/validar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const j = (await r.json().catch(() => ({}))) as {
    emitible?: boolean
    folioPropuesto?: number
    totales?: { montoNeto: number; montoExento: number; iva: number; montoTotal: number }
    material?: { listo?: boolean; problema?: string | null }
    errores?: Array<{ campo: string; mensaje: string }>
    erroresXsd?: string[]
    error?: string
  }
  const ok = r.ok && j.emitible === true && (j.erroresXsd ?? []).length === 0
  const errores = [
    ...(j.errores ?? []),
    ...(j.erroresXsd ?? []).map((m) => ({ campo: 'xsd', mensaje: m })),
    ...(!ok && j.material?.problema ? [{ campo: 'folios', mensaje: j.material.problema }] : []),
    ...(!ok && !(j.errores?.length || j.erroresXsd?.length || j.material?.problema)
      ? [{ campo: 'api', mensaje: j.error ?? `Error HTTP ${r.status}` }]
      : []),
  ]
  return {
    pedidoId: pedido.id,
    ok,
    folioPropuesto: j.folioPropuesto,
    totales: j.totales ?? totalesPedido(pedido),
    errores,
  }
}

export async function emitirEnPiloto(
  pedido: Pedido,
  cliente: Cliente,
  idempotencyKey: string
): Promise<{
  ok: boolean
  documentoId?: number
  folio?: number | null
  estado?: string
  trackId?: string | null
  error?: string
}> {
  const payload = { ...construirPayloadDte(pedido, cliente), emitir: true, entregarAlReceptor: true }
  const r = await fetch('/api/ki/emitir', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(payload),
  })
  const j = (await r.json().catch(() => ({}))) as {
    documento?: { id: number; folio: number | null; estado: string; trackId: string | null }
    error?: string
  }
  if ((r.status === 200 || r.status === 201 || r.status === 202) && j.documento) {
    return {
      ok: true,
      documentoId: j.documento.id,
      folio: j.documento.folio,
      estado: j.documento.estado,
      trackId: j.documento.trackId,
    }
  }
  return { ok: false, error: j.error ?? `Error HTTP ${r.status}` }
}

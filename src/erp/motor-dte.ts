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
 * Mapeo 1-a-1 desde una Orden de Venta + Cliente del ERP al contrato de emisión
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
      { tipoDocumento: 'NV', folio: pedido.id, fecha: pedido.fecha, razon: 'Orden de venta ERP' },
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

export interface ConexionDirecta {
  url: string
  apiKey: string
  empresaId: string
}

const CONEXION_STORAGE_KEY = 'nexo-erp-conexion:v1'

export function leerConexionDirecta(): ConexionDirecta {
  try {
    const raw = localStorage.getItem(CONEXION_STORAGE_KEY)
    if (!raw) return { url: '', apiKey: '', empresaId: '1' }
    const p = JSON.parse(raw) as Partial<ConexionDirecta>
    return {
      url: typeof p.url === 'string' ? p.url.trim().replace(/\/+$/, '') : '',
      apiKey: typeof p.apiKey === 'string' ? p.apiKey.trim() : '',
      empresaId: typeof p.empresaId === 'string' && p.empresaId.trim() ? p.empresaId.trim() : '1',
    }
  } catch {
    return { url: '', apiKey: '', empresaId: '1' }
  }
}

export function guardarConexionDirecta(cfg: ConexionDirecta): void {
  const limpio: ConexionDirecta = {
    url: cfg.url.trim().replace(/\/+$/, ''),
    apiKey: cfg.apiKey.trim(),
    empresaId: cfg.empresaId.trim() || '1',
  }
  try {
    if (!limpio.url && !limpio.apiKey) {
      localStorage.removeItem(CONEXION_STORAGE_KEY)
    } else {
      localStorage.setItem(CONEXION_STORAGE_KEY, JSON.stringify(limpio))
    }
  } catch {
    // ignore storage errors
  }
}

export function limpiarConexionDirecta(): void {
  try {
    localStorage.removeItem(CONEXION_STORAGE_KEY)
  } catch {
    // ignore
  }
}

function tieneConexionDirecta(cfg: ConexionDirecta): boolean {
  return cfg.url.length > 0 && cfg.apiKey.length > 0
}

/**
 * Llama a K-Invoicing con la URL y la API key guardadas. Primero directo desde el
 * navegador; si el servidor no permite CORS (la llamada falla antes de responder),
 * repite la misma petición por la pasarela del servidor local de Nexo
 * (`npm run dev` / `npm run preview`), que la reenvía sin restricciones de CORS.
 * En GitHub Pages no hay pasarela: ahí sólo funciona si K-Invoicing permite CORS.
 */
let usarPasarela: boolean | null = null

async function fetchKi(cfg: ConexionDirecta, ruta: string, init: RequestInit = {}): Promise<Response> {
  const pasarela = () =>
    fetch(`./api/ki-pasarela${ruta}`, {
      ...init,
      headers: { ...(init.headers as Record<string, string> | undefined), 'X-KI-Destino': cfg.url },
    })
  if (usarPasarela) return pasarela()
  try {
    const r = await fetch(`${cfg.url}${ruta}`, init)
    usarPasarela = false
    return r
  } catch (errorDirecto) {
    const r = await pasarela().catch(() => null)
    if (r && r.headers.get('X-KI-Pasarela') === '1') {
      usarPasarela = true
      return r
    }
    throw errorDirecto
  }
}

export interface EstadoPiloto {
  conectado: boolean
  url?: string
  ambiente?: string
  foliosDisponibles?: Record<string, number>
  error?: string
  modoConexion?: 'directa' | 'proxy'
}

/** Consulta conexión directa (localStorage) si está configurada, o el proxy local (/api/ki/estado). */
export async function consultarEstadoPiloto(): Promise<EstadoPiloto> {
  const directa = leerConexionDirecta()
  if (tieneConexionDirecta(directa)) {
    try {
      const r = await fetchKi(directa, `/api/dte/empresas/${directa.empresaId}/estado`, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${directa.apiKey}`,
        },
        cache: 'no-store',
      })
      if (!r.ok) {
        return { conectado: false, url: directa.url, modoConexion: 'directa', error: `HTTP ${r.status}` }
      }
      const estado = (await r.json()) as {
        ambienteSii?: string
        foliosDisponibles?: Record<string, number>
      }
      return {
        conectado: true,
        url: directa.url,
        ambiente: estado?.ambienteSii ?? 'certificacion',
        foliosDisponibles: estado?.foliosDisponibles,
        modoConexion: 'directa',
      }
    } catch {
      return {
        conectado: false,
        url: directa.url,
        modoConexion: 'directa',
        error: 'No se pudo conectar. Si es GitHub Pages, K-Invoicing no permite CORS: abre Nexo con npm run dev.',
      }
    }
  }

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
      modoConexion: 'proxy',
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
  const directa = leerConexionDirecta()
  const r = tieneConexionDirecta(directa)
    ? await fetchKi(directa, `/api/dte/empresas/${directa.empresaId}/documentos/validar`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${directa.apiKey}`,
        },
        body: JSON.stringify(payload),
      })
    : await fetch('/api/ki/validar', {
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
  const directa = leerConexionDirecta()
  const r = tieneConexionDirecta(directa)
    ? await fetchKi(directa, `/api/dte/empresas/${directa.empresaId}/documentos`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${directa.apiKey}`,
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(payload),
      })
    : await fetch('/api/ki/emitir', {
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

export interface DocumentoPiloto {
  estado: string
  folio: number | null
  trackId: string | null
  mensaje: string | null
}

/** Detalle de un documento en K-Invoicing (GET …/documentos/{id}). Devuelve null si no se pudo consultar. */
export async function consultarDocumentoPiloto(documentoId: number): Promise<DocumentoPiloto | null> {
  const directa = leerConexionDirecta()
  try {
    const r = tieneConexionDirecta(directa)
      ? await fetchKi(directa, `/api/dte/empresas/${directa.empresaId}/documentos/${documentoId}`, {
          headers: { Accept: 'application/json', Authorization: `Bearer ${directa.apiKey}` },
          cache: 'no-store',
        })
      : await fetch(`/api/ki/documentos/${documentoId}`, { cache: 'no-store' })
    if (!r.ok) return null
    const j = (await r.json().catch(() => null)) as {
      estado?: string
      folio?: number | null
      trackId?: string | null
      emision?: { mensaje?: string | null }
      documento?: { estado?: string; folio?: number | null; trackId?: string | null }
    } | null
    const estado = j?.estado ?? j?.documento?.estado
    if (!estado) return null
    return {
      estado,
      folio: j?.folio ?? j?.documento?.folio ?? null,
      trackId: j?.trackId ?? j?.documento?.trackId ?? null,
      mensaje: j?.emision?.mensaje ?? null,
    }
  } catch {
    return null
  }
}

/**
 * Pide la entrega al receptor (PDF + XML por correo). Sólo en conexión directa:
 * en modo proxy el servidor de desarrollo ya la pide al emitir.
 */
export async function entregarAlReceptorPiloto(documentoId: number, destinatario: string): Promise<void> {
  const directa = leerConexionDirecta()
  if (!tieneConexionDirecta(directa) || !destinatario.trim()) return
  await fetchKi(directa, `/api/dte/empresas/${directa.empresaId}/documentos/${documentoId}/intercambio/entregas`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${directa.apiKey}`,
    },
    body: JSON.stringify({ destinatario: destinatario.trim() }),
  }).catch(() => {})
}

/** El PDF real (representación impresa) que genera K-Invoicing. Existe desde que el documento está emitido. */
export async function descargarPdfPiloto(documentoId: number): Promise<Blob> {
  const directa = leerConexionDirecta()
  const r = tieneConexionDirecta(directa)
    ? await fetchKi(directa, `/api/dte/empresas/${directa.empresaId}/documentos/${documentoId}/pdf`, {
        headers: { Accept: 'application/pdf', Authorization: `Bearer ${directa.apiKey}` },
        cache: 'no-store',
      })
    : await fetch(`/api/ki/pdf/${documentoId}`, { cache: 'no-store' })
  if (!r.ok) throw new Error(`K-Invoicing respondió HTTP ${r.status}`)
  const blob = await r.blob()
  if (!blob.type.includes('pdf')) throw new Error('K-Invoicing no devolvió un PDF')
  return blob
}

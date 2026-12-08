// Datos maestros del ERP genérico ("Nexo ERP") para Kolossus Asesorías SpA.
// Todos los RUT son ficticios pero con dígito verificador módulo 11 válido.

export type TipoDte = 33 | 34 | 61 | 52 | 39

export const DTE_META: Record<
  TipoDte,
  { codigo: TipoDte; corto: string; nombre: string; afectaIva: boolean; restaVenta: boolean; esTraslado?: boolean }
> = {
  33: { codigo: 33, corto: '33 · Factura', nombre: 'Factura Electrónica', afectaIva: true, restaVenta: false },
  34: { codigo: 34, corto: '34 · Exenta', nombre: 'Factura No Afecta o Exenta', afectaIva: false, restaVenta: false },
  61: { codigo: 61, corto: '61 · Nota Crédito', nombre: 'Nota de Crédito Electrónica', afectaIva: true, restaVenta: true },
  52: { codigo: 52, corto: '52 · Guía Desp.', nombre: 'Guía de Despacho Electrónica', afectaIva: false, restaVenta: false, esTraslado: true },
  39: { codigo: 39, corto: '39 · Boleta', nombre: 'Boleta Electrónica', afectaIva: true, restaVenta: false },
}

export const TIPOS_DTE_ORDEN: TipoDte[] = [33, 34, 61, 52, 39]

export interface Cliente {
  id: string
  rut: string
  razonSocial: string
  giro: string
  direccion: string
  comuna: string
  ciudad: string
  email: string
  contacto: string
}

export interface Servicio {
  codigo: string
  nombre: string
  descripcion?: string
  unidad: string
  precio: number // CLP neto entero
  linea: 'capacitacion' | 'soporte'
  tipoDte: TipoDte
}

export interface LineaPedido {
  codigo: string
  nombre: string
  descripcion?: string
  cantidad: number
  unidad: string
  precio: number
}

export type EstadoPedido = 'abierto' | 'por_facturar' | 'facturado'

export interface Pedido {
  id: string
  fecha: string // AAAA-MM-DD
  clienteId: string
  vendedor: string
  linea: 'capacitacion' | 'soporte'
  tipoDte: TipoDte
  ordenCompra?: { numero: string; fecha: string }
  lineas: LineaPedido[]
  estado: EstadoPedido
}

export type EstadoSii = 'queued' | 'issued' | 'sent' | 'accepted' | 'accepted_with_reparos' | 'rejected'

export interface FacturaDte {
  id: string // igual al pedidoId (1:1 en esta demo)
  pedidoId: string
  clienteId: string
  tipo: TipoDte
  folio: number | null
  fechaEmision: string
  fechaVencimiento: string
  montoNeto: number
  montoExento: number
  iva: number
  montoTotal: number
  estado: EstadoSii
  trackId: string | null
  glosaSii: string | null
  origen: 'historico' | 'api_local' | 'api_piloto'
  documentoKiId?: number
  idempotencyKey?: string
  eventos: Array<{
    titulo: string
    detalle: string
    hora: string
    tono: 'default' | 'tonal' | 'success' | 'warning' | 'danger'
  }>
}

export const EMPRESA = {
  razonSocial: 'Kolossus Asesorías SpA',
  rut: '76.805.234-4',
  rutApi: '76805234-4',
  giro: 'Servicios informáticos y capacitación empresarial',
  direccion: 'Av. Providencia 1208, Of. 904',
  comuna: 'Providencia',
  ciudad: 'Santiago',
}

export const HOY = '2026-12-04'

export const CLIENTES_INICIALES: Cliente[] = [
  {
    id: 'c1',
    rut: '76452318-0',
    razonSocial: 'Comercializadora Puerto Austral SpA',
    giro: 'Venta al por mayor de alimentos',
    direccion: 'Av. Presidente Ibáñez 1820',
    comuna: 'Puerto Montt',
    ciudad: 'Puerto Montt',
    email: 'dte@puertoaustral.example',
    contacto: 'Paula Navarro',
  },
  {
    id: 'c2',
    rut: '77890214-1',
    razonSocial: 'Logística Andina Ltda.',
    giro: 'Transporte y almacenaje',
    direccion: 'Camino Lo Echevers 550, Bodega 12',
    comuna: 'Quilicura',
    ciudad: 'Santiago',
    email: 'facturas@logandina.example',
    contacto: 'Rodrigo Fuentes',
  },
  {
    id: 'c3',
    rut: '96731560-5',
    razonSocial: 'Clínica Dental Bío Bío S.A.',
    giro: 'Servicios odontológicos',
    direccion: "O'Higgins 940, piso 3",
    comuna: 'Concepción',
    ciudad: 'Concepción',
    email: 'contabilidad@dentalbiobio.example',
    contacto: 'María José Sepúlveda',
  },
  {
    id: 'c4',
    rut: '76238905-3',
    razonSocial: 'Constructora Cerro Alto SpA',
    giro: 'Construcción de edificios',
    direccion: 'Av. Apoquindo 4499, of. 702',
    comuna: 'Las Condes',
    ciudad: 'Santiago',
    email: 'dte@cerroalto.example',
    contacto: 'Felipe Araya',
  },
  {
    id: 'c5',
    rut: '78114672-2',
    razonSocial: 'Viña Valle del Limarí Ltda.',
    giro: 'Elaboración de vinos',
    direccion: 'Ruta D-43 km 12',
    comuna: 'Ovalle',
    ciudad: 'Ovalle',
    email: 'administracion@vinalimari.example',
    contacto: 'Javiera Rojas',
  },
  {
    id: 'c6',
    rut: '76990431-K',
    razonSocial: 'Retail Norte Grande SpA',
    giro: 'Comercio al por menor',
    direccion: 'Av. Grecia 1450',
    comuna: 'Antofagasta',
    ciudad: 'Antofagasta',
    email: 'proveedores@nortegrande.example',
    contacto: 'Ignacio Tapia',
  },
  {
    id: 'c7',
    rut: '77215894-7',
    razonSocial: 'Agrícola Los Maitenes Ltda.',
    giro: 'Cultivo de frutas',
    direccion: 'Parcela 14, camino a Doñihue',
    comuna: 'Rancagua',
    ciudad: 'Rancagua',
    email: 'pagos@losmaitenes.example',
    contacto: 'Héctor Valenzuela',
  },
  {
    id: 'c8',
    rut: '79540187-3',
    razonSocial: 'Inmobiliaria Costa Serena S.A.',
    giro: 'Actividades inmobiliarias',
    direccion: 'Av. San Martín 820',
    comuna: 'Viña del Mar',
    ciudad: 'Viña del Mar',
    email: 'ayano@teaspoon.cl',
    contacto: 'Daniela Muñoz',
  },
  {
    // Ficha incompleta a propósito: permite demostrar cómo la validación previa
    // evita gastar un folio si falta la dirección fiscal, y luego corregirla en Clientes.
    id: 'c9',
    rut: '76318452-8',
    razonSocial: 'Transportes Pehuén SpA',
    giro: 'Transporte de carga por carretera',
    direccion: '',
    comuna: 'Temuco',
    ciudad: 'Temuco',
    email: 'ayano@teaspoon.cl',
    contacto: 'Nicolás Lagos',
  },
]

export const SERVICIOS: Servicio[] = [
  {
    codigo: 'CAP-EXC-02',
    nombre: 'Curso Excel avanzado para finanzas',
    descripcion: '16 horas, modalidad presencial',
    unidad: 'PART',
    precio: 85000,
    linea: 'capacitacion',
    tipoDte: 34,
  },
  {
    codigo: 'CAP-PBI-01',
    nombre: 'Curso Power BI: tableros de gestión',
    descripcion: '24 horas, modalidad online en vivo',
    unidad: 'PART',
    precio: 120000,
    linea: 'capacitacion',
    tipoDte: 34,
  },
  {
    codigo: 'CAP-CIB-01',
    nombre: 'Taller de ciberseguridad para usuarios',
    descripcion: '8 horas, phishing y buenas prácticas',
    unidad: 'PART',
    precio: 45000,
    linea: 'capacitacion',
    tipoDte: 34,
  },
  {
    codigo: 'CAP-SQL-01',
    nombre: 'Curso SQL para analistas',
    descripcion: '20 horas, modalidad mixta',
    unidad: 'PART',
    precio: 98000,
    linea: 'capacitacion',
    tipoDte: 34,
  },
  {
    codigo: 'CAP-ERP-03',
    nombre: 'Capacitación usuarios clave ERP',
    descripcion: '12 horas, en dependencias del cliente',
    unidad: 'PART',
    precio: 70000,
    linea: 'capacitacion',
    tipoDte: 34,
  },
  {
    codigo: 'SOP-MES-01',
    nombre: 'Mesa de ayuda TI (plan mensual)',
    descripcion: 'Hasta 40 tickets, SLA 8x5',
    unidad: 'MES',
    precio: 450000,
    linea: 'soporte',
    tipoDte: 33,
  },
  {
    codigo: 'SOP-HRS-01',
    nombre: 'Horas de soporte en terreno',
    descripcion: 'Asistencia presencial por hora',
    unidad: 'HR',
    precio: 32000,
    linea: 'soporte',
    tipoDte: 33,
  },
  {
    codigo: 'PRY-INT-02',
    nombre: 'Integración de sistemas empresariales',
    descripcion: 'Hito de desarrollo e integración',
    unidad: 'HITO',
    precio: 1250000,
    linea: 'soporte',
    tipoDte: 33,
  },
]

const VENDEDORES = ['Camila Rojas', 'Tomás Herrera', 'Valentina Soto']

function prng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

function pad(n: number, w = 2) {
  return String(n).padStart(w, '0')
}

export function sumarDias(iso: string, dias: number): string {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

export function netoPedido(p: Pedido): number {
  return p.lineas.reduce((s, l) => s + l.cantidad * l.precio, 0)
}

export function totalesPedido(p: Pedido) {
  const base = netoPedido(p)
  if (p.tipoDte === 34) {
    return { montoNeto: 0, montoExento: base, iva: 0, montoTotal: base }
  }
  if (p.tipoDte === 52) {
    return { montoNeto: base, montoExento: 0, iva: 0, montoTotal: base }
  }
  const iva = Math.round(base * 0.19)
  return { montoNeto: base, montoExento: 0, iva, montoTotal: base + iva }
}

export function generarDatosIniciales(): { pedidos: Pedido[]; facturas: FacturaDte[] } {
  const r = prng(20261204)
  const pedidos: Pedido[] = []
  const facturas: FacturaDte[] = []
  let folio34 = 1210
  let folio33 = 61

  const meses = [
    { y: 2026, m: 7, n: 8 },
    { y: 2026, m: 8, n: 10 },
    { y: 2026, m: 9, n: 11 },
    { y: 2026, m: 10, n: 13 },
    { y: 2026, m: 11, n: 14 },
  ]

  const clientesValidos = CLIENTES_INICIALES.filter((c) => c.direccion.length > 0)

  for (const { y, m, n } of meses) {
    for (let i = 0; i < n; i++) {
      const dia = 1 + Math.floor(r() * 27)
      const fecha = `${y}-${pad(m)}-${pad(dia)}`
      const svc = SERVICIOS[Math.floor(r() * SERVICIOS.length)]
      const cli = clientesValidos[Math.floor(r() * clientesValidos.length)]
      const min = svc.linea === 'capacitacion' ? 6 : 1
      const max = svc.linea === 'capacitacion' ? 18 : svc.unidad === 'HR' ? 16 : 1
      const cantidad = min + Math.floor(r() * (max - min + 1))

      pedidos.push({
        id: '',
        fecha,
        clienteId: cli.id,
        vendedor: VENDEDORES[Math.floor(r() * VENDEDORES.length)],
        linea: svc.linea,
        tipoDte: svc.tipoDte,
        lineas: [
          {
            codigo: svc.codigo,
            nombre: svc.nombre,
            descripcion: svc.descripcion,
            cantidad,
            unidad: svc.unidad,
            precio: svc.precio,
          },
        ],
        estado: 'facturado',
      })
    }
  }

  pedidos.sort((a, b) => a.fecha.localeCompare(b.fecha))
  pedidos.forEach((p, idx) => {
    p.id = `NV-${1040 + idx}`
    const folio = p.tipoDte === 34 ? folio34++ : folio33++
    const fechaEmision = sumarDias(p.fecha, 1)
    const tot = totalesPedido(p)
    const trackId = String(4018000000 + idx * 173 + folio)
    facturas.push({
      id: p.id,
      pedidoId: p.id,
      clienteId: p.clienteId,
      tipo: p.tipoDte,
      folio,
      fechaEmision,
      fechaVencimiento: sumarDias(fechaEmision, 30),
      ...tot,
      estado: 'accepted',
      trackId,
      glosaSii: 'EPR · Envío procesado y aceptado por el SII',
      origen: 'historico',
      eventos: [
        { titulo: 'Orden de venta cerrada', detalle: `Orden ${p.id} aprobada para facturación`, hora: `${p.fecha} 17:10`, tono: 'default' },
        { titulo: 'DTE emitido y timbrado', detalle: `Tipo ${p.tipoDte} · Folio N° ${folio}`, hora: `${fechaEmision} 09:14`, tono: 'tonal' },
        { titulo: 'Enviado al SII', detalle: `Track ID ${trackId}`, hora: `${fechaEmision} 09:15`, tono: 'tonal' },
        { titulo: 'Aceptado por el SII', detalle: 'Documento tributario válido sin reparos', hora: `${fechaEmision} 09:17`, tono: 'success' },
      ],
    })
  })

  // Documentos operacionales complementarios (Notas de Crédito 61, Guías de Despacho 52 y Boletas 39)
  // para reflejar un Libro de Ventas / RCV real de operación mensual.
  const extras: Array<{
    id: string
    pedidoId: string
    clienteId: string
    tipo: TipoDte
    folio: number
    fecha: string
    montoNeto: number
    montoExento: number
    iva: number
    montoTotal: number
    glosa: string
  }> = [
    // Notas de crédito (61) — anulaciones / descuentos comerciales
    { id: 'NC-18', pedidoId: 'NV-1052', clienteId: 'c1', tipo: 61, folio: 18, fecha: '2026-08-21', montoNeto: 192000, montoExento: 0, iva: 36480, montoTotal: 228480, glosa: 'Anulación parcial horas soporte' },
    { id: 'NC-19', pedidoId: 'NV-1071', clienteId: 'c4', tipo: 61, folio: 19, fecha: '2026-10-14', montoNeto: 0, montoExento: 170000, iva: 0, montoTotal: 170000, glosa: 'Descuento por ajuste de asistentes curso' },
    { id: 'NC-20', pedidoId: 'NV-1088', clienteId: 'c8', tipo: 61, folio: 20, fecha: '2026-11-22', montoNeto: 250000, montoExento: 0, iva: 47500, montoTotal: 297500, glosa: 'Nota de crédito por ajuste de hito' },
    { id: 'NC-21', pedidoId: 'NV-1092', clienteId: 'c2', tipo: 61, folio: 21, fecha: '2026-12-02', montoNeto: 128000, montoExento: 0, iva: 24320, montoTotal: 152320, glosa: 'Rebaja comercial por SLA noviembre' },
    // Guías de despacho (52) — traslado de equipamiento en terreno / proyectos
    { id: 'GD-104', pedidoId: 'GD-104', clienteId: 'c2', tipo: 52, folio: 104, fecha: '2026-09-10', montoNeto: 640000, montoExento: 0, iva: 0, montoTotal: 640000, glosa: 'Despacho servidores respaldo bodega Quilicura' },
    { id: 'GD-105', pedidoId: 'GD-105', clienteId: 'c4', tipo: 52, folio: 105, fecha: '2026-10-19', montoNeto: 480000, montoExento: 0, iva: 0, montoTotal: 480000, glosa: 'Traslado kits networking obra Las Condes' },
    { id: 'GD-106', pedidoId: 'GD-106', clienteId: 'c6', tipo: 52, folio: 106, fecha: '2026-11-12', montoNeto: 390000, montoExento: 0, iva: 0, montoTotal: 390000, glosa: 'Equipos capacitación presencial Antofagasta' },
    { id: 'GD-107', pedidoId: 'GD-107', clienteId: 'c8', tipo: 52, folio: 107, fecha: '2026-12-02', montoNeto: 520000, montoExento: 0, iva: 0, montoTotal: 520000, glosa: 'Guía pendiente de facturar · Equipos sala de ventas' },
    { id: 'GD-108', pedidoId: 'GD-108', clienteId: 'c1', tipo: 52, folio: 108, fecha: '2026-12-03', montoNeto: 310000, montoExento: 0, iva: 0, montoTotal: 310000, glosa: 'Guía pendiente de facturar · Material curso presencial' },
    // Boletas electrónicas (39) — inscripciones directas / talleres abiertos
    { id: 'BOL-401', pedidoId: 'BOL-401', clienteId: 'c3', tipo: 39, folio: 401, fecha: '2026-09-25', montoNeto: 185000, montoExento: 0, iva: 35150, montoTotal: 220150, glosa: 'Resumen diario boletas · Talleres abiertos' },
    { id: 'BOL-402', pedidoId: 'BOL-402', clienteId: 'c5', tipo: 39, folio: 402, fecha: '2026-10-28', montoNeto: 240000, montoExento: 0, iva: 45600, montoTotal: 285600, glosa: 'Resumen diario boletas · Licencias individuales' },
    { id: 'BOL-403', pedidoId: 'BOL-403', clienteId: 'c7', tipo: 39, folio: 403, fecha: '2026-11-19', montoNeto: 310000, montoExento: 0, iva: 58900, montoTotal: 368900, glosa: 'Resumen diario boletas · Talleres abiertos' },
    { id: 'BOL-404', pedidoId: 'BOL-404', clienteId: 'c1', tipo: 39, folio: 404, fecha: '2026-12-01', montoNeto: 195000, montoExento: 0, iva: 37050, montoTotal: 232050, glosa: 'Inscripciones directas webinar diciembre' },
    { id: 'BOL-405', pedidoId: 'BOL-405', clienteId: 'c3', tipo: 39, folio: 405, fecha: '2026-12-03', montoNeto: 145000, montoExento: 0, iva: 27550, montoTotal: 172550, glosa: 'Soporte puntual remoto' },
    // Facturas ya emitidas en diciembre para que el período actual tenga actividad real
    { id: 'NV-1098', pedidoId: 'NV-1098', clienteId: 'c4', tipo: 33, folio: folio33++, fecha: '2026-12-01', montoNeto: 950000, montoExento: 0, iva: 180500, montoTotal: 1130500, glosa: 'EPR · Envío procesado y aceptado por el SII' },
    { id: 'NV-1099', pedidoId: 'NV-1099', clienteId: 'c1', tipo: 34, folio: folio34++, fecha: '2026-12-02', montoNeto: 0, montoExento: 1020000, iva: 0, montoTotal: 1020000, glosa: 'EPR · Envío procesado y aceptado por el SII' },
  ]

  extras.forEach((ex, i) => {
    const trackId = String(4085000000 + i * 241 + ex.folio)
    facturas.push({
      id: ex.id,
      pedidoId: ex.pedidoId,
      clienteId: ex.clienteId,
      tipo: ex.tipo,
      folio: ex.folio,
      fechaEmision: ex.fecha,
      fechaVencimiento: sumarDias(ex.fecha, 30),
      montoNeto: ex.montoNeto,
      montoExento: ex.montoExento,
      iva: ex.iva,
      montoTotal: ex.montoTotal,
      estado: 'accepted',
      trackId,
      glosaSii: ex.glosa,
      origen: 'historico',
      eventos: [
        { titulo: 'Documento generado en ERP', detalle: `${DTE_META[ex.tipo].nombre} · Ref. ${ex.pedidoId}`, hora: `${ex.fecha} 10:05`, tono: 'default' },
        { titulo: 'DTE emitido y timbrado', detalle: `Tipo ${ex.tipo} · Folio N° ${ex.folio}`, hora: `${ex.fecha} 10:06`, tono: 'tonal' },
        { titulo: 'Enviado al SII', detalle: `Track ID ${trackId}`, hora: `${ex.fecha} 10:06`, tono: 'tonal' },
        { titulo: 'Aceptado por el SII', detalle: ex.glosa, hora: `${ex.fecha} 10:08`, tono: 'success' },
      ],
    })
  })

  facturas.sort((a, b) => b.fechaEmision.localeCompare(a.fechaEmision) || (b.folio ?? 0) - (a.folio ?? 0))

  // Diciembre: órdenes de venta listas para facturar hoy + abiertas en curso.
  const diciembre: Pedido[] = [
    {
      id: 'NV-1100',
      fecha: '2026-12-01',
      clienteId: 'c3',
      vendedor: 'Valentina Soto',
      linea: 'capacitacion',
      tipoDte: 34,
      ordenCompra: { numero: 'OC-2026-311', fecha: '2026-11-28' },
      lineas: [
        { codigo: 'CAP-CIB-01', nombre: 'Taller de ciberseguridad para usuarios', descripcion: '8 horas, phishing y buenas prácticas', cantidad: 18, unidad: 'PART', precio: 45000 },
        { codigo: 'CAP-ERP-03', nombre: 'Capacitación usuarios clave ERP', descripcion: 'Módulo jefaturas', cantidad: 5, unidad: 'PART', precio: 70000 },
      ],
      estado: 'por_facturar',
    },
    {
      id: 'NV-1101',
      fecha: '2026-12-01',
      clienteId: 'c2',
      vendedor: 'Camila Rojas',
      linea: 'capacitacion',
      tipoDte: 34,
      ordenCompra: { numero: '7710', fecha: '2026-11-27' },
      lineas: [
        { codigo: 'CAP-PBI-01', nombre: 'Curso Power BI: tableros de gestión', descripcion: '24 horas, modalidad online en vivo', cantidad: 9, unidad: 'PART', precio: 120000 },
      ],
      estado: 'por_facturar',
    },
    {
      id: 'NV-1102',
      fecha: '2026-12-02',
      clienteId: 'c8',
      vendedor: 'Camila Rojas',
      linea: 'soporte',
      tipoDte: 33,
      ordenCompra: { numero: 'OC-1559', fecha: '2026-11-30' },
      lineas: [
        { codigo: 'SOP-MES-01', nombre: 'Mesa de ayuda TI (plan mensual)', descripcion: 'Diciembre 2026 · SLA 8x5', cantidad: 1, unidad: 'MES', precio: 450000 },
        { codigo: 'SOP-HRS-01', nombre: 'Horas de soporte en terreno', descripcion: 'Migración sala de ventas', cantidad: 6, unidad: 'HR', precio: 32000 },
      ],
      estado: 'por_facturar',
    },
    {
      id: 'NV-1103',
      fecha: '2026-12-02',
      clienteId: 'c5',
      vendedor: 'Tomás Herrera',
      linea: 'capacitacion',
      tipoDte: 34,
      lineas: [
        { codigo: 'CAP-ERP-03', nombre: 'Capacitación usuarios clave ERP', descripcion: '12 horas, en dependencias del cliente', cantidad: 7, unidad: 'PART', precio: 70000 },
      ],
      estado: 'por_facturar',
    },
    {
      id: 'NV-1104',
      fecha: '2026-12-03',
      clienteId: 'c6',
      vendedor: 'Valentina Soto',
      linea: 'capacitacion',
      tipoDte: 34,
      ordenCompra: { numero: 'PO-88213', fecha: '2026-12-01' },
      lineas: [
        { codigo: 'CAP-SQL-01', nombre: 'Curso SQL para analistas', descripcion: '20 horas, modalidad mixta', cantidad: 10, unidad: 'PART', precio: 98000 },
      ],
      estado: 'por_facturar',
    },
    {
      id: 'NV-1105',
      fecha: '2026-12-03',
      clienteId: 'c9',
      vendedor: 'Tomás Herrera',
      linea: 'capacitacion',
      tipoDte: 34,
      lineas: [
        { codigo: 'CAP-CIB-01', nombre: 'Taller de ciberseguridad para usuarios', descripcion: '8 horas, conductores y despacho', cantidad: 12, unidad: 'PART', precio: 45000 },
      ],
      estado: 'por_facturar',
    },
    {
      id: 'NV-1106',
      fecha: '2026-12-03',
      clienteId: 'c1',
      vendedor: 'Valentina Soto',
      linea: 'capacitacion',
      tipoDte: 34,
      ordenCompra: { numero: '45-2026-0917', fecha: '2026-12-01' },
      lineas: [
        { codigo: 'CAP-EXC-02', nombre: 'Curso Excel avanzado para finanzas', descripcion: '16 horas, modalidad presencial', cantidad: 14, unidad: 'PART', precio: 85000 },
      ],
      estado: 'por_facturar',
    },
    {
      id: 'NV-1109',
      fecha: '2026-12-04',
      clienteId: 'c8',
      vendedor: 'Camila Rojas',
      linea: 'soporte',
      tipoDte: 33,
      ordenCompra: { numero: 'OC-1604', fecha: '2026-12-02' },
      lineas: [
        { codigo: 'SOP-MES-01', nombre: 'Mesa de ayuda TI (plan mensual)', descripcion: 'Diciembre 2026 · SLA 8x5', cantidad: 1, unidad: 'MES', precio: 450000 },
        { codigo: 'SOP-HRS-01', nombre: 'Horas de soporte en terreno', descripcion: 'Puesta en marcha sucursal', cantidad: 4, unidad: 'HR', precio: 32000 },
      ],
      estado: 'por_facturar',
    },
    {
      id: 'NV-1107',
      fecha: '2026-12-04',
      clienteId: 'c4',
      vendedor: 'Camila Rojas',
      linea: 'soporte',
      tipoDte: 33,
      lineas: [
        { codigo: 'PRY-INT-02', nombre: 'Integración de sistemas empresariales', descripcion: 'Hito 2 de 3: cierre de ciclo tributario', cantidad: 1, unidad: 'HITO', precio: 1250000 },
      ],
      estado: 'abierto',
    },
    {
      id: 'NV-1108',
      fecha: '2026-12-04',
      clienteId: 'c7',
      vendedor: 'Tomás Herrera',
      linea: 'capacitacion',
      tipoDte: 34,
      lineas: [
        { codigo: 'CAP-PBI-01', nombre: 'Curso Power BI: tableros de gestión', descripcion: 'En curso hasta el 18-12', cantidad: 8, unidad: 'PART', precio: 120000 },
      ],
      estado: 'abierto',
    },
  ]

  return { pedidos: [...pedidos, ...diciembre], facturas }
}

const fmtClp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
export const pesos = (n: number) => fmtClp.format(n)

export function formatFecha(iso: string | null | undefined): string {
  if (!iso) return '—'
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${d}-${m}-${y}`
}

export const NOMBRE_TIPO_DTE: Record<TipoDte, string> = {
  33: 'Factura electrónica (33)',
  34: 'Factura exenta (34)',
  61: 'Nota de crédito (61)',
  52: 'Guía de despacho (52)',
  39: 'Boleta electrónica (39)',
}

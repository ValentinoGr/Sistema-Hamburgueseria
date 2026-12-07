import type {
  CierreCaja,
  DashboardDia,
  ExtraPedido,
  GrillaDiaHora,
  InformeCancelaciones,
  InformeEntrega,
  InformeProductos,
  ProductoVendido,
  RangoFechas,
  ResumenComparado,
  ResumenPeriodo,
  TiemposCocina,
  VentaPorEntrega,
  VentaPorMedio,
} from '../tipos/informes'
import type { MedioPago, MotivoCancelacion, PedidoPersonal, TipoEntrega } from '../tipos/pedido'
import { estaEnCurso, MOTIVOS } from '../utilidades/etiquetas'
import { diasDelRango, sumarDias } from '../utilidades/fechas'
import { esperar } from '../utilidades/tiempo'
import { leerCatalogo } from './catalogoSimulado'
import { hoyComercial } from './local'
import { leerLocal } from './localSimulado'
import { leerPedidos } from './pedidosSimulados'

// TEMPORAL: todo este archivo simula la API de informes. En el back real, cada función es un endpoint que calcula
// con queries agregadas de Prisma (GET /api/informes/resumen?desde=&hasta=, /cierre-caja?fecha=, /medios-pago, etc.)
// y el front solo recibe el resultado. Acá se calcula a mano sobre los pedidos guardados.
//
// La regla de qué es una venta vive en un único lugar: `esVenta`. Los informes agrupan por `fecha` (día comercial).

const esVenta = (pedido: PedidoPersonal) => pedido.estado === 'ENTREGADO'
const noCancelado = (pedido: PedidoPersonal) => pedido.estado !== 'CANCELADO'

function pedidosDelRango({ desde, hasta }: RangoFechas): PedidoPersonal[] {
  return leerPedidos().filter((pedido) => pedido.fecha >= desde && pedido.fecha <= hasta)
}

function suma(pedidos: PedidoPersonal[], campo: 'total' | 'subtotal' | 'costoEnvio'): number {
  return pedidos.reduce((acumulado, pedido) => acumulado + pedido[campo], 0)
}

function promedio(total: number, cantidad: number): number {
  return cantidad === 0 ? 0 : Math.round(total / cantidad)
}

// ---- Dashboard del día ----

function ventasPorMedio(ventas: PedidoPersonal[]): VentaPorMedio[] {
  const total = suma(ventas, 'total')
  const medios: MedioPago[] = ['EFECTIVO', 'TRANSFERENCIA', 'MERCADO_PAGO']
  return medios
    .map((medioPago) => {
      const delMedio = ventas.filter((pedido) => pedido.medioPago === medioPago)
      const monto = suma(delMedio, 'total')
      return { medioPago, pedidos: delMedio.length, monto, porcentaje: total === 0 ? 0 : Math.round((monto / total) * 100) }
    })
    .filter((venta) => venta.pedidos > 0)
}

function ventasPorEntrega(ventas: PedidoPersonal[]): VentaPorEntrega[] {
  const tipos: TipoEntrega[] = ['DELIVERY', 'RETIRO']
  return tipos.map((tipoEntrega) => {
    const delTipo = ventas.filter((pedido) => pedido.tipoEntrega === tipoEntrega)
    return { tipoEntrega, pedidos: delTipo.length, monto: suma(delTipo, 'total') }
  })
}

// El producto de cada categoría, para poder filtrar. Se busca por nombre: los pedidos guardan el nombre de ese momento.
function categoriaDe(nombreProducto: string): string | null {
  const catalogo = leerCatalogo()
  const producto = catalogo.productos.find((p) => p.nombre === nombreProducto)
  return catalogo.categorias.find((c) => c.id === producto?.categoriaId)?.nombre ?? null
}

function productosVendidos(ventas: PedidoPersonal[]): ProductoVendido[] {
  const porNombre = new Map<string, ProductoVendido>()
  for (const pedido of ventas) {
    for (const item of pedido.items) {
      const actual = porNombre.get(item.nombreProducto) ?? {
        nombre: item.nombreProducto,
        categoria: categoriaDe(item.nombreProducto),
        unidades: 0,
        facturacion: 0,
      }
      actual.unidades += item.cantidad
      actual.facturacion += item.precioTotal
      porNombre.set(item.nombreProducto, actual)
    }
  }
  return [...porNombre.values()].sort((a, b) => b.unidades - a.unidades)
}

export async function obtenerDashboardDia(): Promise<DashboardDia> {
  await esperar(300)
  const fecha = hoyComercial()
  const delDia = pedidosDelRango({ desde: fecha, hasta: fecha })
  const ventas = delDia.filter(esVenta)
  return {
    fecha,
    pedidos: delDia.filter(noCancelado).length,
    enCurso: delDia.filter((pedido) => estaEnCurso(pedido.estado)).length,
    entregados: ventas.length,
    cancelados: delDia.length - delDia.filter(noCancelado).length,
    facturacion: suma(ventas, 'total'),
    ticketPromedio: promedio(suma(ventas, 'total'), ventas.length),
    masVendidos: productosVendidos(ventas).slice(0, 5),
    porMedioPago: ventasPorMedio(ventas),
    porEntrega: ventasPorEntrega(ventas),
  }
}

// ---- 1. Resumen por período ----

function resumir(pedidos: PedidoPersonal[]): ResumenPeriodo {
  const ventas = pedidos.filter(esVenta)
  return {
    pedidos: ventas.length,
    facturacionProductos: suma(ventas, 'subtotal'),
    envios: suma(ventas, 'costoEnvio'),
    total: suma(ventas, 'total'),
    ticketPromedio: promedio(suma(ventas, 'total'), ventas.length),
    cancelados: pedidos.filter((pedido) => pedido.estado === 'CANCELADO').length,
    enCurso: pedidos.filter((pedido) => estaEnCurso(pedido.estado)).length,
  }
}

export async function obtenerResumen(rango: RangoFechas): Promise<ResumenComparado> {
  await esperar(300)
  // El período anterior dura lo mismo y termina el día antes de que empiece este
  const dias = diasDelRango(rango.desde, rango.hasta)
  const rangoAnterior = { desde: sumarDias(rango.desde, -dias), hasta: sumarDias(rango.desde, -1) }
  return { actual: resumir(pedidosDelRango(rango)), anterior: resumir(pedidosDelRango(rangoAnterior)), rangoAnterior }
}

// ---- 2. Cierre de caja ----

export async function obtenerCierreCaja(fecha: string): Promise<CierreCaja> {
  await esperar(300)
  const delDia = pedidosDelRango({ desde: fecha, hasta: fecha }).filter(noCancelado)
  const pendientes = delDia.filter((pedido) => pedido.estadoPago === 'PENDIENTE' && pedido.medioPago !== 'EFECTIVO')
  const confirmadas = (medio: MedioPago) =>
    suma(delDia.filter((pedido) => pedido.medioPago === medio && pedido.estadoPago === 'CONFIRMADO'), 'total')
  return {
    fecha,
    pedidosEntregados: delDia.filter(esVenta).length,
    // El efectivo se cuenta cuando el pedido se entregó y se cobró
    efectivoEsperado: suma(delDia.filter((pedido) => pedido.medioPago === 'EFECTIVO' && esVenta(pedido) && pedido.estadoPago === 'CONFIRMADO'), 'total'),
    transferenciasConfirmadas: confirmadas('TRANSFERENCIA'),
    mercadoPago: confirmadas('MERCADO_PAGO'),
    transferenciasPendientes: {
      monto: suma(pendientes, 'total'),
      pedidos: pendientes.map(({ numero, clienteNombre, medioPago, total }) => ({ numero, clienteNombre, medioPago, total })),
    },
  }
}

// ---- 3. Por medio de pago ----

export async function obtenerPorMedioPago(rango: RangoFechas): Promise<VentaPorMedio[]> {
  await esperar(300)
  return ventasPorMedio(pedidosDelRango(rango).filter(esVenta))
}

// ---- 4. Productos más vendidos ----

export async function obtenerProductos(rango: RangoFechas): Promise<InformeProductos> {
  await esperar(300)
  const ventas = pedidosDelRango(rango).filter(esVenta)
  const productos = productosVendidos(ventas)

  const extras = new Map<string, ExtraPedido>()
  for (const pedido of ventas) {
    for (const item of pedido.items) {
      for (const extra of item.extras) {
        const actual = extras.get(extra.nombre) ?? { nombre: extra.nombre, cantidad: 0, monto: 0 }
        actual.cantidad += item.cantidad
        actual.monto += extra.precio * item.cantidad
        extras.set(extra.nombre, actual)
      }
    }
  }

  // Los que menos se venden: todos los productos activos, también los que no vendieron nada
  const catalogo = leerCatalogo()
  const todos: ProductoVendido[] = catalogo.productos
    .filter((producto) => producto.activo)
    .map((producto) => ({
      nombre: producto.nombre,
      categoria: catalogo.categorias.find((categoria) => categoria.id === producto.categoriaId)?.nombre ?? null,
      unidades: productos.find((vendido) => vendido.nombre === producto.nombre)?.unidades ?? 0,
      facturacion: productos.find((vendido) => vendido.nombre === producto.nombre)?.facturacion ?? 0,
    }))
    .sort((a, b) => a.unidades - b.unidades)

  return {
    categorias: catalogo.categorias.map((categoria) => categoria.nombre),
    productos,
    extras: [...extras.values()].sort((a, b) => b.cantidad - a.cantidad),
    casiSinVentas: todos.slice(0, 5),
  }
}

// ---- 5. Por día y hora ----

const FRANJAS = [
  { etiqueta: 'Hasta 12', desde: 0, hasta: 12 },
  { etiqueta: '12 a 14', desde: 12, hasta: 14 },
  { etiqueta: '14 a 18', desde: 14, hasta: 18 },
  { etiqueta: '18 a 20', desde: 18, hasta: 20 },
  { etiqueta: '20 a 22', desde: 20, hasta: 22 },
  { etiqueta: '22 a 24', desde: 22, hasta: 24 },
]
const DIAS_GRILLA = [
  { nombre: 'Lunes', numero: 1 },
  { nombre: 'Martes', numero: 2 },
  { nombre: 'Miércoles', numero: 3 },
  { nombre: 'Jueves', numero: 4 },
  { nombre: 'Viernes', numero: 5 },
  { nombre: 'Sábado', numero: 6 },
  { nombre: 'Domingo', numero: 0 },
]

export async function obtenerDiaHora(rango: RangoFechas): Promise<GrillaDiaHora> {
  await esperar(300)
  const pedidos = pedidosDelRango(rango).filter(noCancelado)
  const filas = DIAS_GRILLA.map(({ nombre, numero }) => ({
    dia: nombre,
    valores: FRANJAS.map(
      ({ desde, hasta }) =>
        pedidos.filter((pedido) => {
          const momento = new Date(pedido.creadoEn)
          return momento.getDay() === numero && momento.getHours() >= desde && momento.getHours() < hasta
        }).length,
    ),
  }))
  return { franjas: FRANJAS.map((franja) => franja.etiqueta), filas, maximo: Math.max(0, ...filas.flatMap((fila) => fila.valores)) }
}

// ---- 6. Delivery vs retiro y por zona ----

export async function obtenerEntrega(rango: RangoFechas): Promise<InformeEntrega> {
  await esperar(300)
  const ventas = pedidosDelRango(rango).filter(esVenta)
  const porZona = new Map<string, { zona: string; pedidos: number; envioCobrado: number }>()
  for (const pedido of ventas.filter((p) => p.zona)) {
    const nombre = pedido.zona?.nombre ?? ''
    const actual = porZona.get(nombre) ?? { zona: nombre, pedidos: 0, envioCobrado: 0 }
    actual.pedidos += 1
    actual.envioCobrado += pedido.costoEnvio
    porZona.set(nombre, actual)
  }
  return { porEntrega: ventasPorEntrega(ventas), porZona: [...porZona.values()].sort((a, b) => b.pedidos - a.pedidos) }
}

// ---- 7. Tiempos de cocina ----

function minutosEntre(pedido: PedidoPersonal, hasta: 'LISTO' | 'ENTREGADO'): number | null {
  const fin = pedido.historial.find((cambio) => cambio.estado === hasta)
  const inicio = pedido.historial.find((cambio) => cambio.estado === 'NUEVO')
  return fin && inicio ? (Date.parse(fin.en) - Date.parse(inicio.en)) / 60000 : null
}

function promedioMinutos(valores: number[]): number | null {
  return valores.length === 0 ? null : Math.round(valores.reduce((a, b) => a + b, 0) / valores.length)
}

export async function obtenerTiempos(rango: RangoFechas): Promise<TiemposCocina> {
  await esperar(300)
  const { minutosAlerta } = leerLocal().configuracion
  const pedidos = pedidosDelRango(rango).filter(noCancelado)
  const hastaListo = pedidos.map((pedido) => minutosEntre(pedido, 'LISTO')).filter((minutos) => minutos !== null)
  const hastaEntregado = pedidos.map((pedido) => minutosEntre(pedido, 'ENTREGADO')).filter((minutos) => minutos !== null)
  const demorados = hastaListo.filter((minutos) => minutos > minutosAlerta).length
  return {
    pedidosMedidos: hastaListo.length,
    minutosNuevoListo: promedioMinutos(hastaListo),
    minutosNuevoEntregado: promedioMinutos(hastaEntregado),
    porcentajeDemorados: hastaListo.length === 0 ? 0 : Math.round((demorados / hastaListo.length) * 100),
    minutosAlerta,
  }
}

// ---- 8. Cancelaciones ----

export async function obtenerCancelaciones(rango: RangoFechas): Promise<InformeCancelaciones> {
  await esperar(300)
  const canceladas = pedidosDelRango(rango).filter((pedido) => pedido.estado === 'CANCELADO')
  const porMotivo = MOTIVOS.map((motivo: MotivoCancelacion) => {
    const delMotivo = canceladas.filter((pedido) => pedido.motivoCancelacion === motivo)
    return { motivo, cantidad: delMotivo.length, monto: suma(delMotivo, 'total') }
  }).filter((fila) => fila.cantidad > 0)
  return {
    cantidad: canceladas.length,
    monto: suma(canceladas, 'total'),
    porMotivo,
    detalle: canceladas
      .sort((a, b) => Date.parse(b.creadoEn) - Date.parse(a.creadoEn))
      .map(({ numero, fecha, total, motivoCancelacion, detalleCancelacion, canceladoPor }) => ({
        numero,
        fecha,
        total,
        motivo: motivoCancelacion,
        detalle: detalleCancelacion,
        canceladoPor,
      })),
  }
}

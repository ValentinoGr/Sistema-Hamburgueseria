import type { ItemCarrito } from '../tipos/carrito'
import type { CrearPedidoDto, ItemPedidoDto, ItemPersonal, OrigenPedido, PedidoCreado, PedidoPersonal } from '../tipos/pedido'
import { diaComercial } from '../utilidades/fechas'
import { generarId } from '../utilidades/ids'
import { esperar } from '../utilidades/tiempo'
import { armarCarta } from './carta'
import { leerCatalogo } from './catalogoSimulado'
import { calcularEstadoLocal } from './local'
import { leerLocal } from './localSimulado'
import { agregarPedido, armarItemPersonal, leerPedidos } from './pedidosSimulados'

// Convierte los ítems del carrito (objetos completos) a lo que espera la API: solo ids y cantidades.
export function armarItemsDto(items: ItemCarrito[]): ItemPedidoDto[] {
  return items.map((item) => ({
    productoId: item.producto.id,
    tamanoId: item.tamano?.id ?? null,
    extraIds: item.extras.map((extra) => extra.id),
    sinIngredienteIds: item.sinIngredientes.map((ingrediente) => ingrediente.id),
    nota: item.nota || undefined,
    cantidad: item.cantidad,
  }))
}

// TEMPORAL: simula POST /api/pedidos. Cuando exista la API, se reemplaza el cuerpo por un fetch.
// Imita al backend real: recibe solo ids, busca los precios por su cuenta y calcula los totales.
// `origen` es WEB (el cliente desde el checkout, sin sesión) o CAJA (el personal, cargando un pedido a mano).
// Supuesto a confirmar con el back: el personal de caja puede cargar pedidos aunque el local esté cerrado o pausado.
export async function crearPedido(dto: CrearPedidoDto, origen: OrigenPedido = 'WEB'): Promise<PedidoCreado> {
  console.log('POST /api/pedidos (simulado) ->', dto) // mirá la consola del navegador (F12) para ver qué se enviaría
  await esperar(700)

  // El back real responde 409 si el local está cerrado o el dueño pausó los pedidos
  if (origen === 'WEB' && !calcularEstadoLocal().aceptaPedidos) {
    throw new Error('El local no está recibiendo pedidos en este momento.')
  }

  const pedidos = leerPedidos()
  let idItem = Math.max(0, ...pedidos.flatMap((pedido) => pedido.items.map((item) => item.id))) + 1

  // Se busca en la carta pública: un producto desactivado por el admin ya no está ahí
  const productos = armarCarta(leerCatalogo()).flatMap((categoria) => categoria.productos)
  const items: ItemPersonal[] = dto.items.map((item) => {
    const producto = productos.find((p) => p.id === item.productoId)
    // El back real también rechaza productos que el admin pausó o desactivó después de que el cliente los agregó
    if (!producto) throw new Error(`El producto ${item.productoId} ya no está disponible`)
    if (!producto.disponible) throw new Error(`${producto.nombre} ya no está disponible`)
    const tamano = producto.tamanos.find((t) => t.id === item.tamanoId) ?? null
    const extras = producto.extras.filter((e) => item.extraIds.includes(e.id))
    const sin = producto.ingredientes.filter((i) => item.sinIngredienteIds.includes(i.id))
    return armarItemPersonal(idItem++, producto, tamano, extras, sin, item.nota ?? null, item.cantidad)
  })
  const subtotal = items.reduce((suma, item) => suma + item.precioTotal, 0)

  // Una zona desactivada por el admin ya no se puede elegir
  const esDelivery = dto.tipoEntrega === 'DELIVERY'
  const zona = leerLocal().zonas.find((z) => z.id === dto.zonaEnvioId && z.activa)
  if (esDelivery && !zona) throw new Error('La zona de envío elegida ya no está disponible.')
  const costoEnvio = esDelivery ? (zona?.costo ?? 0) : 0
  const total = subtotal + costoEnvio

  const ahora = new Date()
  const creadoEn = ahora.toISOString()
  const fecha = diaComercial(ahora, leerLocal().configuracion.horaCorteDia) // el número se reinicia cada día comercial
  const numero = Math.max(0, ...pedidos.filter((pedido) => pedido.fecha === fecha).map((pedido) => pedido.numero)) + 1
  const tokenSeguimiento = generarId()

  const nuevo: PedidoPersonal = {
    id: Math.max(0, ...pedidos.map((pedido) => pedido.id)) + 1,
    numero,
    fecha,
    tokenSeguimiento,
    origen,
    estado: 'NUEVO',
    creadoEn,
    actualizadoEn: creadoEn,
    clienteNombre: dto.clienteNombre,
    clienteTelefono: dto.clienteTelefono,
    tipoEntrega: dto.tipoEntrega,
    zona: esDelivery && zona ? { id: zona.id, nombre: zona.nombre } : null,
    direccion: esDelivery ? (dto.direccion ?? null) : null,
    medioPago: dto.medioPago,
    estadoPago: 'PENDIENTE',
    pagoConfirmadoEn: null,
    motivoCancelacion: null,
    detalleCancelacion: null,
    canceladoPor: null,
    subtotal,
    costoEnvio,
    total,
    items,
    historial: [{ estado: 'NUEVO', en: creadoEn }],
  }
  agregarPedido(nuevo)

  return { numero, fecha, tokenSeguimiento, estado: 'NUEVO', subtotal, costoEnvio, total }
}

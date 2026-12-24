import type { EstadoPedido, MotivoCancelacion, PedidoPersonal } from '../tipos/pedido'
import { conectarSocket, consulta, pedirApi } from './api'

// Pedidos para el personal (cocina, caja y admin). Todos usan el token de la sesión.
//   GET   /api/pedidos?desde=&hasta=&estado=   -> la lista, por día comercial y estado (por defecto, los de hoy)
//   GET   /api/pedidos/en-curso                -> los que no están entregados ni cancelados, de cualquier día
//   PATCH /api/pedidos/:id/estado              -> { estado } o { estado: 'CANCELADO', motivoCancelacion, detalleCancelacion }
//   PATCH /api/pedidos/:id/pago                -> { estadoPago: 'CONFIRMADO' | 'RECHAZADO' }
// Cada cambio llega a todas las pantallas por WebSocket (pedido:nuevo, pedido:estado, pedido:pago).

export interface FiltrosPedidos {
  desde: string // día comercial, "YYYY-MM-DD"
  hasta: string
  estado: EstadoPedido | 'TODOS'
}

// El historial del back trae el estado anterior, el nuevo y quién hizo el cambio.
// Las pantallas usan { estado, en }: se adapta acá.
interface CambioEstadoApi {
  estadoAnterior: EstadoPedido | null
  estadoNuevo: EstadoPedido
  usuarioNombre: string | null
  creadoEn: string
}

type PedidoApi = Omit<PedidoPersonal, 'historial'> & { historial: CambioEstadoApi[] }

export function aPedidoPersonal(pedido: PedidoApi): PedidoPersonal {
  return {
    ...pedido,
    historial: pedido.historial.map((cambio) => ({
      estado: cambio.estadoNuevo,
      en: cambio.creadoEn,
      usuarioNombre: cambio.usuarioNombre,
    })),
  }
}

// Los más nuevos primero (el back los manda por orden de llegada)
function masNuevosPrimero(a: PedidoPersonal, b: PedidoPersonal): number {
  return Date.parse(b.creadoEn) - Date.parse(a.creadoEn)
}

// Los que están en la cocina o en camino, sin importar de qué día sean (para la pantalla de cocina)
export async function obtenerPedidosActivos(): Promise<PedidoPersonal[]> {
  const pedidos = await pedirApi<PedidoApi[]>('GET', '/pedidos/en-curso')
  return pedidos.map(aPedidoPersonal)
}

export async function listarPedidos({ desde, hasta, estado }: FiltrosPedidos): Promise<PedidoPersonal[]> {
  const parametros = consulta({ desde, hasta, estado: estado === 'TODOS' ? undefined : estado })
  const pedidos = await pedirApi<PedidoApi[]>('GET', `/pedidos${parametros}`)
  return pedidos.map(aPedidoPersonal).sort(masNuevosPrimero)
}

// El back valida que no se salteen estados (responde 409 si el cambio no está permitido).
export async function cambiarEstadoPedido(id: number, estado: EstadoPedido): Promise<PedidoPersonal> {
  return aPedidoPersonal(await pedirApi<PedidoApi>('PATCH', `/pedidos/${id}/estado`, { estado }))
}

// Solo ADMIN o CAJA. Quién canceló lo toma el back del token (`_por` queda por compatibilidad con las pantallas).
export async function cancelarPedido(
  id: number,
  motivo: MotivoCancelacion,
  detalle: string,
  _por: string,
): Promise<PedidoPersonal> {
  const cuerpo = { estado: 'CANCELADO', motivoCancelacion: motivo, detalleCancelacion: detalle.trim() || undefined }
  return aPedidoPersonal(await pedirApi<PedidoApi>('PATCH', `/pedidos/${id}/estado`, cuerpo))
}

// Marca el pago como recibido (una transferencia que llegó, o el efectivo cobrado)
export async function confirmarPago(id: number): Promise<PedidoPersonal> {
  return aPedidoPersonal(await pedirApi<PedidoApi>('PATCH', `/pedidos/${id}/pago`, { estadoPago: 'CONFIRMADO' }))
}

interface Oyentes {
  alNuevo: (pedido: PedidoPersonal) => void // evento "pedido:nuevo": llegó un pedido
  alCambiar: (pedido: PedidoPersonal) => void // eventos "pedido:estado" y "pedido:pago": algo cambió en otro dispositivo
}

// Socket.io con el token de la sesión: el back lo pone en la sala del personal y le manda el pedido completo
// en cada evento. Devuelve una función que cierra la conexión (se usa al salir de la pantalla).
export function suscribirseAPedidos({ alNuevo, alCambiar }: Oyentes): () => void {
  const socket = conectarSocket(true)
  socket.on('pedido:nuevo', (pedido: PedidoApi) => alNuevo(aPedidoPersonal(pedido)))
  socket.on('pedido:estado', (pedido: PedidoApi) => alCambiar(aPedidoPersonal(pedido)))
  socket.on('pedido:pago', (pedido: PedidoApi) => alCambiar(aPedidoPersonal(pedido)))
  return () => {
    socket.disconnect()
  }
}

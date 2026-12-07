import type { EstadoPedido, MotivoCancelacion, PedidoPersonal } from '../tipos/pedido'
import { estaEnCurso } from '../utilidades/etiquetas'
import { siguienteEstado } from '../utilidades/estados'
import { esperar } from '../utilidades/tiempo'
import { leerPedidos, modificarPedido } from './pedidosSimulados'

// TEMPORAL: simulan la API de pedidos para el personal (cocina, caja y admin). Todos requieren el token de la sesión.
// Con el back real:
//   GET   /api/pedidos?desde=&hasta=&estado=   -> la lista, por día comercial y estado (por defecto, los de hoy)
//   PATCH /api/pedidos/:id/estado              -> { estado } avanza al estado siguiente, o { estado: 'CANCELADO', motivo, detalle }
//   PATCH /api/pedidos/:id/pago                -> confirma el pago
// Cada cambio llega a todas las pantallas por WebSocket (pedido:nuevo, pedido:estado, pedido:pago).

export interface FiltrosPedidos {
  desde: string // día comercial, "YYYY-MM-DD"
  hasta: string
  estado: EstadoPedido | 'TODOS'
}

// Los más nuevos primero
function masNuevosPrimero(a: PedidoPersonal, b: PedidoPersonal): number {
  return Date.parse(b.creadoEn) - Date.parse(a.creadoEn)
}

// Los que están en la cocina o en camino, sin importar de qué día sean (para la pantalla de cocina)
export async function obtenerPedidosActivos(): Promise<PedidoPersonal[]> {
  await esperar(300)
  return leerPedidos().filter((pedido) => estaEnCurso(pedido.estado))
}

export async function listarPedidos({ desde, hasta, estado }: FiltrosPedidos): Promise<PedidoPersonal[]> {
  await esperar(300)
  return leerPedidos()
    .filter((pedido) => pedido.fecha >= desde && pedido.fecha <= hasta)
    .filter((pedido) => estado === 'TODOS' || pedido.estado === estado)
    .sort(masNuevosPrimero)
}

// El back real también valida que no se salteen estados.
export async function cambiarEstadoPedido(id: number, estado: EstadoPedido): Promise<PedidoPersonal> {
  await esperar(300)
  return modificarPedido(id, (actual) => {
    if (siguienteEstado(actual.estado, actual.tipoEntrega) !== estado) throw new Error('Cambio de estado no permitido')
    const ahora = new Date().toISOString()
    return { ...actual, estado, actualizadoEn: ahora, historial: [...actual.historial, { estado, en: ahora }] }
  })
}

// Se puede cancelar desde cualquier estado en curso (solo ADMIN o CAJA). `por` es el nombre de quien cancela.
export async function cancelarPedido(
  id: number,
  motivo: MotivoCancelacion,
  detalle: string,
  por: string,
): Promise<PedidoPersonal> {
  await esperar(300)
  return modificarPedido(id, (actual) => {
    if (!estaEnCurso(actual.estado)) throw new Error('Este pedido ya terminó y no se puede cancelar.')
    const ahora = new Date().toISOString()
    return {
      ...actual,
      estado: 'CANCELADO',
      actualizadoEn: ahora,
      motivoCancelacion: motivo,
      detalleCancelacion: detalle.trim() || null,
      canceladoPor: por,
      historial: [...actual.historial, { estado: 'CANCELADO', en: ahora }],
    }
  })
}

// Marca el pago como recibido (una transferencia que llegó, o el efectivo cobrado)
export async function confirmarPago(id: number): Promise<PedidoPersonal> {
  await esperar(300)
  return modificarPedido(id, (actual) => {
    if (actual.estado === 'CANCELADO') throw new Error('El pedido está cancelado.')
    if (actual.estadoPago === 'CONFIRMADO') return actual
    const ahora = new Date().toISOString()
    return { ...actual, estadoPago: 'CONFIRMADO', pagoConfirmadoEn: ahora, actualizadoEn: ahora }
  })
}

interface Oyentes {
  alNuevo: (pedido: PedidoPersonal) => void // evento "pedido:nuevo": llegó un pedido
  alCambiar: (pedido: PedidoPersonal) => void // eventos "pedido:estado" y "pedido:pago": algo cambió en otro dispositivo
}

// TEMPORAL: simula el WebSocket mirando cada 2 segundos los pedidos guardados. Como todas las pestañas del navegador
// comparten los datos, un pedido hecho en el checkout aparece en la cocina abierta en otra pestaña.
// Con Socket.io real, esta función hace:
//   const socket = io({ auth: { token: jwt } })
//   socket.on('pedido:nuevo', alNuevo)
//   socket.on('pedido:estado', alCambiar)
//   socket.on('pedido:pago', alCambiar)
// y devuelve una función que cierra la conexión (socket.disconnect()).
export function suscribirseAPedidos({ alNuevo, alCambiar }: Oyentes): () => void {
  // Qué versión (actualizadoEn) tenía cada pedido la última vez que se miró
  const versiones = new Map(leerPedidos().map((pedido) => [pedido.id, pedido.actualizadoEn]))
  const intervalo = setInterval(() => {
    for (const pedido of leerPedidos()) {
      const anterior = versiones.get(pedido.id)
      if (anterior === pedido.actualizadoEn) continue
      versiones.set(pedido.id, pedido.actualizadoEn)
      if (anterior === undefined) alNuevo(pedido)
      else alCambiar(pedido)
    }
  }, 2000)
  return () => clearInterval(intervalo)
}

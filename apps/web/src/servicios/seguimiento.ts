import type { EstadoPedido, PedidoSeguimiento } from '../tipos/pedido'
import { conectarSocket, pedirApi } from './api'

// El historial del back trae el estado anterior y el nuevo; las pantallas usan { estado, en }.
type SeguimientoApi = Omit<PedidoSeguimiento, 'historial'> & {
  historial: { estadoAnterior: EstadoPedido | null; estadoNuevo: EstadoPedido; creadoEn: string }[]
}

function aSeguimiento(pedido: SeguimientoApi): PedidoSeguimiento {
  return { ...pedido, historial: pedido.historial.map((cambio) => ({ estado: cambio.estadoNuevo, en: cambio.creadoEn })) }
}

// GET /api/pedidos/seguimiento/:token (pública). Si el token no existe, el back responde 404 y se lanza un error.
export async function obtenerPedidoSeguimiento(token: string): Promise<PedidoSeguimiento> {
  return aSeguimiento(await pedirApi<SeguimientoApi>('GET', `/pedidos/seguimiento/${encodeURIComponent(token)}`))
}

// Socket.io sin token:
//   1. al conectar (y al reconectar) se une a la sala de su pedido: emit('seguimiento:unirse', { token })
//   2. escucha 'pedido:estado', que trae el pedido con la misma forma que GET /seguimiento/:token
// Devuelve una función para dejar de escuchar (se usa al salir de la pantalla).
export function suscribirseAPedido(token: string, alCambiar: (pedido: PedidoSeguimiento) => void): () => void {
  const socket = conectarSocket(false)
  socket.on('connect', () => socket.emit('seguimiento:unirse', { token }))
  socket.on('pedido:estado', (pedido: SeguimientoApi) => alCambiar(aSeguimiento(pedido)))
  return () => {
    socket.disconnect()
  }
}

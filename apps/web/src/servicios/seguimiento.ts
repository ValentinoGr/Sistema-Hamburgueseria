import { io } from 'socket.io-client'
import type { PedidoSeguimiento } from '../tipos/pedido'
import { pedirApi } from './api'

// GET /api/pedidos/seguimiento/:token. Si el token no existe, el back responde 404 y esto lanza ErrorApi.
export function obtenerPedidoSeguimiento(token: string): Promise<PedidoSeguimiento> {
  return pedirApi<PedidoSeguimiento>(`/pedidos/seguimiento/${encodeURIComponent(token)}`)
}

// Escucha los cambios del pedido en tiempo real (Socket.io), según el contrato con el back:
//   1. conecta sin auth (mismo host; el proxy de Vite reenvía /socket.io al back)
//   2. se une a la sala de su pedido con 'seguimiento:unirse'
//   3. escucha 'pedido:estado', que trae el pedido completo con la forma de GET /seguimiento/:token
// Devuelve una función para dejar de escuchar (se usa al salir de la pantalla).
export function suscribirseAPedido(token: string, alCambiar: (pedido: PedidoSeguimiento) => void): () => void {
  const socket = io()

  // Se une en cada conexión: si se corta internet y reconecta, vuelve a entrar a la sala solo.
  socket.on('connect', () => {
    socket.emit('seguimiento:unirse', { token })
  })
  socket.on('pedido:estado', alCambiar)

  return () => {
    socket.disconnect()
  }
}

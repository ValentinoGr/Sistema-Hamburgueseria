import type { PedidoSeguimiento } from '../tipos/pedido'
import { esperar } from '../utilidades/tiempo'
import { aSeguimiento, leerPedidos } from './pedidosSimulados'

function buscarPorToken(token: string) {
  return leerPedidos().find((pedido) => pedido.tokenSeguimiento === token) ?? null
}

// TEMPORAL: simula GET /api/pedidos/seguimiento/:token
// Si el token no existe, el back real responde 404 y esta función lanza un error.
export async function obtenerPedidoSeguimiento(token: string): Promise<PedidoSeguimiento> {
  await esperar(300)
  const pedido = buscarPorToken(token)
  if (!pedido) throw new Error('Pedido no encontrado')
  return aSeguimiento(pedido)
}

// TEMPORAL: simula el WebSocket. Mira cada 2 segundos si el pedido cambió (porque la cocina lo avanzó, o la caja confirmó el pago).
// Con Socket.io real, esta función hace lo mismo hacia afuera, según el contrato acordado con el back:
//   1. conecta sin auth:                    const socket = io()
//   2. se une a la sala de su pedido:       socket.emit('seguimiento:unirse', { token })
//   3. escucha el evento 'pedido:estado':   socket.on('pedido:estado', alCambiar)
// El evento trae el pedido completo, con la misma forma que GET /api/pedidos/seguimiento/:token.
// Devuelve una función para dejar de escuchar (se usa al salir de la pantalla).
export function suscribirseAPedido(token: string, alCambiar: (pedido: PedidoSeguimiento) => void): () => void {
  let ultimaVersion = buscarPorToken(token)?.actualizadoEn
  const intervalo = setInterval(() => {
    const pedido = buscarPorToken(token)
    if (!pedido || pedido.actualizadoEn === ultimaVersion) return
    ultimaVersion = pedido.actualizadoEn
    alCambiar(aSeguimiento(pedido))
  }, 2000)

  return () => clearInterval(intervalo)
}

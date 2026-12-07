import type { EstadoLocal, ZonaEnvio } from '../tipos/pedido'
import { pedirApi } from './api'

// GET /api/zonas-envio: solo las zonas activas, ordenadas por costo.
export function obtenerZonasEnvio(): Promise<ZonaEnvio[]> {
  return pedirApi<ZonaEnvio[]>('/zonas-envio')
}

// GET /api/local/estado: si está abierto (horario + pausa) y los datos para transferir.
export function obtenerEstadoLocal(): Promise<EstadoLocal> {
  return pedirApi<EstadoLocal>('/local/estado')
}

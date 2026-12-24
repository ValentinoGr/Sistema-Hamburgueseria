import type { EstadoLocal, ZonaEnvio } from '../tipos/pedido'
import { diaComercial } from '../utilidades/fechas'
import { pedirApi } from './api'

// GET /api/zonas-envio (pública): solo las zonas activas
export function obtenerZonasEnvio(): Promise<ZonaEnvio[]> {
  return pedirApi<ZonaEnvio[]>('GET', '/zonas-envio')
}

// El back manda null en el teléfono o el alias si el dueño no los cargó. Las pantallas esperan texto.
type EstadoLocalApi = Omit<EstadoLocal, 'telefono' | 'aliasTransferencia'> & {
  telefono: string | null
  aliasTransferencia: string | null
}

// GET /api/local/estado (pública). `abierto` sale de los horarios (hora de Argentina) y `aceptaPedidos`
// es abierto && !pedidosPausados: es el que habilita el checkout.
export async function obtenerEstadoLocal(): Promise<EstadoLocal> {
  const estado = await pedirApi<EstadoLocalApi>('GET', '/local/estado')
  return { ...estado, telefono: estado.telefono ?? '', aliasTransferencia: estado.aliasTransferencia ?? '' }
}

// Hora de corte del día comercial. Se actualiza cuando el admin carga la configuración del local.
let horaCorteDia = '06:00'

export function recordarHoraCorte(hora: string) {
  horaCorteDia = hora
}

// El día comercial de hoy ("YYYY-MM-DD"): se usa como fecha por defecto en los filtros.
// Los informes y listados los calcula el back con la hora de Argentina; esto es solo el valor inicial del filtro.
export function hoyComercial(): string {
  return diaComercial(new Date(), horaCorteDia)
}

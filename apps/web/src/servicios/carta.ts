import type { Carta } from '../tipos/carta'
import { pedirApi } from './api'

// GET /api/carta (pública). El back ya la manda armada:
//  - solo categorías activas, en su orden, y solo productos activos
//  - cada producto trae completos sus tamaños, extras e ingredientes (vacíos si no es personalizable)
//  - los extras pausados o dados de baja no vienen; los productos sin stock vienen con disponible: false
export function obtenerCarta(): Promise<Carta> {
  return pedirApi<Carta>('GET', '/carta')
}

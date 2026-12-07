import type { Carta } from '../tipos/carta'
import { pedirApi } from './api'

// GET /api/carta: categorías activas con sus productos, ya ordenadas por el back.
export function obtenerCarta(): Promise<Carta> {
  return pedirApi<Carta>('/carta')
}

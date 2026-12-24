// Minutos enteros que pasaron desde una fecha ISO hasta "ahora" (en milisegundos, como Date.now()).
export function minutosTranscurridos(fechaIso: string, ahora: number): number {
  return Math.max(0, Math.floor((ahora - Date.parse(fechaIso)) / 60000))
}

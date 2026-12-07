// Minutos enteros que pasaron desde una fecha ISO hasta "ahora" (en milisegundos, como Date.now()).
export function minutosTranscurridos(fechaIso: string, ahora: number): number {
  return Math.max(0, Math.floor((ahora - Date.parse(fechaIso)) / 60000))
}

// Espera un rato. Se usa para simular lo que tarda un servidor en responder.
export function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, milisegundos))
}

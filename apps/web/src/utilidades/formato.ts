// Intl.NumberFormat es el formateador nativo del navegador: pone puntos de miles y el símbolo $.
const formateadorPesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

// formatearPrecio(8500) -> "$ 8.500"
export function formatearPrecio(pesos: number): string {
  return formateadorPesos.format(pesos)
}

// Cuánto cambió un número respecto del anterior: "+12 %", "-5 %", o "Sin cambios".
// Si antes era cero no se puede calcular un porcentaje: se avisa que es nuevo.
export function formatearVariacion(actual: number, anterior: number): string {
  if (actual === anterior) return 'Sin cambios'
  if (anterior === 0) return 'Antes: sin datos'
  const porcentaje = Math.round(((actual - anterior) / anterior) * 100)
  return `${porcentaje > 0 ? '+' : ''}${porcentaje} %`
}

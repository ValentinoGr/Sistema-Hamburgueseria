import type { Extra, Producto, Tamano } from '../tipos/carta'
import type { ItemCarrito } from '../tipos/carrito'

// IMPORTANTE: estos cálculos son solo para MOSTRAR el precio mientras el cliente arma su pedido.
// El precio real lo calcula siempre el backend; el front nunca manda un total.

// Precio de una unidad = precio base + adicional del tamaño + suma de extras
export function precioUnitario(producto: Producto, tamano: Tamano | null, extras: Extra[]): number {
  const sumaExtras = extras.reduce((suma, extra) => suma + extra.precio, 0)
  return producto.precio + (tamano?.precioAdicional ?? 0) + sumaExtras
}

// Convierte lo escrito en un campo de monto a un número entero de pesos. Devuelve null si no es un monto válido.
// Acepta "8500", "8.500" o "$ 8.500": saca el $, los espacios y los puntos de miles. No admite decimales.
export function leerMonto(texto: string): number | null {
  const limpio = texto.replace(/[\s$.]/g, '')
  return /^\d+$/.test(limpio) ? Number(limpio) : null
}

// Total del ítem = precio unitario x cantidad
export function totalItem(item: ItemCarrito): number {
  return precioUnitario(item.producto, item.tamano, item.extras) * item.cantidad
}

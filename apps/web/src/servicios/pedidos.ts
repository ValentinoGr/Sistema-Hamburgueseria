import type { ItemCarrito } from '../tipos/carrito'
import type { CrearPedidoDto, ItemPedidoDto, PedidoCreado } from '../tipos/pedido'
import { pedirApi } from './api'

// Convierte los ítems del carrito (objetos completos) a lo que espera la API: solo ids y cantidades.
export function armarItemsDto(items: ItemCarrito[]): ItemPedidoDto[] {
  return items.map((item) => ({
    productoId: item.producto.id,
    tamanoId: item.tamano?.id ?? null,
    extraIds: item.extras.map((extra) => extra.id),
    sinIngredienteIds: item.sinIngredientes.map((ingrediente) => ingrediente.id),
    nota: item.nota || undefined,
    cantidad: item.cantidad,
  }))
}

// POST /api/pedidos. El back recalcula los precios y devuelve los totales reales y el token de seguimiento.
// Si algo falla lanza ErrorApi: 400 (datos inválidos o sin stock) o 409 (local cerrado o pausado).
export function crearPedido(dto: CrearPedidoDto): Promise<PedidoCreado> {
  return pedirApi<PedidoCreado>('/pedidos', { metodo: 'POST', cuerpo: dto })
}

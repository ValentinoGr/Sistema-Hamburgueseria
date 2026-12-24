import type { ItemCarrito } from '../tipos/carrito'
import type { CrearPedidoDto, ItemPedidoDto, OrigenPedido, PedidoCreado } from '../tipos/pedido'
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

// El back recibe solo ids, busca los precios por su cuenta y calcula los totales.
//  - WEB:  POST /api/pedidos (público). Responde 409 si el local está cerrado o pausado.
//  - CAJA: POST /api/pedidos/caja (con el token de ADMIN o CAJA). Se puede cargar aunque el local esté cerrado o pausado.
export function crearPedido(dto: CrearPedidoDto, origen: OrigenPedido = 'WEB'): Promise<PedidoCreado> {
  return pedirApi<PedidoCreado>('POST', origen === 'CAJA' ? '/pedidos/caja' : '/pedidos', dto)
}

// Tipos del pedido y del local. Siguen el contrato de API confirmado con el back.
// TEMPORAL: cuando packages/shared esté en main, estos tipos se reemplazan por un import de ahí
// (import { EstadoPedido } from '@hamburgueseria/shared').
// Los valores en mayúsculas coinciden con los enums del CLAUDE.md.

export type TipoEntrega = 'DELIVERY' | 'RETIRO'
export type MedioPago = 'TRANSFERENCIA' | 'EFECTIVO' | 'MERCADO_PAGO'
export type EstadoPedido = 'NUEVO' | 'EN_PREPARACION' | 'LISTO' | 'EN_CAMINO' | 'ENTREGADO' | 'CANCELADO'
export type EstadoPago = 'PENDIENTE' | 'CONFIRMADO' | 'RECHAZADO'
export type OrigenPedido = 'WEB' | 'CAJA'
export type MotivoCancelacion = 'CLIENTE_DESISTIO' | 'SIN_STOCK' | 'PAGO_NO_RECIBIDO' | 'OTRO'

// ---- Local y zonas (GET /api/zonas-envio y GET /api/local/estado) ----

export interface ZonaEnvio {
  id: number
  nombre: string
  costo: number // pesos enteros
}

export interface HorarioAtencion {
  diaSemana: number // 0 = domingo ... 6 = sábado
  abre: string // "HH:mm"
  cierra: string // "HH:mm". Puede ser menor que "abre": el turno cruza la medianoche
}

export interface EstadoLocal {
  abierto: boolean // dentro del horario (lo calcula el back con hora de Argentina)
  pedidosPausados: boolean // el dueño pausó los pedidos a mano
  aceptaPedidos: boolean // abierto && !pedidosPausados. Es el que se usa para habilitar el checkout.
  nombreLocal: string
  telefono: string
  aliasTransferencia: string
  cbu: string | null
  minutosAlerta: number // a partir de cuántos minutos la cocina marca un ticket en rojo
  horarios: HorarioAtencion[]
}

// ---- Crear un pedido (POST /api/pedidos) ----

// Lo que el front le manda al back: SOLO ids y cantidades, nunca precios ni totales.
export interface ItemPedidoDto {
  productoId: number
  tamanoId: number | null
  extraIds: number[]
  sinIngredienteIds: number[]
  nota?: string
  cantidad: number
}

export interface CrearPedidoDto {
  clienteNombre: string
  clienteTelefono: string
  tipoEntrega: TipoEntrega
  zonaEnvioId?: number // solo si es DELIVERY
  direccion?: string // solo si es DELIVERY
  medioPago: MedioPago
  items: ItemPedidoDto[]
}

// Lo que el back responde al crear el pedido: los montos los calcula él.
// Si el local está cerrado o pausado, responde 409 en lugar de esto.
export interface PedidoCreado {
  numero: number
  fecha: string // día comercial, "YYYY-MM-DD"
  tokenSeguimiento: string
  estado: EstadoPedido
  subtotal: number
  costoEnvio: number
  total: number
}

// ---- Seguimiento del cliente (GET /api/pedidos/seguimiento/:token y evento "pedido:estado" del cliente) ----
// Es una vista SIN teléfono ni ids internos. Los precios y nombres son los del momento del pedido (snapshot).

export interface ItemSeguimiento {
  nombreProducto: string
  tamanoNombre: string | null
  cantidad: number
  extras: string[]
  sinIngredientes: string[]
  nota: string | null
  precioTotal: number // (precio unitario + extras) x cantidad
}

export interface CambioEstado {
  estado: EstadoPedido
  en: string // ISO 8601
  usuarioNombre?: string | null // quién hizo el cambio (solo en la vista del personal; null si fue el cliente)
}

export interface PedidoSeguimiento {
  numero: number
  fecha: string
  estado: EstadoPedido
  creadoEn: string // ISO 8601
  clienteNombre: string
  tipoEntrega: TipoEntrega
  zonaNombre: string | null
  direccion: string | null
  medioPago: MedioPago
  estadoPago: EstadoPago
  motivoCancelacion: MotivoCancelacion | null // detalleCancelacion es interno y no se expone
  subtotal: number
  costoEnvio: number
  total: number
  items: ItemSeguimiento[]
  historial: CambioEstado[]
}

// ---- Pedido para el personal: cocina, caja y admin (GET /api/pedidos y eventos "pedido:nuevo" / "pedido:estado" / "pedido:pago") ----

export interface ExtraPersonal {
  nombre: string
  precio: number
}

export interface ItemPersonal {
  id: number
  nombreProducto: string
  tamanoNombre: string | null
  cantidad: number
  precioUnitario: number
  extras: ExtraPersonal[]
  sinIngredientes: string[]
  nota: string | null
  precioTotal: number
}

export interface PedidoPersonal {
  id: number
  numero: number
  fecha: string
  tokenSeguimiento: string // caja lo usa para pasarle el enlace al cliente en pedidos telefónicos
  origen: OrigenPedido
  estado: EstadoPedido
  creadoEn: string
  actualizadoEn: string
  clienteNombre: string
  clienteTelefono: string
  tipoEntrega: TipoEntrega
  zona: { id: number; nombre: string } | null // null en RETIRO
  direccion: string | null // null en RETIRO
  medioPago: MedioPago
  estadoPago: EstadoPago
  pagoConfirmadoEn: string | null
  pagoConfirmadoPor: string | null // nombre de quien confirmó o rechazó el pago
  motivoCancelacion: MotivoCancelacion | null
  detalleCancelacion: string | null
  canceladoPor: string | null // nombre de quien canceló (sale del historial de cambios de estado)
  subtotal: number
  costoEnvio: number
  total: number
  items: ItemPersonal[]
  historial: CambioEstado[] // cada transición de estado, del más viejo al más nuevo (PedidoCambioEstado)
}

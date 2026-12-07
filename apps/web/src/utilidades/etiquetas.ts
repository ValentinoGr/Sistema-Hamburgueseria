import type { Rol } from '../tipos/auth'
import type { EstadoPago, EstadoPedido, MedioPago, MotivoCancelacion, TipoEntrega } from '../tipos/pedido'

// Los nombres que se leen en pantalla para cada valor de los enums del back.

export const NOMBRES_ESTADO: Record<EstadoPedido, string> = {
  NUEVO: 'Nuevo',
  EN_PREPARACION: 'En preparación',
  LISTO: 'Listo',
  EN_CAMINO: 'En camino',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
}

export const NOMBRES_MEDIO_PAGO: Record<MedioPago, string> = {
  TRANSFERENCIA: 'Transferencia',
  EFECTIVO: 'Efectivo',
  MERCADO_PAGO: 'Mercado Pago',
}

export const NOMBRES_ESTADO_PAGO: Record<EstadoPago, string> = {
  PENDIENTE: 'Pago pendiente',
  CONFIRMADO: 'Pago confirmado',
  RECHAZADO: 'Pago rechazado',
}

export const NOMBRES_MOTIVO: Record<MotivoCancelacion, string> = {
  CLIENTE_DESISTIO: 'El cliente desistió',
  SIN_STOCK: 'Sin stock',
  PAGO_NO_RECIBIDO: 'Pago no recibido',
  OTRO: 'Otro motivo',
}

export const NOMBRES_ENTREGA: Record<TipoEntrega, string> = {
  DELIVERY: 'Delivery',
  RETIRO: 'Retiro',
}

export const ESTADOS: EstadoPedido[] = ['NUEVO', 'EN_PREPARACION', 'LISTO', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO']
export const MOTIVOS: MotivoCancelacion[] = ['CLIENTE_DESISTIO', 'SIN_STOCK', 'PAGO_NO_RECIBIDO', 'OTRO']

// Un pedido sigue "en curso" hasta que se entrega o se cancela
export function estaEnCurso(estado: EstadoPedido): boolean {
  return estado !== 'ENTREGADO' && estado !== 'CANCELADO'
}

export const NOMBRES_ROL: Record<Rol, string> = {
  ADMIN: 'Administrador',
  CAJA: 'Caja',
  COCINA: 'Cocina',
}

export const ROLES: Rol[] = ['ADMIN', 'CAJA', 'COCINA']

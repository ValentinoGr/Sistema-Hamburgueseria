// Qué cambios de estado están permitidos (NUEVO -> EN_PREPARACION -> ...) y quién puede cancelar.
//   delivery: NUEVO -> EN_PREPARACION -> LISTO -> EN_CAMINO -> ENTREGADO
//   retiro:   NUEVO -> EN_PREPARACION -> LISTO -> ENTREGADO
//   CANCELADO: desde cualquier estado no final, solo ADMIN o CAJA.
import { EstadoPedido, Rol, TipoEntrega } from '@hamburgueseria/shared';
import { ESTADOS_FINALES } from '../comun/ventas.js';

export const ROLES_QUE_CANCELAN: Rol[] = [Rol.ADMIN, Rol.CAJA];

// El estado que sigue en el camino normal (null si ya terminó)
export function estadoSiguiente(actual: EstadoPedido, tipoEntrega: TipoEntrega): EstadoPedido | null {
  switch (actual) {
    case EstadoPedido.NUEVO:
      return EstadoPedido.EN_PREPARACION;
    case EstadoPedido.EN_PREPARACION:
      return EstadoPedido.LISTO;
    case EstadoPedido.LISTO:
      return tipoEntrega === TipoEntrega.DELIVERY ? EstadoPedido.EN_CAMINO : EstadoPedido.ENTREGADO;
    case EstadoPedido.EN_CAMINO:
      return EstadoPedido.ENTREGADO;
    default:
      return null; // ENTREGADO y CANCELADO no avanzan
  }
}

// ¿Este rol puede cancelar?
export function puedeCancelar(rol: Rol): boolean {
  return ROLES_QUE_CANCELAN.includes(rol);
}

// Devuelve el motivo por el que el cambio NO está permitido, o null si se puede.
// (El permiso para cancelar se chequea aparte, con puedeCancelar.)
export function motivoDeRechazo(
  actual: EstadoPedido,
  nuevo: EstadoPedido,
  tipoEntrega: TipoEntrega,
): string | null {
  if (ESTADOS_FINALES.includes(actual)) {
    return `El pedido ya está ${actual} y no se puede modificar`;
  }

  if (nuevo === EstadoPedido.CANCELADO) {
    return null;
  }

  const siguiente = estadoSiguiente(actual, tipoEntrega);
  if (nuevo !== siguiente) {
    return `No se puede pasar de ${actual} a ${nuevo}. El siguiente estado es ${siguiente}`;
  }
  return null;
}

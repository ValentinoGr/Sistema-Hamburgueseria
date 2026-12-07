// Regla única de "qué es una venta" (pedido ENTREGADO). La usan dashboard e informes.
// Si algún día cambia la regla, se cambia SOLO acá.
import { EstadoPedido } from '@hamburgueseria/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { aFechaDb } from './fechas.js';

export const ESTADO_VENTA = EstadoPedido.ENTREGADO;

// Estados que ya no cambian: el pedido terminó (bien o mal)
export const ESTADOS_FINALES: EstadoPedido[] = [EstadoPedido.ENTREGADO, EstadoPedido.CANCELADO];

// Filtro de Prisma para los pedidos de un rango de días comerciales (incluye las dos puntas)
export function enPeriodo(desde: string, hasta: string): Prisma.PedidoWhereInput {
  return { fecha: { gte: aFechaDb(desde), lte: aFechaDb(hasta) } };
}

// Filtro de Prisma para las ventas de un período
export function ventasDelPeriodo(desde: string, hasta: string): Prisma.PedidoWhereInput {
  return { ...enPeriodo(desde, hasta), estado: ESTADO_VENTA };
}

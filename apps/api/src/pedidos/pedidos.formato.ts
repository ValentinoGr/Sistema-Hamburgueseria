// Convierte un pedido de la base a las formas del contrato: personal y seguimiento.
import type { ItemPedido, Pedido, PedidoSeguimiento } from '@hamburgueseria/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { deFechaDb } from '../comun/fechas.js';

// Qué traer de la base junto con el pedido. Se usa en TODAS las consultas de pedidos,
// así las dos funciones de abajo reciben siempre lo mismo.
export const INCLUDE_PEDIDO = {
  zonaEnvio: { select: { id: true, nombre: true } },
  items: {
    orderBy: { id: 'asc' },
    include: {
      extras: { orderBy: { id: 'asc' } },
      sinIngredientes: { orderBy: { id: 'asc' } },
    },
  },
} satisfies Prisma.PedidoInclude;

// El tipo de un pedido traído con ese include (Prisma lo calcula solo)
export type PedidoConDetalle = Prisma.PedidoGetPayload<{ include: typeof INCLUDE_PEDIDO }>;

type ItemConDetalle = PedidoConDetalle['items'][number];

// Total del ítem = (precioUnitario + suma de extras) x cantidad
export function precioTotalItem(item: ItemConDetalle): number {
  const extras = item.extras.reduce((suma, extra) => suma + extra.precio, 0);
  return (item.precioUnitario + extras) * item.cantidad;
}

function aItemPedido(item: ItemConDetalle): ItemPedido {
  return {
    id: item.id,
    productoId: item.productoId,
    nombreProducto: item.nombreProducto,
    tamanoNombre: item.tamanoNombre,
    precioUnitario: item.precioUnitario,
    cantidad: item.cantidad,
    nota: item.nota,
    extras: item.extras.map((extra) => ({ nombre: extra.nombreExtra, precio: extra.precio })),
    sinIngredientes: item.sinIngredientes.map((sin) => sin.nombreIngrediente),
    precioTotal: precioTotalItem(item),
  };
}

// Vista del personal: todo, con ids
export function aPedido(pedido: PedidoConDetalle): Pedido {
  return {
    id: pedido.id,
    numero: pedido.numero,
    fecha: deFechaDb(pedido.fecha),
    tokenSeguimiento: pedido.tokenSeguimiento,
    origen: pedido.origen,
    clienteNombre: pedido.clienteNombre,
    clienteTelefono: pedido.clienteTelefono,
    tipoEntrega: pedido.tipoEntrega,
    zonaEnvio: pedido.zonaEnvio,
    direccion: pedido.direccion,
    medioPago: pedido.medioPago,
    estadoPago: pedido.estadoPago,
    pagoConfirmadoEn: pedido.pagoConfirmadoEn?.toISOString() ?? null,
    estado: pedido.estado,
    motivoCancelacion: pedido.motivoCancelacion,
    detalleCancelacion: pedido.detalleCancelacion,
    subtotal: pedido.subtotal,
    costoEnvio: pedido.costoEnvio,
    total: pedido.total,
    items: pedido.items.map(aItemPedido),
    creadoEn: pedido.creadoEn.toISOString(),
    actualizadoEn: pedido.actualizadoEn.toISOString(),
  };
}

// Vista del cliente: sin ids internos, sin teléfono ni dirección
export function aPedidoSeguimiento(pedido: PedidoConDetalle): PedidoSeguimiento {
  return {
    numero: pedido.numero,
    fecha: deFechaDb(pedido.fecha),
    estado: pedido.estado,
    tipoEntrega: pedido.tipoEntrega,
    medioPago: pedido.medioPago,
    estadoPago: pedido.estadoPago,
    items: pedido.items.map((item) => ({
      nombreProducto: item.nombreProducto,
      tamanoNombre: item.tamanoNombre,
      cantidad: item.cantidad,
      extras: item.extras.map((extra) => extra.nombreExtra),
      sinIngredientes: item.sinIngredientes.map((sin) => sin.nombreIngrediente),
      nota: item.nota,
      precioTotal: precioTotalItem(item),
    })),
    subtotal: pedido.subtotal,
    costoEnvio: pedido.costoEnvio,
    total: pedido.total,
    creadoEn: pedido.creadoEn.toISOString(),
  };
}

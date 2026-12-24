// Convierte un pedido de la base a las formas del contrato: personal y seguimiento.
import { EstadoPedido, type ItemPedido, type Pedido, type PedidoSeguimiento } from '@hamburgueseria/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { deFechaDb } from '../comun/fechas.js';

// Qué traer de la base junto con el pedido. Se usa en TODAS las consultas de pedidos,
// así las dos funciones de abajo reciben siempre lo mismo.
export const INCLUDE_PEDIDO = {
  zonaEnvio: { select: { id: true, nombre: true } },
  pagoConfirmadoPor: { select: { nombre: true } },
  items: {
    orderBy: { id: 'asc' },
    include: {
      extras: { orderBy: { id: 'asc' } },
      sinIngredientes: { orderBy: { id: 'asc' } },
    },
  },
  // Historial de estados, del más viejo al más nuevo, con el nombre de quien hizo cada cambio
  cambiosEstado: {
    orderBy: [{ creadoEn: 'asc' }, { id: 'asc' }],
    include: { usuario: { select: { nombre: true } } },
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

// Nombre de quien canceló: el usuario del cambio a CANCELADO (el último, por las dudas)
function canceladoPor(pedido: PedidoConDetalle): string | null {
  const cancelacion = pedido.cambiosEstado.findLast((cambio) => cambio.estadoNuevo === EstadoPedido.CANCELADO);
  return cancelacion?.usuario?.nombre ?? null;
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
    zona: pedido.zonaEnvio,
    direccion: pedido.direccion,
    medioPago: pedido.medioPago,
    estadoPago: pedido.estadoPago,
    pagoConfirmadoEn: pedido.pagoConfirmadoEn?.toISOString() ?? null,
    pagoConfirmadoPor: pedido.pagoConfirmadoPor?.nombre ?? null,
    estado: pedido.estado,
    motivoCancelacion: pedido.motivoCancelacion,
    detalleCancelacion: pedido.detalleCancelacion,
    canceladoPor: canceladoPor(pedido),
    subtotal: pedido.subtotal,
    costoEnvio: pedido.costoEnvio,
    total: pedido.total,
    items: pedido.items.map(aItemPedido),
    historial: pedido.cambiosEstado.map((cambio) => ({
      estadoAnterior: cambio.estadoAnterior,
      estadoNuevo: cambio.estadoNuevo,
      usuarioNombre: cambio.usuario?.nombre ?? null,
      creadoEn: cambio.creadoEn.toISOString(),
    })),
    creadoEn: pedido.creadoEn.toISOString(),
    actualizadoEn: pedido.actualizadoEn.toISOString(),
  };
}

// Vista del cliente: sin ids internos, sin teléfono, sin detalle de cancelación ni nombres del personal
export function aPedidoSeguimiento(pedido: PedidoConDetalle): PedidoSeguimiento {
  return {
    numero: pedido.numero,
    fecha: deFechaDb(pedido.fecha),
    estado: pedido.estado,
    creadoEn: pedido.creadoEn.toISOString(),
    clienteNombre: pedido.clienteNombre,
    tipoEntrega: pedido.tipoEntrega,
    zonaNombre: pedido.zonaEnvio?.nombre ?? null,
    direccion: pedido.direccion,
    medioPago: pedido.medioPago,
    estadoPago: pedido.estadoPago,
    motivoCancelacion: pedido.motivoCancelacion,
    subtotal: pedido.subtotal,
    costoEnvio: pedido.costoEnvio,
    total: pedido.total,
    items: pedido.items.map((item) => ({
      nombreProducto: item.nombreProducto,
      tamanoNombre: item.tamanoNombre,
      cantidad: item.cantidad,
      extras: item.extras.map((extra) => extra.nombreExtra),
      sinIngredientes: item.sinIngredientes.map((sin) => sin.nombreIngrediente),
      nota: item.nota,
      precioTotal: precioTotalItem(item),
    })),
    historial: pedido.cambiosEstado.map((cambio) => ({
      estadoAnterior: cambio.estadoAnterior,
      estadoNuevo: cambio.estadoNuevo,
      creadoEn: cambio.creadoEn.toISOString(),
    })),
  };
}

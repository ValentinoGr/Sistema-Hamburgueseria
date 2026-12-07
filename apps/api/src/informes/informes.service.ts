// Consultas agregadas. Agrupa por Pedido.fecha y usa la regla de comun/ventas.ts.
import { BadRequestException, Injectable } from '@nestjs/common';
import {
  EstadoPago,
  EstadoPedido,
  MedioPago,
  type CierreCaja,
  type Dashboard,
  type ProductoVendido,
  type ResumenPeriodo,
  type TotalesVentas,
} from '@hamburgueseria/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LocalService } from '../local/local.service.js';
import { diasDelPeriodo, sumarDias } from '../comun/fechas.js';
import { enPeriodo, ESTADO_VENTA, ESTADOS_FINALES, ventasDelPeriodo } from '../comun/ventas.js';

const DIAS_MAXIMOS_PERIODO = 366;

@Injectable()
export class InformesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly localService: LocalService,
  ) {}

  // ---------- Dashboard del día ----------

  async dashboard(fecha?: string): Promise<Dashboard> {
    const dia = fecha ?? (await this.localService.hoy());
    const ventas = ventasDelPeriodo(dia, dia);

    const [totales, enCurso, cancelados, masVendidos, porMedioPago, porTipoEntrega] = await Promise.all([
      this.totales(ventas),
      this.prisma.pedido.count({ where: { ...enPeriodo(dia, dia), estado: { notIn: ESTADOS_FINALES } } }),
      this.prisma.pedido.count({ where: { ...enPeriodo(dia, dia), estado: EstadoPedido.CANCELADO } }),
      this.masVendidos(dia, dia, 5),
      this.prisma.pedido.groupBy({ by: ['medioPago'], where: ventas, _count: { _all: true }, _sum: { total: true } }),
      this.prisma.pedido.groupBy({ by: ['tipoEntrega'], where: ventas, _count: { _all: true }, _sum: { total: true } }),
    ]);

    return {
      fecha: dia,
      ventas: totales,
      enCurso,
      cancelados,
      masVendidos,
      porMedioPago: porMedioPago.map((fila) => ({
        medioPago: fila.medioPago,
        pedidos: fila._count._all,
        monto: fila._sum.total ?? 0,
      })),
      porTipoEntrega: porTipoEntrega.map((fila) => ({
        tipoEntrega: fila.tipoEntrega,
        pedidos: fila._count._all,
        monto: fila._sum.total ?? 0,
      })),
    };
  }

  // ---------- Informe 1: resumen por período con comparación ----------

  async resumen(desdeQuery?: string, hastaQuery?: string): Promise<ResumenPeriodo> {
    const hoy = await this.localService.hoy();
    const desde = desdeQuery ?? hastaQuery ?? hoy;
    const hasta = hastaQuery ?? desdeQuery ?? hoy;

    if (desde > hasta) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Datos inválidos',
        errors: [{ campo: 'desde', mensaje: 'desde no puede ser posterior a hasta' }],
      });
    }
    const dias = diasDelPeriodo(desde, hasta);
    if (dias > DIAS_MAXIMOS_PERIODO) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Datos inválidos',
        errors: [{ campo: 'hasta', mensaje: `El período puede tener hasta ${DIAS_MAXIMOS_PERIODO} días` }],
      });
    }

    // Período anterior del mismo largo, pegado antes: si es 08/12 a 14/12, el anterior es 01/12 a 07/12
    const anteriorHasta = sumarDias(desde, -1);
    const anteriorDesde = sumarDias(desde, -dias);

    const [ventas, cancelados, enCurso, ventasAnterior, canceladosAnterior] = await Promise.all([
      this.totales(ventasDelPeriodo(desde, hasta)),
      this.cancelados(desde, hasta),
      this.prisma.pedido.count({ where: { ...enPeriodo(desde, hasta), estado: { notIn: ESTADOS_FINALES } } }),
      this.totales(ventasDelPeriodo(anteriorDesde, anteriorHasta)),
      this.cancelados(anteriorDesde, anteriorHasta),
    ]);

    return {
      desde,
      hasta,
      ventas,
      cancelados,
      enCurso,
      anterior: { desde: anteriorDesde, hasta: anteriorHasta, ventas: ventasAnterior, cancelados: canceladosAnterior },
      variacion: {
        facturacion: variacion(ventas.facturacion, ventasAnterior.facturacion),
        pedidos: variacion(ventas.pedidos, ventasAnterior.pedidos),
        ticketPromedio: variacion(ventas.ticketPromedio, ventasAnterior.ticketPromedio),
      },
    };
  }

  // ---------- Informe 2: cierre de caja del día ----------

  async cierreCaja(fecha?: string): Promise<CierreCaja> {
    const dia = fecha ?? (await this.localService.hoy());
    const noCancelados: Prisma.PedidoWhereInput = {
      ...enPeriodo(dia, dia),
      estado: { not: EstadoPedido.CANCELADO },
      medioPago: MedioPago.TRANSFERENCIA,
    };

    const [efectivo, confirmadas, pendientes] = await Promise.all([
      // Efectivo: lo que entró en mano con pedidos entregados
      this.prisma.pedido.aggregate({
        where: { ...ventasDelPeriodo(dia, dia), medioPago: MedioPago.EFECTIVO },
        _count: { _all: true },
        _sum: { total: true },
      }),
      this.prisma.pedido.aggregate({
        where: { ...noCancelados, estadoPago: EstadoPago.CONFIRMADO },
        _count: { _all: true },
        _sum: { total: true },
      }),
      this.prisma.pedido.findMany({
        where: { ...noCancelados, estadoPago: EstadoPago.PENDIENTE },
        orderBy: { creadoEn: 'asc' },
        select: { id: true, numero: true, clienteNombre: true, total: true, estado: true, creadoEn: true },
      }),
    ]);

    return {
      fecha: dia,
      efectivoEsperado: efectivo._sum.total ?? 0,
      pedidosEfectivo: efectivo._count._all,
      transferenciasConfirmadas: confirmadas._sum.total ?? 0,
      pedidosTransferenciaConfirmados: confirmadas._count._all,
      transferenciasPendientes: pendientes.reduce((suma, pedido) => suma + pedido.total, 0),
      pendientes: pendientes.map((pedido) => ({ ...pedido, creadoEn: pedido.creadoEn.toISOString() })),
    };
  }

  // ---------- Ayudas ----------

  private async totales(where: Prisma.PedidoWhereInput): Promise<TotalesVentas> {
    const resultado = await this.prisma.pedido.aggregate({
      where,
      _count: { _all: true },
      _sum: { total: true, subtotal: true, costoEnvio: true },
    });
    const pedidos = resultado._count._all;
    const facturacion = resultado._sum.total ?? 0;
    return {
      pedidos,
      facturacion,
      facturacionProductos: resultado._sum.subtotal ?? 0,
      envios: resultado._sum.costoEnvio ?? 0,
      ticketPromedio: pedidos > 0 ? Math.round(facturacion / pedidos) : 0,
    };
  }

  private async cancelados(desde: string, hasta: string): Promise<{ pedidos: number; monto: number }> {
    const resultado = await this.prisma.pedido.aggregate({
      where: { ...enPeriodo(desde, hasta), estado: EstadoPedido.CANCELADO },
      _count: { _all: true },
      _sum: { total: true },
    });
    return { pedidos: resultado._count._all, monto: resultado._sum.total ?? 0 };
  }

  // Unidades y facturación por producto. SQL directo porque el monto de cada ítem
  // incluye la suma de sus extras, y eso Prisma no lo agrupa solo.
  // ::int convierte los SUM (que Postgres devuelve como bigint) a número común.
  private masVendidos(desde: string, hasta: string, limite: number): Promise<ProductoVendido[]> {
    return this.prisma.$queryRaw<ProductoVendido[]>`
      SELECT
        i."nombreProducto" AS nombre,
        SUM(i.cantidad)::int AS unidades,
        SUM((i."precioUnitario" + COALESCE(e.extras, 0)) * i.cantidad)::int AS monto
      FROM "PedidoItem" i
      JOIN "Pedido" p ON p.id = i."pedidoId"
      LEFT JOIN (
        SELECT "pedidoItemId", SUM(precio) AS extras
        FROM "PedidoItemExtra"
        GROUP BY "pedidoItemId"
      ) e ON e."pedidoItemId" = i.id
      WHERE p.estado = ${ESTADO_VENTA}::"EstadoPedido"
        AND p.fecha BETWEEN ${desde}::date AND ${hasta}::date
      GROUP BY i."nombreProducto"
      ORDER BY unidades DESC, monto DESC
      LIMIT ${limite}
    `;
  }
}

// Variación porcentual con un decimal: (100, 80) -> 25. Si antes fue 0, no hay contra qué comparar.
function variacion(actual: number, anterior: number): number | null {
  if (anterior === 0) {
    return null;
  }
  return Math.round(((actual - anterior) / anterior) * 1000) / 10;
}

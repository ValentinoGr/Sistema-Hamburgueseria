// Consultas agregadas. Agrupa por Pedido.fecha (día comercial) y usa la regla de comun/ventas.ts.
// Donde Prisma no alcanza (sumar extras por ítem, agrupar por hora, tiempos entre estados) se usa $queryRaw.
import { BadRequestException, Injectable } from '@nestjs/common';
import {
  EstadoPago,
  EstadoPedido,
  MedioPago,
  MotivoCancelacion,
  TipoEntrega,
  type CierreCaja,
  type DashboardDia,
  type ExtraVendido,
  type GrillaDiaHora,
  type InformeCancelaciones,
  type InformeEntrega,
  type InformeProductos,
  type ProductoVendido,
  type RangoFechas,
  type ResumenComparado,
  type ResumenPeriodo,
  type TiemposCocina,
  type VentaPorEntrega,
  type VentaPorMedio,
} from '@hamburgueseria/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LocalService } from '../local/local.service.js';
import { diasDelPeriodo, sumarDias } from '../comun/fechas.js';
import { enPeriodo, ESTADO_VENTA, ESTADOS_FINALES, ventasDelPeriodo } from '../comun/ventas.js';

const DIAS_MAXIMOS_PERIODO = 366;
const ORDEN_MEDIOS: MedioPago[] = [MedioPago.EFECTIVO, MedioPago.TRANSFERENCIA, MedioPago.MERCADO_PAGO];
const TIPOS_ENTREGA: TipoEntrega[] = [TipoEntrega.DELIVERY, TipoEntrega.RETIRO];
const MOTIVOS: MotivoCancelacion[] = [
  MotivoCancelacion.CLIENTE_DESISTIO,
  MotivoCancelacion.SIN_STOCK,
  MotivoCancelacion.PAGO_NO_RECIBIDO,
  MotivoCancelacion.OTRO,
];

// Grilla del informe 5: franjas horarias (hora de Argentina) y días de lunes a domingo
const FRANJAS = [
  { etiqueta: 'Hasta 12', desde: 0, hasta: 12 },
  { etiqueta: '12 a 14', desde: 12, hasta: 14 },
  { etiqueta: '14 a 18', desde: 14, hasta: 18 },
  { etiqueta: '18 a 20', desde: 18, hasta: 20 },
  { etiqueta: '20 a 22', desde: 20, hasta: 22 },
  { etiqueta: '22 a 24', desde: 22, hasta: 24 },
];
const DIAS_GRILLA = [
  { nombre: 'Lunes', numero: 1 },
  { nombre: 'Martes', numero: 2 },
  { nombre: 'Miércoles', numero: 3 },
  { nombre: 'Jueves', numero: 4 },
  { nombre: 'Viernes', numero: 5 },
  { nombre: 'Sábado', numero: 6 },
  { nombre: 'Domingo', numero: 0 },
];

@Injectable()
export class InformesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly localService: LocalService,
  ) {}

  // ---------- Dashboard del día ----------

  async dashboard(fecha?: string): Promise<DashboardDia> {
    const dia = fecha ?? (await this.localService.hoy());
    const delDia = enPeriodo(dia, dia);
    const ventas = ventasDelPeriodo(dia, dia);

    const [noCancelados, enCurso, cancelados, totales, masVendidos, porMedioPago, porEntrega] = await Promise.all([
      this.prisma.pedido.count({ where: { ...delDia, estado: { not: EstadoPedido.CANCELADO } } }),
      this.prisma.pedido.count({ where: { ...delDia, estado: { notIn: ESTADOS_FINALES } } }),
      this.prisma.pedido.count({ where: { ...delDia, estado: EstadoPedido.CANCELADO } }),
      this.prisma.pedido.aggregate({ where: ventas, _count: { _all: true }, _sum: { total: true } }),
      this.productosVendidos(dia, dia, 5),
      this.ventasPorMedio(ventas),
      this.ventasPorEntrega(ventas),
    ]);
    const facturacion = totales._sum.total ?? 0;

    return {
      fecha: dia,
      pedidos: noCancelados,
      enCurso,
      entregados: totales._count._all,
      cancelados,
      facturacion,
      ticketPromedio: promedio(facturacion, totales._count._all),
      masVendidos,
      porMedioPago,
      porEntrega,
    };
  }

  // ---------- 1. Resumen por período, comparado con el anterior ----------

  async resumen(desdeQuery?: string, hastaQuery?: string): Promise<ResumenComparado> {
    const { desde, hasta } = await this.rango(desdeQuery, hastaQuery);
    // Mismo largo, pegado antes: si es 08/12 a 14/12, el anterior es 01/12 a 07/12
    const dias = diasDelPeriodo(desde, hasta);
    const rangoAnterior = { desde: sumarDias(desde, -dias), hasta: sumarDias(desde, -1) };

    const [actual, anterior] = await Promise.all([
      this.resumir(desde, hasta),
      this.resumir(rangoAnterior.desde, rangoAnterior.hasta),
    ]);
    return { actual, anterior, rangoAnterior };
  }

  // ---------- 2. Cierre de caja del día ----------

  async cierreCaja(fecha?: string): Promise<CierreCaja> {
    const dia = fecha ?? (await this.localService.hoy());
    const noCancelados: Prisma.PedidoWhereInput = { ...enPeriodo(dia, dia), estado: { not: EstadoPedido.CANCELADO } };
    const confirmados = (medioPago: MedioPago) =>
      this.prisma.pedido.aggregate({
        where: { ...noCancelados, medioPago, estadoPago: EstadoPago.CONFIRMADO },
        _sum: { total: true },
      });

    const [entregados, efectivo, transferencias, mercadoPago, pendientes] = await Promise.all([
      this.prisma.pedido.count({ where: ventasDelPeriodo(dia, dia) }),
      // El efectivo cuenta cuando el pedido se entregó y el cobro se marcó como confirmado
      this.prisma.pedido.aggregate({
        where: { ...ventasDelPeriodo(dia, dia), medioPago: MedioPago.EFECTIVO, estadoPago: EstadoPago.CONFIRMADO },
        _sum: { total: true },
      }),
      confirmados(MedioPago.TRANSFERENCIA),
      confirmados(MedioPago.MERCADO_PAGO),
      // Pendientes: pagos que no son en efectivo y todavía nadie confirmó
      this.prisma.pedido.findMany({
        where: { ...noCancelados, estadoPago: EstadoPago.PENDIENTE, medioPago: { not: MedioPago.EFECTIVO } },
        orderBy: { creadoEn: 'asc' },
        select: { numero: true, clienteNombre: true, medioPago: true, total: true },
      }),
    ]);

    return {
      fecha: dia,
      pedidosEntregados: entregados,
      efectivoEsperado: efectivo._sum.total ?? 0,
      transferenciasConfirmadas: transferencias._sum.total ?? 0,
      mercadoPago: mercadoPago._sum.total ?? 0,
      transferenciasPendientes: {
        monto: pendientes.reduce((suma, pedido) => suma + pedido.total, 0),
        pedidos: pendientes,
      },
    };
  }

  // ---------- 3. Por medio de pago ----------

  async porMedioPago(desdeQuery?: string, hastaQuery?: string): Promise<VentaPorMedio[]> {
    const { desde, hasta } = await this.rango(desdeQuery, hastaQuery);
    return this.ventasPorMedio(ventasDelPeriodo(desde, hasta));
  }

  // ---------- 4. Productos más vendidos ----------

  async productos(desdeQuery?: string, hastaQuery?: string): Promise<InformeProductos> {
    const { desde, hasta } = await this.rango(desdeQuery, hastaQuery);

    const [categorias, productos, extras, porProducto, activos] = await Promise.all([
      this.prisma.categoria.findMany({ orderBy: [{ orden: 'asc' }, { id: 'asc' }], select: { nombre: true } }),
      this.productosVendidos(desde, hasta),
      this.prisma.$queryRaw<ExtraVendido[]>`
        SELECT
          ex."nombreExtra" AS nombre,
          SUM(i.cantidad)::int AS cantidad,
          SUM(ex.precio * i.cantidad)::int AS monto
        FROM "PedidoItemExtra" ex
        JOIN "PedidoItem" i ON i.id = ex."pedidoItemId"
        JOIN "Pedido" p ON p.id = i."pedidoId"
        WHERE p.estado = ${ESTADO_VENTA}::"EstadoPedido"
          AND p.fecha BETWEEN ${desde}::date AND ${hasta}::date
        GROUP BY ex."nombreExtra"
        ORDER BY cantidad DESC, monto DESC
      `,
      // Ventas por producto (por id, para cruzar con los productos activos)
      this.prisma.$queryRaw<{ productoId: number; unidades: number; facturacion: number }[]>`
        SELECT
          i."productoId" AS "productoId",
          SUM(i.cantidad)::int AS unidades,
          SUM((i."precioUnitario" + COALESCE(e.extras, 0)) * i.cantidad)::int AS facturacion
        FROM "PedidoItem" i
        JOIN "Pedido" p ON p.id = i."pedidoId"
        LEFT JOIN (
          SELECT "pedidoItemId", SUM(precio) AS extras FROM "PedidoItemExtra" GROUP BY "pedidoItemId"
        ) e ON e."pedidoItemId" = i.id
        WHERE p.estado = ${ESTADO_VENTA}::"EstadoPedido"
          AND p.fecha BETWEEN ${desde}::date AND ${hasta}::date
          AND i."productoId" IS NOT NULL
        GROUP BY i."productoId"
      `,
      this.prisma.producto.findMany({
        where: { activo: true },
        select: { id: true, nombre: true, categoria: { select: { nombre: true } } },
      }),
    ]);

    // Los que menos se venden: todos los activos, también los que vendieron cero
    const ventasPorId = new Map(porProducto.map((fila) => [fila.productoId, fila]));
    const casiSinVentas = activos
      .map((producto) => ({
        nombre: producto.nombre,
        categoria: producto.categoria.nombre,
        unidades: ventasPorId.get(producto.id)?.unidades ?? 0,
        facturacion: ventasPorId.get(producto.id)?.facturacion ?? 0,
      }))
      .sort((a, b) => a.unidades - b.unidades || a.facturacion - b.facturacion)
      .slice(0, 5);

    return {
      categorias: categorias.map((categoria) => categoria.nombre),
      productos,
      extras,
      casiSinVentas,
    };
  }

  // ---------- 5. Por día y hora ----------

  async diaHora(desdeQuery?: string, hastaQuery?: string): Promise<GrillaDiaHora> {
    const { desde, hasta } = await this.rango(desdeQuery, hastaQuery);

    // creadoEn se guarda en UTC: se pasa a hora de Argentina antes de sacar el día y la hora
    const conteos = await this.prisma.$queryRaw<{ dia: number; hora: number; cantidad: number }[]>`
      SELECT
        EXTRACT(DOW FROM t.local)::int AS dia,
        EXTRACT(HOUR FROM t.local)::int AS hora,
        COUNT(*)::int AS cantidad
      FROM (
        SELECT ("creadoEn" AT TIME ZONE 'UTC') AT TIME ZONE 'America/Argentina/Buenos_Aires' AS local
        FROM "Pedido"
        WHERE estado <> ${EstadoPedido.CANCELADO}::"EstadoPedido"
          AND fecha BETWEEN ${desde}::date AND ${hasta}::date
      ) t
      GROUP BY 1, 2
    `;

    const filas = DIAS_GRILLA.map(({ nombre, numero }) => ({
      dia: nombre,
      valores: FRANJAS.map(({ desde: horaDesde, hasta: horaHasta }) =>
        conteos
          .filter((fila) => fila.dia === numero && fila.hora >= horaDesde && fila.hora < horaHasta)
          .reduce((suma, fila) => suma + fila.cantidad, 0),
      ),
    }));

    return {
      franjas: FRANJAS.map((franja) => franja.etiqueta),
      filas,
      maximo: Math.max(0, ...filas.flatMap((fila) => fila.valores)),
    };
  }

  // ---------- 6. Delivery vs retiro y por zona ----------

  async entrega(desdeQuery?: string, hastaQuery?: string): Promise<InformeEntrega> {
    const { desde, hasta } = await this.rango(desdeQuery, hastaQuery);
    const ventas = ventasDelPeriodo(desde, hasta);

    const [porEntrega, porZonaId, zonas] = await Promise.all([
      this.ventasPorEntrega(ventas),
      this.prisma.pedido.groupBy({
        by: ['zonaEnvioId'],
        where: { ...ventas, zonaEnvioId: { not: null } },
        _count: { _all: true },
        _sum: { costoEnvio: true },
      }),
      this.prisma.zonaEnvio.findMany({ select: { id: true, nombre: true } }),
    ]);
    const nombres = new Map(zonas.map((zona) => [zona.id, zona.nombre]));

    return {
      porEntrega,
      porZona: porZonaId
        .map((fila) => ({
          zona: nombres.get(fila.zonaEnvioId ?? 0) ?? 'Sin zona',
          pedidos: fila._count._all,
          envioCobrado: fila._sum.costoEnvio ?? 0,
        }))
        .sort((a, b) => b.pedidos - a.pedidos),
    };
  }

  // ---------- 7. Tiempos de cocina ----------

  async tiempos(desdeQuery?: string, hastaQuery?: string): Promise<TiemposCocina> {
    const { desde, hasta } = await this.rango(desdeQuery, hastaQuery);
    const { minutosAlerta } = await this.localService.obtenerConfiguracion();

    // Para cada pedido no cancelado: cuándo entró a NUEVO, a LISTO y a ENTREGADO (de PedidoCambioEstado).
    // Después se promedian las diferencias en minutos. ::float8 para que llegue como número común.
    const [fila] = await this.prisma.$queryRaw<
      { medidos: number; nuevoListo: number | null; nuevoEntregado: number | null; demorados: number }[]
    >`
      WITH t AS (
        SELECT
          MIN(c."creadoEn") FILTER (WHERE c."estadoNuevo" = 'NUEVO') AS nuevo,
          MIN(c."creadoEn") FILTER (WHERE c."estadoNuevo" = 'LISTO') AS listo,
          MIN(c."creadoEn") FILTER (WHERE c."estadoNuevo" = 'ENTREGADO') AS entregado
        FROM "Pedido" p
        JOIN "PedidoCambioEstado" c ON c."pedidoId" = p.id
        WHERE p.estado <> ${EstadoPedido.CANCELADO}::"EstadoPedido"
          AND p.fecha BETWEEN ${desde}::date AND ${hasta}::date
        GROUP BY p.id
      )
      SELECT
        COUNT(*) FILTER (WHERE nuevo IS NOT NULL AND listo IS NOT NULL)::int AS medidos,
        AVG(EXTRACT(EPOCH FROM listo - nuevo) / 60)::float8 AS "nuevoListo",
        AVG(EXTRACT(EPOCH FROM entregado - nuevo) / 60)::float8 AS "nuevoEntregado",
        COUNT(*) FILTER (WHERE listo - nuevo > make_interval(mins => ${minutosAlerta}::int))::int AS demorados
      FROM t
    `;

    const medidos = fila?.medidos ?? 0;
    return {
      pedidosMedidos: medidos,
      minutosNuevoListo: fila?.nuevoListo === null || fila?.nuevoListo === undefined ? null : Math.round(fila.nuevoListo),
      minutosNuevoEntregado:
        fila?.nuevoEntregado === null || fila?.nuevoEntregado === undefined ? null : Math.round(fila.nuevoEntregado),
      porcentajeDemorados: medidos === 0 ? 0 : Math.round(((fila?.demorados ?? 0) / medidos) * 100),
      minutosAlerta,
    };
  }

  // ---------- 8. Cancelaciones ----------

  async cancelaciones(desdeQuery?: string, hastaQuery?: string): Promise<InformeCancelaciones> {
    const { desde, hasta } = await this.rango(desdeQuery, hastaQuery);
    const canceladas = await this.prisma.pedido.findMany({
      where: { ...enPeriodo(desde, hasta), estado: EstadoPedido.CANCELADO },
      orderBy: { creadoEn: 'desc' },
      select: {
        numero: true,
        fecha: true,
        total: true,
        motivoCancelacion: true,
        detalleCancelacion: true,
        // Quién canceló: el usuario del cambio a CANCELADO
        cambiosEstado: {
          where: { estadoNuevo: EstadoPedido.CANCELADO },
          orderBy: { creadoEn: 'desc' },
          take: 1,
          select: { usuario: { select: { nombre: true } } },
        },
      },
    });

    return {
      cantidad: canceladas.length,
      monto: canceladas.reduce((suma, pedido) => suma + pedido.total, 0),
      porMotivo: MOTIVOS.map((motivo) => {
        const delMotivo = canceladas.filter((pedido) => pedido.motivoCancelacion === motivo);
        return { motivo, cantidad: delMotivo.length, monto: delMotivo.reduce((suma, pedido) => suma + pedido.total, 0) };
      }).filter((fila) => fila.cantidad > 0),
      detalle: canceladas.map((pedido) => ({
        numero: pedido.numero,
        fecha: pedido.fecha.toISOString().slice(0, 10),
        total: pedido.total,
        motivo: pedido.motivoCancelacion,
        detalle: pedido.detalleCancelacion,
        canceladoPor: pedido.cambiosEstado[0]?.usuario?.nombre ?? null,
      })),
    };
  }

  // ---------- Ayudas ----------

  // Valida el rango; si falta una punta usa la otra, y si faltan las dos, hoy
  private async rango(desdeQuery?: string, hastaQuery?: string): Promise<RangoFechas> {
    const hoy = desdeQuery && hastaQuery ? '' : await this.localService.hoy();
    const desde = desdeQuery ?? hastaQuery ?? hoy;
    const hasta = hastaQuery ?? desdeQuery ?? hoy;

    if (desde > hasta) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Datos inválidos',
        errors: [{ campo: 'desde', mensaje: 'desde no puede ser posterior a hasta' }],
      });
    }
    if (diasDelPeriodo(desde, hasta) > DIAS_MAXIMOS_PERIODO) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Datos inválidos',
        errors: [{ campo: 'hasta', mensaje: `El período puede tener hasta ${DIAS_MAXIMOS_PERIODO} días` }],
      });
    }
    return { desde, hasta };
  }

  private async resumir(desde: string, hasta: string): Promise<ResumenPeriodo> {
    const [ventas, cancelados, enCurso] = await Promise.all([
      this.prisma.pedido.aggregate({
        where: ventasDelPeriodo(desde, hasta),
        _count: { _all: true },
        _sum: { total: true, subtotal: true, costoEnvio: true },
      }),
      this.prisma.pedido.count({ where: { ...enPeriodo(desde, hasta), estado: EstadoPedido.CANCELADO } }),
      this.prisma.pedido.count({ where: { ...enPeriodo(desde, hasta), estado: { notIn: ESTADOS_FINALES } } }),
    ]);
    const total = ventas._sum.total ?? 0;
    return {
      pedidos: ventas._count._all,
      facturacionProductos: ventas._sum.subtotal ?? 0,
      envios: ventas._sum.costoEnvio ?? 0,
      total,
      ticketPromedio: promedio(total, ventas._count._all),
      cancelados,
      enCurso,
    };
  }

  // Monto y porcentaje por medio de pago (solo los que tuvieron ventas)
  private async ventasPorMedio(where: Prisma.PedidoWhereInput): Promise<VentaPorMedio[]> {
    const filas = await this.prisma.pedido.groupBy({
      by: ['medioPago'],
      where,
      _count: { _all: true },
      _sum: { total: true },
    });
    const total = filas.reduce((suma, fila) => suma + (fila._sum.total ?? 0), 0);
    return ORDEN_MEDIOS.flatMap((medioPago) => {
      const fila = filas.find((f) => f.medioPago === medioPago);
      if (!fila) return [];
      const monto = fila._sum.total ?? 0;
      return [{ medioPago, pedidos: fila._count._all, monto, porcentaje: total === 0 ? 0 : Math.round((monto / total) * 100) }];
    });
  }

  // Siempre los dos tipos (con cero si no hubo)
  private async ventasPorEntrega(where: Prisma.PedidoWhereInput): Promise<VentaPorEntrega[]> {
    const filas = await this.prisma.pedido.groupBy({
      by: ['tipoEntrega'],
      where,
      _count: { _all: true },
      _sum: { total: true },
    });
    return TIPOS_ENTREGA.map((tipoEntrega) => {
      const fila = filas.find((f) => f.tipoEntrega === tipoEntrega);
      return { tipoEntrega, pedidos: fila?._count._all ?? 0, monto: fila?._sum.total ?? 0 };
    });
  }

  // Unidades y facturación por producto (con su categoría actual). La facturación de cada ítem
  // incluye la suma de sus extras, por eso es SQL directo. ::int pasa los SUM (bigint) a número común.
  private productosVendidos(desde: string, hasta: string, limite = 1_000_000): Promise<ProductoVendido[]> {
    return this.prisma.$queryRaw<ProductoVendido[]>`
      SELECT
        i."nombreProducto" AS nombre,
        MAX(c.nombre) AS categoria,
        SUM(i.cantidad)::int AS unidades,
        SUM((i."precioUnitario" + COALESCE(e.extras, 0)) * i.cantidad)::int AS facturacion
      FROM "PedidoItem" i
      JOIN "Pedido" p ON p.id = i."pedidoId"
      LEFT JOIN "Producto" pr ON pr.id = i."productoId"
      LEFT JOIN "Categoria" c ON c.id = pr."categoriaId"
      LEFT JOIN (
        SELECT "pedidoItemId", SUM(precio) AS extras FROM "PedidoItemExtra" GROUP BY "pedidoItemId"
      ) e ON e."pedidoItemId" = i.id
      WHERE p.estado = ${ESTADO_VENTA}::"EstadoPedido"
        AND p.fecha BETWEEN ${desde}::date AND ${hasta}::date
      GROUP BY i."nombreProducto"
      ORDER BY unidades DESC, facturacion DESC
      LIMIT ${limite}
    `;
  }
}

function promedio(total: number, cantidad: number): number {
  return cantidad === 0 ? 0 : Math.round(total / cantidad);
}

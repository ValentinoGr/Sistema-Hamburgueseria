// Crea pedidos (recalcula precios en el back), cambia estados y pagos, y consulta.
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import {
  EstadoPedido,
  OrigenPedido,
  TipoEntrega,
  type Pedido,
  type PedidoCreado,
  type PedidoSeguimiento,
  type UsuarioSesion,
} from '@hamburgueseria/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LocalService } from '../local/local.service.js';
import { PedidosGateway } from '../tiempo-real/pedidos.gateway.js';
import type { ErrorDeCampo } from '../comun/validacion.js';
import { aFechaDb, deFechaDb } from '../comun/fechas.js';
import { esErrorDeUnico } from '../comun/prisma-errores.js';
import { enPeriodo, ESTADOS_FINALES } from '../comun/ventas.js';
import type { CrearPedidoDto } from './dto/crear-pedido.dto.js';
import type { CambiarEstadoDto } from './dto/cambiar-estado.dto.js';
import type { CambiarPagoDto } from './dto/cambiar-pago.dto.js';
import type { FiltrarPedidosDto } from './dto/filtrar-pedidos.dto.js';
import { aPedido, aPedidoSeguimiento, INCLUDE_PEDIDO, type PedidoConDetalle } from './pedidos.formato.js';
import { motivoDeRechazo, puedeCancelar } from './transiciones.js';

// Cuántas veces reintentar si dos pedidos llegan juntos y se pisan el número del día
const INTENTOS_NUMERO = 5;

// Lo que se trae de cada producto para validar y calcular el precio
const INCLUDE_PRODUCTO = {
  // Solo las opciones que no están dadas de baja (activo); los extras además se chequean por stock
  tamanos: { where: { tamano: { activo: true } }, include: { tamano: true }, orderBy: { tamano: { orden: 'asc' } } },
  extras: { where: { extra: { activo: true } }, include: { extra: true } },
  ingredientes: { where: { ingrediente: { activo: true } }, include: { ingrediente: true } },
} satisfies Prisma.ProductoInclude;

type ProductoParaPedido = Prisma.ProductoGetPayload<{ include: typeof INCLUDE_PRODUCTO }>;

@Injectable()
export class PedidosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly localService: LocalService,
    private readonly gateway: PedidosGateway,
  ) {}

  // ---------- POST /api/pedidos (web) y POST /api/pedidos/caja (personal) ----------

  // cargadoPor: el usuario de caja/admin que lo carga a mano. Si no viene, es un pedido web del cliente.
  async crear(datos: CrearPedidoDto, cargadoPor?: UsuarioSesion): Promise<PedidoCreado> {
    const esDeCaja = cargadoPor !== undefined;

    // 1. ¿El local acepta pedidos? Solo para la web: la caja carga pedidos que ya llegaron
    //    (teléfono o mostrador), así que puede aunque esté cerrado o pausado.
    if (!esDeCaja) {
      const estadoLocal = await this.localService.obtenerEstado();
      if (!estadoLocal.aceptaPedidos) {
        throw new ConflictException(
          estadoLocal.pedidosPausados
            ? 'Los pedidos están pausados en este momento'
            : 'El local está cerrado. Revisá los horarios de atención',
        );
      }
    }

    // 2. Traer los productos pedidos con lo que pueden personalizar
    const productoIds = [...new Set(datos.items.map((item) => item.productoId))];
    const productos = await this.prisma.producto.findMany({
      where: { id: { in: productoIds }, activo: true, categoria: { activa: true } },
      include: INCLUDE_PRODUCTO,
    });
    const productosPorId = new Map(productos.map((producto) => [producto.id, producto]));

    // 3. Validar cada ítem contra la base y armar su snapshot con los precios de HOY.
    //    Juntamos todos los errores para devolverlos de una vez.
    const errores: ErrorDeCampo[] = [];
    const items = datos.items.map((item, indice) =>
      armarItem(item, productosPorId.get(item.productoId), `items.${indice}`, errores),
    );

    // 4. Envío
    let zonaEnvioId: number | null = null;
    let costoEnvio = 0;
    if (datos.tipoEntrega === TipoEntrega.DELIVERY) {
      const zona = await this.prisma.zonaEnvio.findFirst({
        where: { id: datos.zonaEnvioId ?? undefined, activa: true },
      });
      if (!zona) {
        errores.push({ campo: 'zonaEnvioId', mensaje: 'La zona de envío no existe o no está disponible' });
      } else {
        zonaEnvioId = zona.id;
        costoEnvio = zona.costo;
      }
    }

    if (errores.length > 0) {
      throw new BadRequestException({ statusCode: 400, message: 'Datos inválidos', errors: errores });
    }

    // 5. Totales (los calcula el back, nunca vienen del front)
    const subtotal = items.reduce((suma, item) => suma + item.total, 0);
    const total = subtotal + costoEnvio;
    const fecha = await this.localService.hoy();

    // 6. Guardar. El número se reinicia cada día: es el máximo del día + 1.
    //    Si otro pedido tomó el mismo número al mismo tiempo, el @@unique([fecha, numero])
    //    lo rechaza (P2002) y probamos con el siguiente.
    const pedido = await this.guardarConNumero(
      fecha,
      (numero) => ({
        fecha: aFechaDb(fecha),
        numero,
        origen: esDeCaja ? OrigenPedido.CAJA : OrigenPedido.WEB,
        clienteNombre: datos.clienteNombre,
        clienteTelefono: datos.clienteTelefono,
        tipoEntrega: datos.tipoEntrega,
        zonaEnvioId,
        direccion: datos.tipoEntrega === TipoEntrega.DELIVERY ? (datos.direccion ?? null) : null,
        medioPago: datos.medioPago,
        subtotal,
        costoEnvio,
        total,
        // Primer registro del historial: nace en NUEVO (con el usuario de caja si lo cargó el personal)
        cambiosEstado: {
          create: { estadoAnterior: null, estadoNuevo: EstadoPedido.NUEVO, usuarioId: cargadoPor?.id ?? null },
        },
      }),
      items.map((item) => item.datos),
    );

    // 7. Avisar a la cocina, la caja y el admin
    this.gateway.emitirPedidoNuevo(pedido);

    return {
      numero: pedido.numero,
      fecha: deFechaDb(pedido.fecha),
      tokenSeguimiento: pedido.tokenSeguimiento,
      estado: pedido.estado,
      subtotal: pedido.subtotal,
      costoEnvio: pedido.costoEnvio,
      total: pedido.total,
    };
  }

  // Guarda el pedido y sus ítems en una transacción (todo o nada).
  // Los ítems se crean de a uno para que queden en el mismo orden en que los cargó el cliente.
  private async guardarConNumero(
    fecha: string,
    armarDatos: (numero: number) => Prisma.PedidoUncheckedCreateInput,
    items: Prisma.PedidoItemCreateWithoutPedidoInput[],
  ): Promise<PedidoConDetalle> {
    for (let intento = 1; ; intento++) {
      try {
        return await this.prisma.$transaction(async (tx) => {
          const { _max } = await tx.pedido.aggregate({
            where: { fecha: aFechaDb(fecha) },
            _max: { numero: true },
          });
          const numero = (_max.numero ?? 0) + 1;

          const { id } = await tx.pedido.create({ data: armarDatos(numero), select: { id: true } });
          for (const item of items) {
            await tx.pedidoItem.create({ data: { ...item, pedido: { connect: { id } } } });
          }
          return tx.pedido.findUniqueOrThrow({ where: { id }, include: INCLUDE_PEDIDO });
        });
      } catch (error) {
        if (!esErrorDeUnico(error) || intento >= INTENTOS_NUMERO) {
          throw error;
        }
      }
    }
  }

  // ---------- GET /api/pedidos/seguimiento/:token (público) ----------

  async obtenerSeguimiento(token: string): Promise<PedidoSeguimiento> {
    // Si no es un UUID ni consultamos (la columna es uuid y Postgres daría error)
    if (!isUUID(token)) {
      throw new NotFoundException('Pedido no encontrado');
    }
    const pedido = await this.prisma.pedido.findUnique({
      where: { tokenSeguimiento: token },
      include: INCLUDE_PEDIDO,
    });
    if (!pedido) {
      throw new NotFoundException('Pedido no encontrado');
    }
    return aPedidoSeguimiento(pedido);
  }

  // ---------- GET /api/pedidos (personal) ----------

  // Por rango de días comerciales (desde/hasta). Si no vienen, un solo día: fecha, o hoy.
  async listar(filtro: FiltrarPedidosDto): Promise<Pedido[]> {
    const hoy = filtro.fecha ?? (await this.localService.hoy());
    const desde = filtro.desde ?? filtro.hasta ?? hoy;
    const hasta = filtro.hasta ?? filtro.desde ?? hoy;
    if (desde > hasta) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Datos inválidos',
        errors: [{ campo: 'desde', mensaje: 'desde no puede ser posterior a hasta' }],
      });
    }

    const pedidos = await this.prisma.pedido.findMany({
      where: {
        ...enPeriodo(desde, hasta),
        ...(filtro.estado && filtro.estado.length > 0 ? { estado: { in: filtro.estado } } : {}),
      },
      orderBy: { creadoEn: 'asc' },
      include: INCLUDE_PEDIDO,
    });
    return pedidos.map(aPedido);
  }

  // Pantalla de cocina: todos los que están en curso, sin importar el día
  // (un pedido de anoche que sigue abierto no tiene que desaparecer al cambiar el día comercial).
  async listarEnCurso(): Promise<Pedido[]> {
    const pedidos = await this.prisma.pedido.findMany({
      where: { estado: { notIn: ESTADOS_FINALES } },
      orderBy: { creadoEn: 'asc' },
      include: INCLUDE_PEDIDO,
    });
    return pedidos.map(aPedido);
  }

  async obtenerPorId(id: number): Promise<Pedido> {
    return aPedido(await this.buscarOFallar(id));
  }

  // ---------- PATCH /api/pedidos/:id/estado ----------

  async cambiarEstado(id: number, datos: CambiarEstadoDto, usuario: UsuarioSesion): Promise<Pedido> {
    if (datos.estado === EstadoPedido.CANCELADO && !puedeCancelar(usuario.rol)) {
      throw new ForbiddenException('Solo ADMIN o CAJA pueden cancelar pedidos');
    }

    const actual = await this.buscarOFallar(id);
    const motivo = motivoDeRechazo(actual.estado, datos.estado, actual.tipoEntrega);
    if (motivo) {
      throw new ConflictException(motivo);
    }

    const esCancelacion = datos.estado === EstadoPedido.CANCELADO;

    const pedido = await this.prisma.$transaction(async (tx) => {
      // Solo actualiza si sigue en el estado que leímos: si dos personas tocan el botón
      // a la vez, la segunda no avanza dos pasos.
      const { count } = await tx.pedido.updateMany({
        where: { id, estado: actual.estado },
        data: {
          estado: datos.estado,
          ...(esCancelacion
            ? { motivoCancelacion: datos.motivoCancelacion, detalleCancelacion: datos.detalleCancelacion ?? null }
            : {}),
        },
      });
      if (count === 0) {
        throw new ConflictException('El pedido cambió mientras tanto. Recargá y probá de nuevo');
      }

      await tx.pedidoCambioEstado.create({
        data: { pedidoId: id, estadoAnterior: actual.estado, estadoNuevo: datos.estado, usuarioId: usuario.id },
      });

      return tx.pedido.findUniqueOrThrow({ where: { id }, include: INCLUDE_PEDIDO });
    });

    this.gateway.emitirCambioDeEstado(pedido);
    return aPedido(pedido);
  }

  // ---------- PATCH /api/pedidos/:id/pago ----------

  async cambiarPago(id: number, datos: CambiarPagoDto, usuario: UsuarioSesion): Promise<Pedido> {
    await this.buscarOFallar(id);

    // pagoConfirmadoPor/En guardan quién y cuándo decidió (confirmó o rechazó)
    const pedido = await this.prisma.pedido.update({
      where: { id },
      data: {
        estadoPago: datos.estadoPago,
        pagoConfirmadoPorId: usuario.id,
        pagoConfirmadoEn: new Date(),
      },
      include: INCLUDE_PEDIDO,
    });

    this.gateway.emitirCambioDePago(pedido);
    return aPedido(pedido);
  }

  private async buscarOFallar(id: number): Promise<PedidoConDetalle> {
    const pedido = await this.prisma.pedido.findUnique({ where: { id }, include: INCLUDE_PEDIDO });
    if (!pedido) {
      throw new NotFoundException('Pedido no encontrado');
    }
    return pedido;
  }
}

// ---------- Validación y cálculo de un ítem ----------

interface ItemArmado {
  total: number;
  datos: Prisma.PedidoItemCreateWithoutPedidoInput;
}

// Valida el ítem contra el producto de la base. Si algo está mal, agrega el error a la lista.
// Devuelve el snapshot del ítem (nombres y precios de hoy) listo para guardar.
function armarItem(
  item: CrearPedidoDto['items'][number],
  producto: ProductoParaPedido | undefined,
  campo: string,
  errores: ErrorDeCampo[],
): ItemArmado {
  const vacio: ItemArmado = { total: 0, datos: { nombreProducto: '', precioUnitario: 0, cantidad: 0 } };

  if (!producto) {
    errores.push({ campo: `${campo}.productoId`, mensaje: 'El producto no existe' });
    return vacio;
  }
  if (!producto.disponible) {
    errores.push({ campo: `${campo}.productoId`, mensaje: `${producto.nombre}: sin stock por hoy` });
    return vacio;
  }

  const pidePersonalizacion =
    (item.tamanoId ?? null) !== null || item.extraIds.length > 0 || item.sinIngredienteIds.length > 0;
  if (!producto.esPersonalizable && pidePersonalizacion) {
    errores.push({ campo, mensaje: `${producto.nombre} no se puede personalizar` });
    return vacio;
  }

  // Tamaño: el elegido, o si el producto tiene tamaños y no eligió, el primero (Simple)
  // (igual que la carta: si no es personalizable, no tiene tamaños)
  const tamanos = producto.esPersonalizable ? producto.tamanos.map((fila) => fila.tamano) : [];
  let tamano: (typeof tamanos)[number] | null = tamanos[0] ?? null;
  if (item.tamanoId !== undefined && item.tamanoId !== null) {
    tamano = tamanos.find((opcion) => opcion.id === item.tamanoId) ?? null;
    if (!tamano) {
      errores.push({ campo: `${campo}.tamanoId`, mensaje: `Ese tamaño no está disponible para ${producto.nombre}` });
    }
  }

  // Extras: tienen que estar habilitados para el producto y disponibles
  const extrasDelProducto = new Map(producto.extras.map((fila) => [fila.extra.id, fila.extra]));
  const extras = item.extraIds.flatMap((extraId) => {
    const extra = extrasDelProducto.get(extraId);
    if (!extra || !extra.disponible) {
      errores.push({ campo: `${campo}.extraIds`, mensaje: `Hay un extra que no está disponible para ${producto.nombre}` });
      return [];
    }
    return [extra];
  });

  // Ingredientes a sacar: tienen que ser del producto
  const ingredientesDelProducto = new Map(
    producto.ingredientes.map((fila) => [fila.ingrediente.id, fila.ingrediente]),
  );
  const sinIngredientes = item.sinIngredienteIds.flatMap((ingredienteId) => {
    const ingrediente = ingredientesDelProducto.get(ingredienteId);
    if (!ingrediente) {
      errores.push({ campo: `${campo}.sinIngredienteIds`, mensaje: `Hay un ingrediente que no es de ${producto.nombre}` });
      return [];
    }
    return [ingrediente];
  });

  const precioUnitario = producto.precio + (tamano?.precioAdicional ?? 0);
  const precioExtras = extras.reduce((suma, extra) => suma + extra.precio, 0);
  const nota = item.nota && item.nota.length > 0 ? item.nota : null;

  return {
    total: (precioUnitario + precioExtras) * item.cantidad,
    datos: {
      producto: { connect: { id: producto.id } },
      nombreProducto: producto.nombre,
      tamanoNombre: tamano?.nombre ?? null,
      precioUnitario,
      cantidad: item.cantidad,
      nota,
      extras: { create: extras.map((extra) => ({ nombreExtra: extra.nombre, precio: extra.precio })) },
      sinIngredientes: {
        create: sinIngredientes.map((ingrediente) => ({ nombreIngrediente: ingrediente.nombre })),
      },
    },
  };
}

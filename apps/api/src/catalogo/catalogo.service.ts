// Consultas y cambios del catálogo. Nunca borra productos: baja lógica con activo = false.
// Los cambios impactan al instante en GET /api/carta (la carta se arma en cada request).
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  CategoriaAdmin,
  ExtraAdmin,
  IngredienteAdmin,
  ProductoAdmin,
  TamanoAdmin,
} from '@hamburgueseria/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { esErrorDeUnico } from '../comun/prisma-errores.js';
import type { ErrorDeCampo } from '../comun/validacion.js';
import type { ActualizarCategoriaDto, CrearCategoriaDto } from './dto/categoria.dto.js';
import type {
  ActualizarExtraDto,
  ActualizarTamanoDto,
  CrearExtraDto,
  CrearIngredienteDto,
} from './dto/extra.dto.js';
import type { ActualizarProductoDto, CrearProductoDto } from './dto/producto.dto.js';

const INCLUDE_PRODUCTO_ADMIN = {
  categoria: { select: { nombre: true } },
  tamanos: { select: { tamanoId: true }, orderBy: { tamano: { orden: 'asc' } } },
  extras: { select: { extraId: true }, orderBy: { extraId: 'asc' } },
  ingredientes: { select: { ingredienteId: true }, orderBy: { ingredienteId: 'asc' } },
} satisfies Prisma.ProductoInclude;

type ProductoConRelaciones = Prisma.ProductoGetPayload<{ include: typeof INCLUDE_PRODUCTO_ADMIN }>;

function aProductoAdmin(producto: ProductoConRelaciones): ProductoAdmin {
  return {
    id: producto.id,
    categoriaId: producto.categoriaId,
    categoriaNombre: producto.categoria.nombre,
    nombre: producto.nombre,
    descripcion: producto.descripcion,
    precio: producto.precio,
    imagenUrl: producto.imagenUrl,
    disponible: producto.disponible,
    esPersonalizable: producto.esPersonalizable,
    orden: producto.orden,
    activo: producto.activo,
    tamanoIds: producto.tamanos.map((fila) => fila.tamanoId),
    extraIds: producto.extras.map((fila) => fila.extraId),
    ingredienteIds: producto.ingredientes.map((fila) => fila.ingredienteId),
  };
}

@Injectable()
export class CatalogoService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Categorías ----------

  listarCategorias(): Promise<CategoriaAdmin[]> {
    return this.prisma.categoria.findMany({ orderBy: [{ orden: 'asc' }, { id: 'asc' }] });
  }

  async crearCategoria(datos: CrearCategoriaDto): Promise<CategoriaAdmin> {
    try {
      return await this.prisma.categoria.create({ data: datos });
    } catch (error) {
      throw traducirUnico(error, 'Ya existe una categoría con ese nombre');
    }
  }

  async actualizarCategoria(id: number, datos: ActualizarCategoriaDto): Promise<CategoriaAdmin> {
    await this.existeOFallar('categoria', id);
    try {
      return await this.prisma.categoria.update({ where: { id }, data: datos });
    } catch (error) {
      throw traducirUnico(error, 'Ya existe una categoría con ese nombre');
    }
  }

  // ---------- Productos ----------

  async listarProductos(): Promise<ProductoAdmin[]> {
    const productos = await this.prisma.producto.findMany({
      orderBy: [{ categoria: { orden: 'asc' } }, { orden: 'asc' }, { id: 'asc' }],
      include: INCLUDE_PRODUCTO_ADMIN,
    });
    return productos.map(aProductoAdmin);
  }

  async obtenerProducto(id: number): Promise<ProductoAdmin> {
    const producto = await this.prisma.producto.findUnique({ where: { id }, include: INCLUDE_PRODUCTO_ADMIN });
    if (!producto) {
      throw new NotFoundException('Producto no encontrado');
    }
    return aProductoAdmin(producto);
  }

  async crearProducto(datos: CrearProductoDto): Promise<ProductoAdmin> {
    const { tamanoIds, extraIds, ingredienteIds, ...campos } = datos;
    await this.validarReferencias(datos);

    const producto = await this.prisma.producto.create({
      data: {
        ...campos,
        tamanos: { create: (tamanoIds ?? []).map((tamanoId) => ({ tamanoId })) },
        extras: { create: (extraIds ?? []).map((extraId) => ({ extraId })) },
        ingredientes: { create: (ingredienteIds ?? []).map((ingredienteId) => ({ ingredienteId })) },
      },
    });
    return this.obtenerProducto(producto.id);
  }

  async actualizarProducto(id: number, datos: ActualizarProductoDto): Promise<ProductoAdmin> {
    await this.existeOFallar('producto', id);
    const { tamanoIds, extraIds, ingredienteIds, ...campos } = datos;
    await this.validarReferencias(datos);

    // Todo junto o nada: si falla algo, no queda el producto a medio editar
    await this.prisma.$transaction(async (tx) => {
      await tx.producto.update({ where: { id }, data: campos });

      // Las listas que vienen reemplazan a las anteriores
      if (tamanoIds) {
        await tx.productoTamano.deleteMany({ where: { productoId: id } });
        await tx.productoTamano.createMany({ data: tamanoIds.map((tamanoId) => ({ productoId: id, tamanoId })) });
      }
      if (extraIds) {
        await tx.productoExtra.deleteMany({ where: { productoId: id } });
        await tx.productoExtra.createMany({ data: extraIds.map((extraId) => ({ productoId: id, extraId })) });
      }
      if (ingredienteIds) {
        await tx.productoIngrediente.deleteMany({ where: { productoId: id } });
        await tx.productoIngrediente.createMany({
          data: ingredienteIds.map((ingredienteId) => ({ productoId: id, ingredienteId })),
        });
      }
    });
    return this.obtenerProducto(id);
  }

  // ---------- Extras ----------

  listarExtras(): Promise<ExtraAdmin[]> {
    return this.prisma.extra.findMany({ orderBy: { id: 'asc' } });
  }

  crearExtra(datos: CrearExtraDto): Promise<ExtraAdmin> {
    return this.prisma.extra.create({ data: datos });
  }

  async actualizarExtra(id: number, datos: ActualizarExtraDto): Promise<ExtraAdmin> {
    await this.existeOFallar('extra', id);
    return this.prisma.extra.update({ where: { id }, data: datos });
  }

  // ---------- Tamaños ----------

  listarTamanos(): Promise<TamanoAdmin[]> {
    return this.prisma.tamano.findMany({ orderBy: { orden: 'asc' } });
  }

  async actualizarTamano(id: number, datos: ActualizarTamanoDto): Promise<TamanoAdmin> {
    await this.existeOFallar('tamano', id);
    return this.prisma.tamano.update({ where: { id }, data: datos });
  }

  // ---------- Ingredientes ----------

  listarIngredientes(): Promise<IngredienteAdmin[]> {
    return this.prisma.ingrediente.findMany({ orderBy: { nombre: 'asc' } });
  }

  async crearIngrediente(datos: CrearIngredienteDto): Promise<IngredienteAdmin> {
    try {
      return await this.prisma.ingrediente.create({ data: datos });
    } catch (error) {
      throw traducirUnico(error, 'Ya existe un ingrediente con ese nombre');
    }
  }

  // ---------- Ayudas ----------

  private async existeOFallar(
    tabla: 'categoria' | 'producto' | 'extra' | 'tamano',
    id: number,
  ): Promise<void> {
    const nombres = { categoria: 'Categoría', producto: 'Producto', extra: 'Extra', tamano: 'Tamaño' };
    const consultas = {
      categoria: () => this.prisma.categoria.count({ where: { id } }),
      producto: () => this.prisma.producto.count({ where: { id } }),
      extra: () => this.prisma.extra.count({ where: { id } }),
      tamano: () => this.prisma.tamano.count({ where: { id } }),
    };
    if ((await consultas[tabla]()) === 0) {
      throw new NotFoundException(`${nombres[tabla]} no encontrado`);
    }
  }

  // Chequea que la categoría, los tamaños, extras e ingredientes que mandan existan
  private async validarReferencias(datos: {
    categoriaId?: number;
    tamanoIds?: number[];
    extraIds?: number[];
    ingredienteIds?: number[];
  }): Promise<void> {
    const errores: ErrorDeCampo[] = [];

    if (datos.categoriaId !== undefined) {
      const existe = await this.prisma.categoria.count({ where: { id: datos.categoriaId } });
      if (existe === 0) {
        errores.push({ campo: 'categoriaId', mensaje: 'La categoría no existe' });
      }
    }
    if (datos.tamanoIds && datos.tamanoIds.length > 0) {
      const encontrados = await this.prisma.tamano.count({ where: { id: { in: datos.tamanoIds } } });
      if (encontrados !== datos.tamanoIds.length) {
        errores.push({ campo: 'tamanoIds', mensaje: 'Algún tamaño no existe' });
      }
    }
    if (datos.extraIds && datos.extraIds.length > 0) {
      const encontrados = await this.prisma.extra.count({ where: { id: { in: datos.extraIds } } });
      if (encontrados !== datos.extraIds.length) {
        errores.push({ campo: 'extraIds', mensaje: 'Algún extra no existe' });
      }
    }
    if (datos.ingredienteIds && datos.ingredienteIds.length > 0) {
      const encontrados = await this.prisma.ingrediente.count({ where: { id: { in: datos.ingredienteIds } } });
      if (encontrados !== datos.ingredienteIds.length) {
        errores.push({ campo: 'ingredienteIds', mensaje: 'Algún ingrediente no existe' });
      }
    }

    if (errores.length > 0) {
      throw new BadRequestException({ statusCode: 400, message: 'Datos inválidos', errors: errores });
    }
  }
}

// Si el error es de @unique, lo convierte en un 409 con un mensaje claro. Si no, lo deja como está.
function traducirUnico(error: unknown, mensaje: string): unknown {
  return esErrorDeUnico(error) ? new ConflictException(mensaje) : error;
}

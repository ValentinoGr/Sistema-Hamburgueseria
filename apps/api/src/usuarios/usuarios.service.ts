// Reglas: nunca borrar, no desactivar ni bajar de rol al último ADMIN activo ni a uno mismo.
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { Rol, type UsuarioAdmin, type UsuarioSesion } from '@hamburgueseria/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { PedidosGateway } from '../tiempo-real/pedidos.gateway.js';
import { esErrorDeUnico } from '../comun/prisma-errores.js';
import type { CrearUsuarioDto } from './dto/crear-usuario.dto.js';
import type { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto.js';
import type { CambiarPasswordDto, ResetearPasswordDto } from './dto/cambiar-password.dto.js';

// Mismo costo que el seed
const COSTO_BCRYPT = 10;

// Lo que se devuelve de un usuario: NUNCA el passwordHash
const SELECT_USUARIO = {
  id: true,
  nombre: true,
  email: true,
  rol: true,
  activo: true,
  creadoEn: true,
} as const;

type UsuarioDb = { id: number; nombre: string; email: string; rol: Rol; activo: boolean; creadoEn: Date };

function aUsuarioAdmin(usuario: UsuarioDb): UsuarioAdmin {
  return { ...usuario, creadoEn: usuario.creadoEn.toISOString() };
}

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PedidosGateway,
  ) {}

  async listar(): Promise<UsuarioAdmin[]> {
    const usuarios = await this.prisma.usuario.findMany({
      select: SELECT_USUARIO,
      orderBy: [{ activo: 'desc' }, { nombre: 'asc' }],
    });
    return usuarios.map(aUsuarioAdmin);
  }

  async crear(datos: CrearUsuarioDto): Promise<UsuarioAdmin> {
    const passwordHash = await bcrypt.hash(datos.password, COSTO_BCRYPT);
    try {
      const usuario = await this.prisma.usuario.create({
        data: { nombre: datos.nombre, email: datos.email, rol: datos.rol, passwordHash },
        select: SELECT_USUARIO,
      });
      return aUsuarioAdmin(usuario);
    } catch (error) {
      throw esErrorDeUnico(error) ? new ConflictException('Ya existe un usuario con ese email') : error;
    }
  }

  async actualizar(id: number, datos: ActualizarUsuarioDto, yo: UsuarioSesion): Promise<UsuarioAdmin> {
    const actual = await this.buscarOFallar(id);

    const loDesactiva = datos.activo === false && actual.activo;
    const leCambiaElRol = datos.rol !== undefined && datos.rol !== actual.rol;

    // Regla 1: a uno mismo no
    if (id === yo.id && (loDesactiva || leCambiaElRol)) {
      throw new ConflictException('No podés desactivarte ni cambiarte el rol a vos mismo');
    }

    // Regla 2: siempre tiene que quedar al menos un ADMIN activo
    const dejaDeSerAdminActivo = actual.rol === Rol.ADMIN && actual.activo && (loDesactiva || leCambiaElRol);
    if (dejaDeSerAdminActivo) {
      const otrosAdmins = await this.prisma.usuario.count({
        where: { rol: Rol.ADMIN, activo: true, id: { not: id } },
      });
      if (otrosAdmins === 0) {
        throw new ConflictException('Es el último ADMIN activo: no se puede desactivar ni cambiarle el rol');
      }
    }

    let usuario: UsuarioDb;
    try {
      usuario = await this.prisma.usuario.update({ where: { id }, data: datos, select: SELECT_USUARIO });
    } catch (error) {
      throw esErrorDeUnico(error) ? new ConflictException('Ya existe un usuario con ese email') : error;
    }

    // Si lo desactivamos, le cortamos también los WebSockets abiertos (el HTTP ya lo corta el guard)
    if (loDesactiva) {
      this.gateway.desconectarUsuario(id);
    }
    return aUsuarioAdmin(usuario);
  }

  // ADMIN pone una contraseña nueva (sin recuperación por email: se la pasa en persona)
  async resetearPassword(id: number, datos: ResetearPasswordDto): Promise<void> {
    await this.buscarOFallar(id);
    const passwordHash = await bcrypt.hash(datos.passwordNueva, COSTO_BCRYPT);
    await this.prisma.usuario.update({ where: { id }, data: { passwordHash } });
  }

  // Cada uno cambia la suya, confirmando la actual
  async cambiarPasswordPropia(yo: UsuarioSesion, datos: CambiarPasswordDto): Promise<void> {
    const usuario = await this.prisma.usuario.findUniqueOrThrow({ where: { id: yo.id } });
    const correcta = await bcrypt.compare(datos.passwordActual, usuario.passwordHash);
    if (!correcta) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Datos inválidos',
        errors: [{ campo: 'passwordActual', mensaje: 'La contraseña actual no es correcta' }],
      });
    }
    const passwordHash = await bcrypt.hash(datos.passwordNueva, COSTO_BCRYPT);
    await this.prisma.usuario.update({ where: { id: yo.id }, data: { passwordHash } });
  }

  private async buscarOFallar(id: number): Promise<UsuarioDb> {
    const usuario = await this.prisma.usuario.findUnique({ where: { id }, select: SELECT_USUARIO });
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return usuario;
  }
}

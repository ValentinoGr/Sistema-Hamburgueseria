// Valida email y contraseña (bcrypt), arma el JWT según el rol y busca al usuario actual.
import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { Rol, type RespuestaLogin } from '@hamburgueseria/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PayloadJwt } from './payload-jwt.js';

// Si no están en el .env: 12 horas para ADMIN y CAJA, 30 días para COCINA (cuenta compartida de la tablet)
const SEGUNDOS_POR_DEFECTO = 43200;
const SEGUNDOS_COCINA_POR_DEFECTO = 30 * 24 * 60 * 60;
// Mismo costo de bcrypt que el seed y UsuariosService
export const COSTO_BCRYPT = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(email: string, password: string): Promise<RespuestaLogin> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
    });

    // Si el usuario no existe, ni comparamos: la contraseña cuenta como incorrecta
    const passwordCorrecta = usuario
      ? await bcrypt.compare(password, usuario.passwordHash)
      : false;

    // Mismo mensaje para los tres casos: no le decimos a nadie qué emails existen
    if (!usuario || !passwordCorrecta || !usuario.activo) {
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }

    // La cocina usa una cuenta compartida en un dispositivo fijo: la sesión dura más
    const segundos =
      usuario.rol === Rol.COCINA
        ? Number(this.config.get('JWT_EXPIRA_SEGUNDOS_COCINA') ?? SEGUNDOS_COCINA_POR_DEFECTO)
        : Number(this.config.get('JWT_EXPIRA_SEGUNDOS') ?? SEGUNDOS_POR_DEFECTO);

    const payload: PayloadJwt = { sub: usuario.id, rol: usuario.rol };
    const token = await this.jwt.signAsync(payload, { expiresIn: segundos });

    return {
      token,
      expiraEn: new Date(Date.now() + segundos * 1000).toISOString(),
      usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
    };
  }

  // Cada usuario cambia su propia contraseña, confirmando la actual
  async cambiarPassword(usuarioId: number, passwordActual: string, passwordNueva: string): Promise<void> {
    const usuario = await this.prisma.usuario.findUniqueOrThrow({ where: { id: usuarioId } });
    const correcta = await bcrypt.compare(passwordActual, usuario.passwordHash);
    if (!correcta) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Datos inválidos',
        errors: [{ campo: 'passwordActual', mensaje: 'La contraseña actual no es correcta' }],
      });
    }
    const passwordHash = await bcrypt.hash(passwordNueva, COSTO_BCRYPT);
    await this.prisma.usuario.update({ where: { id: usuarioId }, data: { passwordHash } });
  }
}

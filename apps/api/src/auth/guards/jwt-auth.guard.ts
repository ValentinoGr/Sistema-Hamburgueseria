// Guard: lee el Bearer token, lo verifica y chequea que el usuario siga activo en cada request.
// Está registrado como guard global: corre antes de TODOS los endpoints, salvo los @Publico().
import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ES_PUBLICO } from '../decoradores/publico.decorator.js';
import type { PayloadJwt } from '../payload-jwt.js';
import type { RequestConUsuario } from '../request-con-usuario.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    // 0. Solo para HTTP. Los WebSockets se autentican al conectarse (ver PedidosGateway).
    if (contexto.getType() !== 'http') {
      return true;
    }

    // 1. ¿El endpoint o su controller tienen @Publico()? Entonces pasa sin token.
    const esPublico = this.reflector.getAllAndOverride<boolean>(ES_PUBLICO, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    if (esPublico) {
      return true;
    }

    // 2. Leer el token del header "Authorization: Bearer <token>"
    const request = contexto.switchToHttp().getRequest<RequestConUsuario>();
    const token = extraerToken(request);
    if (!token) {
      throw new UnauthorizedException('Falta el token de acceso');
    }

    // 3. Verificar la firma y que no esté vencido
    let payload: PayloadJwt;
    try {
      payload = await this.jwt.verifyAsync<PayloadJwt>(token);
    } catch {
      throw new UnauthorizedException('Token inválido o vencido');
    }

    // 4. Buscar al usuario en la base: si lo desactivaron, el token deja de servir al instante.
    //    El rol también sale de la base, no del token: si se lo cambian, aplica en la próxima request.
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: payload.sub },
      select: { id: true, nombre: true, email: true, rol: true, activo: true },
    });
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('Usuario inexistente o desactivado');
    }

    // 5. Dejar el usuario en la request para @UsuarioActual() y RolesGuard
    request.usuario = { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol };
    return true;
  }
}

// "Bearer eyJhbGci..." -> "eyJhbGci..."
function extraerToken(request: RequestConUsuario): string | undefined {
  const encabezado = request.headers.authorization;
  if (!encabezado) {
    return undefined;
  }
  const [tipo, token] = encabezado.split(' ');
  if (tipo !== 'Bearer' || !token) {
    return undefined;
  }
  return token;
}

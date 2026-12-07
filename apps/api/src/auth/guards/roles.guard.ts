// Guard: deja pasar solo a los roles indicados con @Roles().
// Corre después de JwtAuthGuard, que ya dejó el usuario en la request.
import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Rol } from '@hamburgueseria/shared';
import { ROLES } from '../decoradores/roles.decorator.js';
import type { RequestConUsuario } from '../request-con-usuario.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext): boolean {
    // Solo para HTTP (los WebSockets no usan @Roles)
    if (contexto.getType() !== 'http') {
      return true;
    }

    const rolesPermitidos = this.reflector.getAllAndOverride<Rol[] | undefined>(ROLES, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);

    // Sin @Roles: alcanza con estar logueado (o ser público)
    if (!rolesPermitidos || rolesPermitidos.length === 0) {
      return true;
    }

    const { usuario } = contexto.switchToHttp().getRequest<RequestConUsuario>();
    if (!usuario || !rolesPermitidos.includes(usuario.rol)) {
      throw new ForbiddenException('No tenés permiso para esta acción');
    }
    return true;
  }
}

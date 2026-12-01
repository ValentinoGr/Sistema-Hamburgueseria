// Decorador @UsuarioActual() para recibir en el controller el usuario logueado.
// Uso: miMetodo(@UsuarioActual() usuario: UsuarioSesion) { ... }
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { RequestConUsuario } from '../request-con-usuario.js';

export const UsuarioActual = createParamDecorator(
  (_datos: unknown, contexto: ExecutionContext) => {
    const request = contexto.switchToHttp().getRequest<RequestConUsuario>();
    return request.usuario;
  },
);

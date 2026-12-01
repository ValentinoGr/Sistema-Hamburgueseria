// La request de Express con el usuario logueado que agrega JwtAuthGuard.
import type { Request } from 'express';
import type { UsuarioSesion } from '@hamburgueseria/shared';

export interface RequestConUsuario extends Request {
  usuario?: UsuarioSesion;
}

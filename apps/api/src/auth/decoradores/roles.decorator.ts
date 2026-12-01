// Decorador @Roles(Rol.ADMIN, ...) para marcar qué roles pueden usar un endpoint.
// Sin @Roles, alcanza con estar logueado (cualquier rol).
import { SetMetadata } from '@nestjs/common';
import type { Rol } from '@hamburgueseria/shared';

export const ROLES = 'roles';

export const Roles = (...roles: Rol[]) => SetMetadata(ROLES, roles);

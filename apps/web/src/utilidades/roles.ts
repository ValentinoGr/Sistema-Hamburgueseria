import type { Rol } from '../tipos/auth'

// Roles que pueden entrar a cada sección del personal
export const ROLES_COCINA: Rol[] = ['COCINA', 'ADMIN']
export const ROLES_CAJA: Rol[] = ['CAJA', 'ADMIN']
export const ROLES_ADMIN: Rol[] = ['ADMIN']

// Qué roles pueden entrar a cada ruta protegida (y a todo lo que cuelga de ella, como /admin/productos).
// Las rutas que no figuran acá son públicas.
const ROLES_POR_RUTA: Record<string, Rol[]> = {
  '/cocina': ROLES_COCINA,
  '/caja': ROLES_CAJA,
  '/admin': ROLES_ADMIN,
}

export function puedeEntrar(rol: Rol, ruta: string): boolean {
  const base = Object.keys(ROLES_POR_RUTA).find((prefijo) => ruta === prefijo || ruta.startsWith(`${prefijo}/`))
  return base === undefined || ROLES_POR_RUTA[base].includes(rol)
}

// A dónde va cada usuario después de iniciar sesión (si no venía de una página en particular)
export function rutaInicial(rol: Rol): string {
  if (rol === 'ADMIN') return '/admin'
  if (rol === 'COCINA') return '/cocina'
  return '/caja'
}

// Todo usuario con sesión puede entrar a su cuenta (para cambiar su contraseña)
export const TODOS_LOS_ROLES: Rol[] = ['ADMIN', 'CAJA', 'COCINA']

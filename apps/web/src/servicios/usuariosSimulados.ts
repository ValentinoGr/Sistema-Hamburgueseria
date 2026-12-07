import type { UsuarioAdmin } from '../tipos/auth'
import { guardarAlmacen, leerAlmacen } from './almacen'

// TEMPORAL: los usuarios del sistema, guardados en el navegador. Los usa el login y el panel de usuarios.
// Se borra cuando exista la API real: ahí las contraseñas se guardan con hash en la base y el front nunca las ve.

const CLAVE = 'burgerpinta:usuarios-v1'
export const CLAVE_DE_PRUEBA = 'demo1234'

export interface UsuarioGuardado extends UsuarioAdmin {
  password: string
}

// Los mismos tres que el seed del back real
function semilla(): UsuarioGuardado[] {
  return [
    { id: 1, nombre: 'Dueño', email: 'admin@hamburgueseria.local', rol: 'ADMIN', activo: true, password: CLAVE_DE_PRUEBA },
    { id: 2, nombre: 'Caja', email: 'caja@hamburgueseria.local', rol: 'CAJA', activo: true, password: CLAVE_DE_PRUEBA },
    { id: 3, nombre: 'Cocina', email: 'cocina@hamburgueseria.local', rol: 'COCINA', activo: true, password: CLAVE_DE_PRUEBA },
  ]
}

export function leerUsuarios(): UsuarioGuardado[] {
  return leerAlmacen(CLAVE, semilla, Array.isArray)
}

export function guardarUsuarios(usuarios: UsuarioGuardado[]) {
  guardarAlmacen(CLAVE, usuarios)
}

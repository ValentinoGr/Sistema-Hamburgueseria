import type { DatosUsuarioNuevo, Rol, UsuarioAdmin } from '../tipos/auth'
import { pedirApi } from './api'

// Usuarios (todos requieren el token de un ADMIN, salvo el último, que lo usa cada usuario):
//   GET   /api/usuarios                 -> la lista, también los desactivados
//   POST  /api/usuarios                 -> crea { nombre, email, password, rol }
//   PATCH /api/usuarios/:id             -> cambia { rol? , activo? }
//   POST  /api/usuarios/:id/password    -> el admin resetea la contraseña { password }
//   POST  /api/auth/cambiar-password    -> cada usuario cambia la suya { passwordActual, passwordNueva }
// Los usuarios nunca se borran: desactivarlos es mandar { activo: false }.
// El back valida que no se pueda desactivar ni bajar de rol al último ADMIN activo, ni a uno mismo (responde 409).

export function listarUsuarios(): Promise<UsuarioAdmin[]> {
  return pedirApi<UsuarioAdmin[]>('GET', '/usuarios')
}

export function crearUsuario(datos: DatosUsuarioNuevo): Promise<UsuarioAdmin> {
  return pedirApi<UsuarioAdmin>('POST', '/usuarios', {
    ...datos,
    nombre: datos.nombre.trim(),
    email: datos.email.trim().toLowerCase(),
  })
}

export const cambiarRol = (id: number, rol: Rol) => pedirApi<UsuarioAdmin>('PATCH', `/usuarios/${id}`, { rol })
export const cambiarActivo = (id: number, activo: boolean) => pedirApi<UsuarioAdmin>('PATCH', `/usuarios/${id}`, { activo })

export async function resetearPassword(id: number, password: string): Promise<void> {
  await pedirApi('POST', `/usuarios/${id}/password`, { password })
}

// Cada usuario cambia su propia contraseña: tiene que saber la actual
export async function cambiarMiPassword(passwordActual: string, passwordNueva: string): Promise<void> {
  await pedirApi('POST', '/auth/cambiar-password', { passwordActual, passwordNueva })
}

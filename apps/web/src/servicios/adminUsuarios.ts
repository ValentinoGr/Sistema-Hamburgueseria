import type { DatosUsuarioNuevo, Rol, UsuarioAdmin } from '../tipos/auth'
import { esperar } from '../utilidades/tiempo'
import { idDelToken } from './auth'
import { guardarUsuarios, leerUsuarios, type UsuarioGuardado } from './usuariosSimulados'

// TEMPORAL: simulan la API de usuarios. Los endpoints son una PROPUESTA para confirmar con el back
// (todos requieren el token de un ADMIN, salvo el último, que lo usa cada usuario):
//   GET   /api/usuarios                 -> la lista, también los desactivados
//   POST  /api/usuarios                 -> crea { nombre, email, password, rol }
//   PATCH /api/usuarios/:id             -> cambia { rol? , activo? }
//   POST  /api/usuarios/:id/password    -> el admin resetea la contraseña { password }
//   POST  /api/auth/cambiar-password    -> cada usuario cambia la suya { passwordActual, passwordNueva }
// Los usuarios nunca se borran: desactivarlos es mandar { activo: false }.
// Reglas que valida el back (acá se imitan): no se puede desactivar ni bajar de rol al último ADMIN activo, ni a uno mismo.

const LARGO_MINIMO_PASSWORD = 8

function validarPassword(password: string) {
  if (password.length < LARGO_MINIMO_PASSWORD) {
    throw new Error(`La contraseña tiene que tener al menos ${LARGO_MINIMO_PASSWORD} caracteres.`)
  }
}

function sinPassword({ password: _password, ...usuario }: UsuarioGuardado): UsuarioAdmin {
  return usuario
}

function buscar(usuarios: UsuarioGuardado[], id: number): UsuarioGuardado {
  const usuario = usuarios.find((u) => u.id === id)
  if (!usuario) throw new Error('El usuario no existe.')
  return usuario
}

export async function listarUsuarios(): Promise<UsuarioAdmin[]> {
  await esperar(300)
  return leerUsuarios().map(sinPassword)
}

export async function crearUsuario(datos: DatosUsuarioNuevo): Promise<UsuarioAdmin> {
  await esperar(400)
  const usuarios = leerUsuarios()
  const email = datos.email.trim().toLowerCase()
  if (datos.nombre.trim().length < 2) throw new Error('El nombre es obligatorio.')
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('El email no es válido.')
  if (usuarios.some((u) => u.email === email)) throw new Error('Ya existe un usuario con ese email.')
  validarPassword(datos.password)
  const nuevo: UsuarioGuardado = {
    id: Math.max(0, ...usuarios.map((u) => u.id)) + 1,
    nombre: datos.nombre.trim(),
    email,
    rol: datos.rol,
    activo: true,
    password: datos.password,
  }
  guardarUsuarios([...usuarios, nuevo])
  return sinPassword(nuevo)
}

// Cambia el rol o el estado de un usuario, cuidando las reglas del último ADMIN y de uno mismo
async function modificar(id: number, cambios: Partial<Pick<UsuarioGuardado, 'rol' | 'activo'>>): Promise<UsuarioAdmin> {
  await esperar(300)
  const usuarios = leerUsuarios()
  const actual = buscar(usuarios, id)
  const baja = cambios.activo === false && actual.activo
  const pierdeRolAdmin = cambios.rol !== undefined && cambios.rol !== 'ADMIN' && actual.rol === 'ADMIN'

  if (id === idDelToken() && (baja || pierdeRolAdmin)) {
    throw new Error('No podés desactivarte ni bajarte de rol a vos mismo.')
  }
  const adminsActivos = usuarios.filter((u) => u.rol === 'ADMIN' && u.activo).length
  if (actual.rol === 'ADMIN' && actual.activo && (baja || pierdeRolAdmin) && adminsActivos <= 1) {
    throw new Error('Tiene que quedar al menos un administrador activo.')
  }

  const actualizado = { ...actual, ...cambios }
  guardarUsuarios(usuarios.map((u) => (u.id === id ? actualizado : u)))
  return sinPassword(actualizado)
}

export const cambiarRol = (id: number, rol: Rol) => modificar(id, { rol })
export const cambiarActivo = (id: number, activo: boolean) => modificar(id, { activo })

export async function resetearPassword(id: number, password: string): Promise<void> {
  await esperar(300)
  validarPassword(password)
  const usuarios = leerUsuarios()
  buscar(usuarios, id)
  guardarUsuarios(usuarios.map((u) => (u.id === id ? { ...u, password } : u)))
}

// Cada usuario cambia su propia contraseña: tiene que saber la actual
export async function cambiarMiPassword(passwordActual: string, passwordNueva: string): Promise<void> {
  await esperar(300)
  const usuarios = leerUsuarios()
  const yo = buscar(usuarios, idDelToken() ?? -1)
  if (yo.password !== passwordActual) throw new Error('La contraseña actual no es correcta.')
  validarPassword(passwordNueva)
  guardarUsuarios(usuarios.map((u) => (u.id === yo.id ? { ...u, password: passwordNueva } : u)))
}

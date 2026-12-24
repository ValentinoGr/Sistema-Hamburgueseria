import type { RespuestaLogin, Usuario } from '../tipos/auth'
import { borrarToken, ErrorNoAutorizado, guardarToken, leerToken, pedirApi } from './api'

export { ErrorNoAutorizado, leerToken }

export function cerrarSesion() {
  borrarToken()
}

// POST /api/auth/login. Si las credenciales están mal (o el usuario está desactivado), el back responde 401
// y se lanza ErrorNoAutorizado con su mensaje.
export async function iniciarSesion(email: string, password: string): Promise<RespuestaLogin> {
  const respuesta = await pedirApi<RespuestaLogin>('POST', '/auth/login', { email: email.trim().toLowerCase(), password })
  guardarToken(respuesta.token)
  return respuesta
}

// GET /api/auth/yo (con el header Authorization: Bearer <token>).
// Se usa al abrir o recargar la página para recuperar la sesión: si el token ya no sirve, lanza ErrorNoAutorizado.
// El back revisa `activo` en cada request: un usuario desactivado pierde la sesión al instante.
export function obtenerUsuarioActual(): Promise<Usuario> {
  return pedirApi<Usuario>('GET', '/auth/yo')
}

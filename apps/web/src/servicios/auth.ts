import type { RespuestaLogin, Usuario } from '../tipos/auth'
import { esperar } from '../utilidades/tiempo'
import { leerUsuarios, type UsuarioGuardado } from './usuariosSimulados'

const CLAVE_TOKEN = 'burgerpinta:token'

// El back responde 401 cuando el token no sirve (vencido, usuario desactivado, inventado).
// Esta clase permite distinguir ese caso de un error de conexión.
export class ErrorNoAutorizado extends Error {}

// ---- Token guardado en el navegador (siempre con try/catch: el almacenamiento puede estar bloqueado) ----

export function leerToken(): string | null {
  try {
    return localStorage.getItem(CLAVE_TOKEN)
  } catch {
    return null
  }
}

function guardarToken(token: string) {
  try {
    localStorage.setItem(CLAVE_TOKEN, token)
  } catch {
    // Sin almacenamiento la sesión dura hasta recargar la página
  }
}

export function cerrarSesion() {
  try {
    localStorage.removeItem(CLAVE_TOKEN)
  } catch {
    // nada que borrar
  }
}

// El id del usuario de la sesión. TEMPORAL: el token simulado es "simulado:<id>".
// Con el back real el front no decodifica el token: pregunta quién es con GET /api/auth/yo.
export function idDelToken(): number | null {
  const token = leerToken()
  return token?.startsWith('simulado:') ? Number(token.slice('simulado:'.length)) : null
}

// ---- Simulación de la API ----

// Lo que se le devuelve al front de un usuario guardado: sin contraseña ni el flag `activo`
function aUsuario({ id, nombre, email, rol }: UsuarioGuardado): Usuario {
  return { id, nombre, email, rol }
}

// Simula POST /api/auth/login. Con el back real: fetch POST con { email, password } y se guarda el token que devuelve.
// Si las credenciales están mal (o el usuario está desactivado), el back responde 401 con un mensaje.
export async function iniciarSesion(email: string, password: string): Promise<RespuestaLogin> {
  await esperar(500)
  const usuario = leerUsuarios().find((u) => u.email === email.trim().toLowerCase())
  if (!usuario || !usuario.activo || password !== usuario.password) throw new ErrorNoAutorizado('Email o contraseña incorrectos')
  const token = `simulado:${usuario.id}`
  guardarToken(token)
  // La cocina dura 30 días en el back real; ADMIN y CAJA, 12 horas
  const horas = usuario.rol === 'COCINA' ? 24 * 30 : 12
  return { token, expiraEn: new Date(Date.now() + horas * 3600000).toISOString(), usuario: aUsuario(usuario) }
}

// Simula GET /api/auth/yo (con el header Authorization: Bearer <token>).
// Se usa al abrir o recargar la página para recuperar la sesión: si el token ya no sirve, lanza ErrorNoAutorizado.
// El back real revisa `activo` en cada request: un usuario desactivado pierde la sesión al instante.
export async function obtenerUsuarioActual(): Promise<Usuario> {
  await esperar(300)
  const id = idDelToken()
  const usuario = leerUsuarios().find((u) => u.id === id)
  if (!usuario || !usuario.activo) throw new ErrorNoAutorizado('Sesión inválida')
  return aUsuario(usuario)
}

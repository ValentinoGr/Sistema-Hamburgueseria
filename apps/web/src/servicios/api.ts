import { io, type Socket } from 'socket.io-client'

// Todo lo que habla con la API pasa por acá. Las URLs son relativas (/api/...): en desarrollo el proxy de Vite
// las reenvía a la API en el puerto 3000 (ver vite.config.ts), y en producción van al mismo dominio o a un proxy.

const CLAVE_TOKEN = 'burgerpinta:token'

// El back responde 401 cuando el token no sirve (vencido, usuario desactivado, inventado) o el login está mal.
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

export function guardarToken(token: string) {
  try {
    localStorage.setItem(CLAVE_TOKEN, token)
  } catch {
    // Sin almacenamiento la sesión dura hasta recargar la página
  }
}

export function borrarToken() {
  try {
    localStorage.removeItem(CLAVE_TOKEN)
  } catch {
    // nada que borrar
  }
}

// ---- Pedidos HTTP ----

// Forma de los errores del back: { statusCode, message, errors?: [{ campo, mensaje }] }
interface ErrorApi {
  statusCode?: number
  message?: string | string[]
  errors?: { campo: string; mensaje: string }[]
}

function mensajeDeError(datos: ErrorApi | null, status: number): string {
  if (datos?.errors?.length) return datos.errors.map((error) => error.mensaje).join('. ')
  if (Array.isArray(datos?.message)) return datos.message.join('. ')
  if (datos?.message) return datos.message
  if (status >= 500) return 'El servidor no está respondiendo. Probá de nuevo en un rato.'
  return 'Algo salió mal. Probá de nuevo.'
}

type Metodo = 'GET' | 'POST' | 'PATCH' | 'PUT'

// Hace el pedido y devuelve el JSON de la respuesta. Si el back responde con error, lanza un Error con su mensaje
// (por ejemplo "El local está cerrado"), listo para mostrar en pantalla.
export async function pedirApi<T>(metodo: Metodo, ruta: string, cuerpo?: unknown): Promise<T> {
  const token = leerToken()
  const headers: Record<string, string> = {}
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let respuesta: Response
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revisá tu conexión.')
  }

  const texto = await respuesta.text()
  let datos: unknown = null
  try {
    datos = texto ? JSON.parse(texto) : null
  } catch {
    datos = null // la respuesta no era JSON (por ejemplo, el proxy sin la API levantada)
  }

  if (!respuesta.ok) {
    const mensaje = mensajeDeError(datos as ErrorApi | null, respuesta.status)
    if (respuesta.status === 401) throw new ErrorNoAutorizado(mensaje)
    throw new Error(mensaje)
  }
  return datos as T
}

// Arma "?clave=valor&..." salteando los valores vacíos
export function consulta(parametros: Record<string, string | undefined>): string {
  const pares = Object.entries(parametros).filter((par): par is [string, string] => Boolean(par[1]))
  return pares.length === 0 ? '' : `?${new URLSearchParams(pares).toString()}`
}

// ---- WebSockets ----

// Conecta con Socket.io en el mismo origen (el proxy de Vite reenvía /socket.io a la API).
// El personal manda el token; el cliente del seguimiento se conecta sin token.
export function conectarSocket(conToken: boolean): Socket {
  return io({ auth: conToken ? { token: leerToken() } : {} })
}

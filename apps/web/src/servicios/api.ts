// Cliente HTTP de la API. Todas las rutas son relativas (/api/...): en desarrollo el proxy de Vite
// las reenvía al back (puerto 3000) y en producción van al mismo dominio.

// Un error de un campo, como lo devuelve el back en los 400: { campo: 'items.0.cantidad', mensaje: '...' }
export interface ErrorDeCampo {
  campo: string
  mensaje: string
}

// Error que lanza pedirApi cuando el back responde con un código que no es 2xx.
// Trae el código (400, 404, 409...) y el mensaje del back para mostrarlo.
export class ErrorApi extends Error {
  readonly status: number
  readonly errores: ErrorDeCampo[]

  constructor(status: number, mensaje: string, errores: ErrorDeCampo[] = []) {
    super(mensaje)
    this.status = status
    this.errores = errores
  }
}

interface OpcionesPedido {
  metodo?: 'GET' | 'POST' | 'PATCH' | 'PUT'
  cuerpo?: unknown // se manda como JSON
}

export async function pedirApi<T>(ruta: string, { metodo = 'GET', cuerpo }: OpcionesPedido = {}): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: cuerpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })
  } catch {
    // No hubo respuesta: sin internet o el servidor está caído
    throw new ErrorApi(0, 'No pudimos conectarnos. Revisá tu conexión.')
  }

  const texto = await respuesta.text()
  const datos: unknown = texto ? JSON.parse(texto) : null

  if (!respuesta.ok) {
    // Forma del error del back: { statusCode, message, errors? }
    const error = (datos ?? {}) as { message?: unknown; errors?: ErrorDeCampo[] }
    const mensaje = typeof error.message === 'string' ? error.message : 'Ocurrió un error. Probá de nuevo.'
    throw new ErrorApi(respuesta.status, mensaje, error.errors ?? [])
  }

  return datos as T
}

// Texto para mostrarle al cliente a partir de cualquier error.
// En los 400 usa el primer error de campo, que es más específico que "Datos inválidos".
export function mensajeDeError(error: unknown, porDefecto: string): string {
  if (error instanceof ErrorApi) {
    if (error.status === 0) return error.message
    if (error.errores.length > 0) return error.errores[0].mensaje
    if (error.status === 409 || error.status === 404) return error.message
  }
  return porDefecto
}

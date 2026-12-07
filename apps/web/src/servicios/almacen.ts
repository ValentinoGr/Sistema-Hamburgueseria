// TEMPORAL: un lugar donde guardar los datos falsos en el navegador (localStorage), para que sobrevivan a recargar la página.
// Se borra junto con los servicios simulados cuando exista la API real, donde esto lo resuelve la base de datos.

// Si el almacenamiento del navegador no anda (modo privado, lleno), los cambios se guardan al menos en memoria.
const respaldo = new Map<string, unknown>()

// Lee lo guardado con esa clave. Si no hay nada (o lo guardado no sirve), devuelve los datos iniciales.
// `esValido` descarta datos viejos con otra forma, por ejemplo de una versión anterior de la app.
export function leerAlmacen<T>(clave: string, inicial: () => T, esValido: (dato: T) => boolean = () => true): T {
  try {
    const texto = localStorage.getItem(clave)
    if (texto) {
      const dato = JSON.parse(texto) as T
      if (esValido(dato)) return dato
    }
  } catch {
    // se usa el respaldo o los datos iniciales
  }
  return (respaldo.get(clave) as T | undefined) ?? inicial()
}

export function guardarAlmacen<T>(clave: string, dato: T) {
  respaldo.set(clave, dato)
  try {
    localStorage.setItem(clave, JSON.stringify(dato))
  } catch {
    // sin almacenamiento, queda solo en memoria
  }
}

// Borra todos los datos de prueba (catálogo, local, pedidos, usuarios), menos la sesión iniciada.
// Es para volver a empezar con los datos de ejemplo.
export function restablecerAlmacen() {
  respaldo.clear()
  try {
    for (const clave of Object.keys(localStorage)) {
      if (clave.startsWith('burgerpinta:') && clave !== 'burgerpinta:token') localStorage.removeItem(clave)
    }
  } catch {
    // sin almacenamiento no hay nada que borrar
  }
}

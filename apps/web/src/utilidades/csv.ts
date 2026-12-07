// Descarga una tabla como archivo CSV. Usa ";" como separador y una marca al inicio (BOM): así Excel en español
// lo abre directo, con las tildes bien y cada dato en su columna.

type Celda = string | number

function escapar(celda: Celda): string {
  const texto = String(celda)
  return /[;"\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto
}

export function descargarCsv(nombreArchivo: string, filas: Celda[][]) {
  const contenido = '\uFEFF' + filas.map((fila) => fila.map(escapar).join(';')).join('\r\n')
  const archivo = new Blob([contenido], { type: 'text/csv;charset=utf-8' })
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(archivo)
  enlace.download = `${nombreArchivo}.csv`
  enlace.click()
  URL.revokeObjectURL(enlace.href)
}

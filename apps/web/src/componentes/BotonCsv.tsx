import { descargarCsv } from '../utilidades/csv'

interface Props {
  nombreArchivo: string
  filas: (string | number)[][] // la primera fila son los títulos de las columnas
}

export default function BotonCsv({ nombreArchivo, filas }: Props) {
  return (
    <button
      type="button"
      onClick={() => descargarCsv(nombreArchivo, filas)}
      className="min-h-11 self-start rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-tinta active:bg-stone-100"
    >
      Exportar a CSV
    </button>
  )
}

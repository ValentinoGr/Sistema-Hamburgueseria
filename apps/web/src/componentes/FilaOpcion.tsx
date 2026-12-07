import type { ReactNode } from 'react'

interface Props {
  nombre: string
  detalle?: string // por ejemplo el precio
  ocupado: boolean
  alEditar: () => void
  alEliminar?: () => void // si no se pasa, no hay botón de eliminar (las categorías y zonas no se borran)
  children?: ReactNode // un espacio extra para el interruptor de los extras, el orden de las categorías, etc.
}

const botonTexto = 'flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-marca underline disabled:opacity-50'

// Una fila de la lista de tamaños, extras, ingredientes, categorías o zonas
export default function FilaOpcion({ nombre, detalle, ocupado, alEditar, alEliminar, children }: Props) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 rounded-xl border border-stone-200 bg-white px-3 py-1">
      <div className="min-w-0 flex-1 py-2">
        <p className="font-semibold text-tinta">{nombre}</p>
        {detalle && <p className="text-sm text-stone-600">{detalle}</p>}
      </div>
      {children}
      <span className="flex items-center">
        <button type="button" onClick={alEditar} disabled={ocupado} className={botonTexto}>
          Editar
        </button>
        {alEliminar && (
          <button type="button" onClick={alEliminar} disabled={ocupado} className={botonTexto}>
            Eliminar
          </button>
        )}
      </span>
    </li>
  )
}

import type { ReactNode } from 'react'
import { alternarId } from '../utilidades/listas'

interface Opcion {
  id: number
  etiqueta: string
  detalle?: string // por ejemplo el precio
}

interface Props {
  titulo: string
  opciones: Opcion[]
  seleccionados: number[]
  alCambiar: (ids: number[]) => void
  vacio: ReactNode // qué mostrar si todavía no hay opciones cargadas
}

// Lista de casillas para elegir varias opciones. Se usa en el formulario de producto para asignar tamaños, extras, etc.
export default function ChecklistOpciones({ titulo, opciones, seleccionados, alCambiar, vacio }: Props) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-tinta">{titulo}</legend>
      {opciones.length === 0 ? (
        <p className="text-sm text-stone-500">{vacio}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {opciones.map((opcion) => (
            <label
              key={opcion.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-stone-200 px-3 py-2 has-checked:border-marca has-checked:bg-marca/5"
            >
              <input
                type="checkbox"
                checked={seleccionados.includes(opcion.id)}
                onChange={() => alCambiar(alternarId(seleccionados, opcion.id))}
                className="size-5 accent-marca"
              />
              <span className="flex-1 text-tinta">{opcion.etiqueta}</span>
              {opcion.detalle && <span className="text-sm text-stone-600">{opcion.detalle}</span>}
            </label>
          ))}
        </div>
      )}
    </fieldset>
  )
}

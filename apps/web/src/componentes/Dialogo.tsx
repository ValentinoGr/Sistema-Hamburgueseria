import { useId, type ReactNode } from 'react'
import { useDialogo } from '../hooks/useDialogo'

interface Props {
  titulo: string
  alCerrar: () => void
  children: ReactNode
}

// El marco de una ventana que se abre sobre la pantalla (en el celular sube desde abajo): fondo oscuro, título y botón de cerrar.
// Escape y tocar el fondo la cierran. Adentro va el contenido.
export default function Dialogo({ titulo, alCerrar, children }: Props) {
  const idTitulo = useId()
  useDialogo(alCerrar)
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50 sm:items-center" onClick={alCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        onClick={(evento) => evento.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-y-auto rounded-t-2xl bg-white sm:rounded-2xl"
      >
        <div className="flex items-center gap-3 border-b border-stone-200 p-4">
          <h2 id={idTitulo} className="min-w-0 flex-1 text-xl font-bold text-tinta">
            {titulo}
          </h2>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={alCerrar}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-2xl text-stone-500 active:bg-stone-100"
          >
            x
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

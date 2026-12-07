import type { ProductoAdmin } from '../tipos/admin'
import { formatearPrecio } from '../utilidades/formato'
import InterruptorDisponible from './InterruptorDisponible'

interface Props {
  producto: ProductoAdmin
  ocupado: boolean // hay un cambio en curso: se bloquean los botones para no mandar dos veces
  alEditar: () => void
  alAlternarDisponible: () => void
  alAlternarActivo: () => void
}

const botonTexto = 'flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-marca underline disabled:opacity-50'

export default function FilaProductoAdmin({ producto, ocupado, alEditar, alAlternarDisponible, alAlternarActivo }: Props) {
  const { nombre, descripcion, precio, disponible, activo } = producto

  return (
    <li className={`rounded-xl border border-stone-200 p-3 ${activo ? 'bg-white' : 'bg-stone-100'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className={`font-semibold ${activo ? 'text-tinta' : 'text-stone-500'}`}>
            {nombre}
            {!activo && (
              <span className="ml-2 rounded-full bg-stone-300 px-2 py-0.5 align-middle text-xs font-semibold text-stone-700">
                Desactivado
              </span>
            )}
          </h3>
          {descripcion && <p className="mt-1 line-clamp-1 text-sm text-stone-600">{descripcion}</p>}
        </div>
        <p className={`shrink-0 font-bold ${activo ? 'text-marca' : 'text-stone-500'}`}>{formatearPrecio(precio)}</p>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3">
        {/* Un producto desactivado no está en la carta, así que no tiene sentido pausarlo */}
        {activo && <InterruptorDisponible disponible={disponible} ocupado={ocupado} alAlternar={alAlternarDisponible} />}
        <span className="ml-auto flex items-center">
          <button type="button" onClick={alEditar} disabled={ocupado} className={botonTexto}>
            Editar
          </button>
          <button type="button" onClick={alAlternarActivo} disabled={ocupado} className={botonTexto}>
            {activo ? 'Desactivar' : 'Reactivar'}
          </button>
        </span>
      </div>
    </li>
  )
}

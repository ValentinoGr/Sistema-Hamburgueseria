import { useCallback, useState } from 'react'
import AvisosAdmin from '../componentes/AvisosAdmin'
import FilaOpcion from '../componentes/FilaOpcion'
import FormularioOpcion from '../componentes/FormularioOpcion'
import InterruptorDisponible from '../componentes/InterruptorDisponible'
import { useRecursoAdmin } from '../hooks/useRecursoAdmin'
import { actualizarZona, crearZona, obtenerLocalAdmin } from '../servicios/adminLocal'
import { formatearPrecio } from '../utilidades/formato'

export default function PaginaZonasAdmin() {
  const { datos: local, carga, ocupado, errorAccion, ejecutar, guardar } = useRecursoAdmin(obtenerLocalAdmin)

  // Qué formulario está abierto: 'nueva', el id de la zona que se edita, o null si ninguno
  const [formulario, setFormulario] = useState<number | 'nueva' | null>(null)
  const cerrarFormulario = useCallback(() => setFormulario(null), [])

  const zonas = local?.zonas ?? []
  const editada = typeof formulario === 'number' ? zonas.find((zona) => zona.id === formulario) : undefined

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-tinta">Zonas de envío</h2>
          <p className="mt-1 text-sm text-stone-600">
            El cliente elige una zona al pedir con delivery, y el costo se suma al total. Una zona inactiva no se puede elegir.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormulario('nueva')}
          disabled={carga !== 'listo' || ocupado}
          className="min-h-11 shrink-0 rounded-xl bg-marca px-4 font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
        >
          Nueva zona
        </button>
      </div>

      <AvisosAdmin carga={carga} errorAccion={errorAccion} que="las zonas" />

      {local && zonas.length === 0 && <p className="text-sm text-stone-500">Todavía no cargaste ninguna zona.</p>}
      {zonas.length > 0 && (
        <ul className="grid gap-2 md:grid-cols-2">
          {zonas.map((zona) => (
            <FilaOpcion
              key={zona.id}
              nombre={zona.nombre}
              detalle={zona.costo > 0 ? formatearPrecio(zona.costo) : 'Envío gratis'}
              ocupado={ocupado}
              alEditar={() => setFormulario(zona.id)}
            >
              <InterruptorDisponible
                disponible={zona.activa}
                ocupado={ocupado}
                alAlternar={() => ejecutar(() => actualizarZona(zona.id, { activa: !zona.activa }))}
                textoSi="Activa"
                textoNo="Inactiva"
              />
            </FilaOpcion>
          ))}
        </ul>
      )}

      {local && formulario !== null && (
        <FormularioOpcion
          key={formulario}
          titulo={formulario === 'nueva' ? 'Nueva zona' : 'Editar zona'}
          monto={{ etiqueta: 'Costo de envío (en pesos, 0 si es gratis)', minimo: 0 }}
          valorInicial={editada ? { nombre: editada.nombre, monto: editada.costo } : null}
          alGuardar={(nombre, costo) =>
            guardar(() =>
              formulario === 'nueva'
                ? crearZona({ nombre, costo, activa: true })
                : actualizarZona(formulario, { nombre, costo }),
            )
          }
          alCerrar={cerrarFormulario}
        />
      )}
    </main>
  )
}

import { useCallback, useState, type ReactNode } from 'react'
import FilaOpcion from '../componentes/FilaOpcion'
import FormularioOpcion from '../componentes/FormularioOpcion'
import InterruptorDisponible from '../componentes/InterruptorDisponible'
import { useOpcionesAdmin } from '../hooks/useOpcionesAdmin'
import { formatearPrecio } from '../utilidades/formato'

type Tipo = 'tamano' | 'extra' | 'ingrediente'

interface SeccionProps {
  titulo: string
  descripcion: string
  textoBoton: string
  alAgregar: () => void
  deshabilitado: boolean
  vacio: boolean
  children: ReactNode
}

// Una de las tres listas de la pantalla, con su título y su botón para agregar
function Seccion({ titulo, descripcion, textoBoton, alAgregar, deshabilitado, vacio, children }: SeccionProps) {
  return (
    <section>
      <div className="mb-2 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-tinta">{titulo}</h3>
          <p className="text-sm text-stone-600">{descripcion}</p>
        </div>
        <button
          type="button"
          onClick={alAgregar}
          disabled={deshabilitado}
          className="min-h-11 shrink-0 rounded-xl bg-marca px-4 text-sm font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
        >
          {textoBoton}
        </button>
      </div>
      {vacio ? <p className="text-sm text-stone-500">Todavía no cargaste ninguno.</p> : <ul className="grid gap-2 md:grid-cols-2">{children}</ul>}
    </section>
  )
}

export default function PaginaOpcionesAdmin() {
  const opciones = useOpcionesAdmin()
  const { catalogo, carga, ocupado, errorAccion } = opciones

  // Qué formulario está abierto: qué tipo de opción, y cuál (id null = una nueva). null = ninguno.
  const [formulario, setFormulario] = useState<{ tipo: Tipo; id: number | null } | null>(null)
  const cerrarFormulario = useCallback(() => setFormulario(null), [])

  // Pide confirmación antes de eliminar, porque también se saca de los productos que lo usaban
  function confirmarEliminar(nombre: string, eliminar: () => void) {
    if (window.confirm(`¿Eliminar "${nombre}"? También se saca de los productos que lo ofrecen.`)) eliminar()
  }

  function dibujarFormulario() {
    if (!catalogo || !formulario) return null
    const { tipo, id } = formulario
    const nuevo = id === null

    if (tipo === 'tamano') {
      const actual = catalogo.tamanos.find((t) => t.id === id)
      return (
        <FormularioOpcion
          key={`tamano-${id}`}
          titulo={nuevo ? 'Nuevo tamaño' : 'Editar tamaño'}
          monto={{ etiqueta: 'Precio adicional (en pesos, 0 si no suma)', minimo: 0 }}
          valorInicial={actual ? { nombre: actual.nombre, monto: actual.precioAdicional } : null}
          alGuardar={(nombre, monto) => opciones.guardarTamano(id, { nombre, precioAdicional: monto })}
          alCerrar={cerrarFormulario}
        />
      )
    }
    if (tipo === 'extra') {
      const actual = catalogo.extras.find((e) => e.id === id)
      return (
        <FormularioOpcion
          key={`extra-${id}`}
          titulo={nuevo ? 'Nuevo extra' : 'Editar extra'}
          monto={{ etiqueta: 'Precio (en pesos)', minimo: 1 }}
          valorInicial={actual ? { nombre: actual.nombre, monto: actual.precio } : null}
          alGuardar={(nombre, monto) =>
            opciones.guardarExtra(id, { nombre, precio: monto, disponible: actual?.disponible ?? true })
          }
          alCerrar={cerrarFormulario}
        />
      )
    }
    const actual = catalogo.ingredientes.find((i) => i.id === id)
    return (
      <FormularioOpcion
        key={`ingrediente-${id}`}
        titulo={nuevo ? 'Nuevo ingrediente' : 'Editar ingrediente'}
        valorInicial={actual ? { nombre: actual.nombre, monto: 0 } : null}
        alGuardar={(nombre) => opciones.guardarIngrediente(id, { nombre })}
        alCerrar={cerrarFormulario}
      />
    )
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-6">
      <div>
        <h2 className="text-xl font-bold text-tinta">Opciones de personalización</h2>
        <p className="mt-1 text-sm text-stone-600">
          Acá se cargan los tamaños, extras e ingredientes. Después, en cada producto, elegís cuáles ofrece.
        </p>
      </div>

      {errorAccion && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 font-semibold text-red-800">
          {errorAccion}
        </p>
      )}
      {carga === 'cargando' && <p className="text-stone-600">Cargando opciones...</p>}
      {carga === 'error' && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          No pudimos cargar las opciones. Recargá la página para volver a intentar.
        </p>
      )}

      {catalogo && (
        <>
          <Seccion
            titulo="Tamaños"
            descripcion="El adicional es el mismo para todos los productos que ofrecen ese tamaño."
            textoBoton="Nuevo tamaño"
            alAgregar={() => setFormulario({ tipo: 'tamano', id: null })}
            deshabilitado={ocupado}
            vacio={catalogo.tamanos.length === 0}
          >
            {catalogo.tamanos.map((tamano) => (
              <FilaOpcion
                key={tamano.id}
                nombre={tamano.nombre}
                detalle={tamano.precioAdicional > 0 ? `+ ${formatearPrecio(tamano.precioAdicional)}` : 'Sin adicional'}
                ocupado={ocupado}
                alEditar={() => setFormulario({ tipo: 'tamano', id: tamano.id })}
                alEliminar={() => confirmarEliminar(tamano.nombre, () => opciones.eliminarTamano(tamano.id))}
              />
            ))}
          </Seccion>

          <Seccion
            titulo="Extras"
            descripcion="Se suman al precio. Pausar un extra lo saca de la carta por hoy, sin borrarlo."
            textoBoton="Nuevo extra"
            alAgregar={() => setFormulario({ tipo: 'extra', id: null })}
            deshabilitado={ocupado}
            vacio={catalogo.extras.length === 0}
          >
            {catalogo.extras.map((extra) => (
              <FilaOpcion
                key={extra.id}
                nombre={extra.nombre}
                detalle={`+ ${formatearPrecio(extra.precio)}`}
                ocupado={ocupado}
                alEditar={() => setFormulario({ tipo: 'extra', id: extra.id })}
                alEliminar={() => confirmarEliminar(extra.nombre, () => opciones.eliminarExtra(extra.id))}
              >
                <InterruptorDisponible
                  disponible={extra.disponible}
                  ocupado={ocupado}
                  alAlternar={() => opciones.alternarExtraDisponible(extra)}
                  textoNo="Pausado"
                />
              </FilaOpcion>
            ))}
          </Seccion>

          <Seccion
            titulo="Ingredientes que se pueden sacar"
            descripcion="Sacarlos no cambia el precio."
            textoBoton="Nuevo ingrediente"
            alAgregar={() => setFormulario({ tipo: 'ingrediente', id: null })}
            deshabilitado={ocupado}
            vacio={catalogo.ingredientes.length === 0}
          >
            {catalogo.ingredientes.map((ingrediente) => (
              <FilaOpcion
                key={ingrediente.id}
                nombre={ingrediente.nombre}
                ocupado={ocupado}
                alEditar={() => setFormulario({ tipo: 'ingrediente', id: ingrediente.id })}
                alEliminar={() => confirmarEliminar(ingrediente.nombre, () => opciones.eliminarIngrediente(ingrediente.id))}
              />
            ))}
          </Seccion>
        </>
      )}

      {dibujarFormulario()}
    </main>
  )
}

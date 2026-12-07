import { useCallback, useState } from 'react'
import AvisosAdmin from '../componentes/AvisosAdmin'
import FilaOpcion from '../componentes/FilaOpcion'
import FormularioOpcion from '../componentes/FormularioOpcion'
import InterruptorDisponible from '../componentes/InterruptorDisponible'
import { useRecursoAdmin } from '../hooks/useRecursoAdmin'
import { actualizarCategoria, crearCategoria, moverCategoria } from '../servicios/adminCategorias'
import { obtenerCatalogoAdmin } from '../servicios/adminProductos'

const botonOrden = 'flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-stone-600 underline disabled:opacity-40'

export default function PaginaCategoriasAdmin() {
  const { datos: catalogo, carga, ocupado, errorAccion, ejecutar, guardar } = useRecursoAdmin(obtenerCatalogoAdmin)

  // Qué formulario está abierto: 'nueva', el id de la categoría que se edita, o null si ninguno
  const [formulario, setFormulario] = useState<number | 'nueva' | null>(null)
  const cerrarFormulario = useCallback(() => setFormulario(null), [])

  const categorias = catalogo?.categorias ?? []
  const editada = typeof formulario === 'number' ? categorias.find((categoria) => categoria.id === formulario) : undefined

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-tinta">Categorías</h2>
          <p className="mt-1 text-sm text-stone-600">
            Se muestran en la carta en este orden. Si ocultás una categoría, sus productos dejan de verse hasta que la vuelvas a mostrar.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormulario('nueva')}
          disabled={carga !== 'listo' || ocupado}
          className="min-h-11 shrink-0 rounded-xl bg-marca px-4 font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
        >
          Nueva categoría
        </button>
      </div>

      <AvisosAdmin carga={carga} errorAccion={errorAccion} que="las categorías" />

      {catalogo && (
        <ul className="grid gap-2 md:grid-cols-2">
          {categorias.map((categoria, posicion) => {
            const cantidad = catalogo.productos.filter((producto) => producto.categoriaId === categoria.id).length
            return (
              <FilaOpcion
                key={categoria.id}
                nombre={categoria.nombre}
                detalle={`${cantidad} ${cantidad === 1 ? 'producto' : 'productos'}`}
                ocupado={ocupado}
                alEditar={() => setFormulario(categoria.id)}
              >
                <InterruptorDisponible
                  disponible={categoria.activa}
                  ocupado={ocupado}
                  alAlternar={() => ejecutar(() => actualizarCategoria(categoria.id, { activa: !categoria.activa }))}
                  textoSi="Visible"
                  textoNo="Oculta"
                />
                <span className="flex items-center">
                  <button
                    type="button"
                    onClick={() => ejecutar(() => moverCategoria(categoria.id, 'subir'))}
                    disabled={ocupado || posicion === 0}
                    aria-label={`Subir ${categoria.nombre}`}
                    className={botonOrden}
                  >
                    Subir
                  </button>
                  <button
                    type="button"
                    onClick={() => ejecutar(() => moverCategoria(categoria.id, 'bajar'))}
                    disabled={ocupado || posicion === categorias.length - 1}
                    aria-label={`Bajar ${categoria.nombre}`}
                    className={botonOrden}
                  >
                    Bajar
                  </button>
                </span>
              </FilaOpcion>
            )
          })}
        </ul>
      )}

      {catalogo && formulario !== null && (
        <FormularioOpcion
          key={formulario}
          titulo={formulario === 'nueva' ? 'Nueva categoría' : 'Editar categoría'}
          valorInicial={editada ? { nombre: editada.nombre, monto: 0 } : null}
          alGuardar={(nombre) =>
            guardar(() =>
              formulario === 'nueva' ? crearCategoria({ nombre }) : actualizarCategoria(formulario, { nombre }),
            )
          }
          alCerrar={cerrarFormulario}
        />
      )}
    </main>
  )
}

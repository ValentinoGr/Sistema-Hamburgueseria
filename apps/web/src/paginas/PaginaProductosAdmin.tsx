import { useCallback, useState } from 'react'
import FilaProductoAdmin from '../componentes/FilaProductoAdmin'
import FormularioProducto from '../componentes/FormularioProducto'
import { useCatalogoAdmin } from '../hooks/useCatalogoAdmin'
import type { ProductoAdmin } from '../tipos/admin'

export default function PaginaProductosAdmin() {
  const { catalogo, carga, procesando, errorAccion, alternarDisponible, alternarActivo, guardar } = useCatalogoAdmin()

  // Qué formulario está abierto: 'nuevo', el producto que se edita, o null si ninguno
  const [formulario, setFormulario] = useState<ProductoAdmin | 'nuevo' | null>(null)
  // useCallback mantiene la misma función entre dibujos: el formulario la usa para el efecto de la tecla Escape
  const cerrarFormulario = useCallback(() => setFormulario(null), [])

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-tinta">Productos</h2>
        <button
          type="button"
          onClick={() => setFormulario('nuevo')}
          disabled={carga !== 'listo'}
          className="min-h-11 rounded-xl bg-marca px-4 font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
        >
          Nuevo producto
        </button>
      </div>

      {errorAccion && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 font-semibold text-red-800">
          {errorAccion}
        </p>
      )}
      {carga === 'cargando' && <p className="text-stone-600">Cargando productos...</p>}
      {carga === 'error' && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          No pudimos cargar los productos. Recargá la página para volver a intentar.
        </p>
      )}

      {catalogo?.categorias.map((categoria) => {
        // Los desactivados van al final de su categoría (el orden entre los demás se mantiene)
        const productos = catalogo.productos
          .filter((producto) => producto.categoriaId === categoria.id)
          .sort((a, b) => Number(b.activo) - Number(a.activo))
        return (
          <section key={categoria.id} aria-labelledby={`categoria-${categoria.id}`}>
            <h3 id={`categoria-${categoria.id}`} className="mb-2 text-sm font-bold uppercase tracking-wide text-stone-500">
              {categoria.nombre}
              {!categoria.activa && <span className="ml-2 font-semibold normal-case text-red-800">Oculta en la carta</span>}
            </h3>
            {productos.length === 0 ? (
              <p className="text-sm text-stone-500">Todavía no hay productos en esta categoría.</p>
            ) : (
              <ul className="grid gap-2 md:grid-cols-2">
                {productos.map((producto) => (
                  <FilaProductoAdmin
                    key={producto.id}
                    producto={producto}
                    ocupado={procesando.includes(producto.id)}
                    alEditar={() => setFormulario(producto)}
                    alAlternarDisponible={() => alternarDisponible(producto)}
                    alAlternarActivo={() => alternarActivo(producto)}
                  />
                ))}
              </ul>
            )}
          </section>
        )
      })}

      {catalogo && formulario !== null && (
        <FormularioProducto
          // La key hace que, al abrir otro producto, el formulario arranque de cero con sus datos
          key={formulario === 'nuevo' ? 'nuevo' : formulario.id}
          producto={formulario === 'nuevo' ? null : formulario}
          categorias={catalogo.categorias}
          tamanos={catalogo.tamanos}
          extras={catalogo.extras}
          ingredientes={catalogo.ingredientes}
          alGuardar={(datos) => guardar(formulario === 'nuevo' ? null : formulario.id, datos)}
          alCerrar={cerrarFormulario}
        />
      )}
    </main>
  )
}

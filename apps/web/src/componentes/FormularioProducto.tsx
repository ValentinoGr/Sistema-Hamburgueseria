import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useDialogo } from '../hooks/useDialogo'
import type { CategoriaAdmin, DatosProducto, ExtraAdmin, ProductoAdmin } from '../tipos/admin'
import type { Ingrediente, Tamano } from '../tipos/carta'
import { formatearPrecio } from '../utilidades/formato'
import { leerMonto } from '../utilidades/precios'
import CampoTexto from './CampoTexto'
import ChecklistOpciones from './ChecklistOpciones'

interface Props {
  producto: ProductoAdmin | null // null = producto nuevo
  categorias: CategoriaAdmin[]
  // Todo lo que se puede asignar a un producto personalizable (se administra en la pantalla de Opciones)
  tamanos: Tamano[]
  extras: ExtraAdmin[]
  ingredientes: Ingrediente[]
  alGuardar: (datos: DatosProducto) => Promise<void> // lanza un error si no se pudo guardar
  alCerrar: () => void
}

interface Errores {
  nombre?: string
  precio?: string
  imagenUrl?: string
}

export default function FormularioProducto({
  producto,
  categorias,
  tamanos,
  extras,
  ingredientes,
  alGuardar,
  alCerrar,
}: Props) {
  const [nombre, setNombre] = useState(producto?.nombre ?? '')
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? '')
  const [precio, setPrecio] = useState(producto ? String(producto.precio) : '')
  const [categoriaId, setCategoriaId] = useState(producto?.categoriaId ?? categorias[0]?.id ?? 0)
  const [imagenUrl, setImagenUrl] = useState(producto?.imagenUrl ?? '')
  const [esPersonalizable, setEsPersonalizable] = useState(producto?.esPersonalizable ?? false)
  const [tamanoIds, setTamanoIds] = useState(producto?.tamanoIds ?? [])
  const [extraIds, setExtraIds] = useState(producto?.extraIds ?? [])
  const [ingredienteIds, setIngredienteIds] = useState(producto?.ingredienteIds ?? [])
  const [intentoEnvio, setIntentoEnvio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)

  useDialogo(alCerrar)

  const precioNumero = leerMonto(precio)
  const errores: Errores = {}
  if (nombre.trim().length < 2) errores.nombre = 'Ingresá el nombre del producto.'
  if (precioNumero === null || precioNumero <= 0) errores.precio = 'Ingresá un precio entero, sin decimales.'
  if (imagenUrl.trim() && !/^https?:\/\//i.test(imagenUrl.trim())) errores.imagenUrl = 'Tiene que empezar con http:// o https://'
  const hayErrores = Object.keys(errores).length > 0

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setIntentoEnvio(true)
    if (hayErrores || precioNumero === null) return

    setGuardando(true)
    setErrorGuardado(null)
    try {
      await alGuardar({
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || null,
        precio: precioNumero,
        categoriaId,
        imagenUrl: imagenUrl.trim() || null,
        esPersonalizable,
        // Si no es personalizable, las listas no se usan: se guardan vacías para no dejar datos viejos escondidos
        tamanoIds: esPersonalizable ? tamanoIds : [],
        extraIds: esPersonalizable ? extraIds : [],
        ingredienteIds: esPersonalizable ? ingredienteIds : [],
      })
      alCerrar()
    } catch (error) {
      setErrorGuardado(error instanceof Error ? error.message : 'No pudimos guardar el producto. Probá de nuevo.')
      setGuardando(false)
    }
  }

  const enlaceOpciones = (
    <>
      Todavía no hay cargados. Agregalos en{' '}
      <Link to="/admin/opciones" className="font-semibold text-marca underline">
        Opciones
      </Link>
      .
    </>
  )

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50 sm:items-center" onClick={alCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="formulario-titulo"
        onClick={(evento) => evento.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-2xl bg-white sm:rounded-2xl"
      >
        <div className="flex items-center gap-3 border-b border-stone-200 p-4">
          <h2 id="formulario-titulo" className="min-w-0 flex-1 text-xl font-bold text-tinta">
            {producto ? 'Editar producto' : 'Nuevo producto'}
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

        <form onSubmit={enviar} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
            <CampoTexto
              id="producto-nombre"
              etiqueta="Nombre"
              valor={nombre}
              alCambiar={setNombre}
              error={intentoEnvio ? errores.nombre : undefined}
            />

            <div>
              <label htmlFor="producto-descripcion" className="mb-1 block text-sm font-semibold text-tinta">
                Descripción (opcional)
              </label>
              <textarea
                id="producto-descripcion"
                value={descripcion}
                onChange={(evento) => setDescripcion(evento.target.value)}
                rows={3}
                className="w-full resize-none rounded-lg border border-stone-300 bg-white p-3 text-tinta"
              />
            </div>

            <CampoTexto
              id="producto-precio"
              etiqueta="Precio (en pesos)"
              valor={precio}
              alCambiar={setPrecio}
              error={intentoEnvio ? errores.precio : undefined}
              placeholder="Ej: 8500"
              inputMode="numeric"
            />

            <div>
              <label htmlFor="producto-categoria" className="mb-1 block text-sm font-semibold text-tinta">
                Categoría
              </label>
              <select
                id="producto-categoria"
                value={categoriaId}
                onChange={(evento) => setCategoriaId(Number(evento.target.value))}
                className="min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-tinta"
              >
                {categorias.map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nombre}
                    {!categoria.activa && ' (oculta)'}
                  </option>
                ))}
              </select>
            </div>

            <CampoTexto
              id="producto-imagen"
              etiqueta="Link de la foto (opcional)"
              valor={imagenUrl}
              alCambiar={setImagenUrl}
              error={intentoEnvio ? errores.imagenUrl : undefined}
              placeholder="https://..."
            />

            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-stone-200 px-3 py-2 has-checked:border-marca has-checked:bg-marca/5">
              <input
                type="checkbox"
                checked={esPersonalizable}
                onChange={(evento) => setEsPersonalizable(evento.target.checked)}
                className="size-5 accent-marca"
              />
              <span className="flex-1">
                <span className="block font-semibold text-tinta">El cliente puede personalizarlo</span>
                <span className="block text-sm text-stone-600">Tamaños, extras y sacar ingredientes (para las burgers)</span>
              </span>
            </label>

            {/* Solo se piden las opciones si el producto es personalizable */}
            {esPersonalizable && (
              <>
                <ChecklistOpciones
                  titulo="Tamaños que ofrece"
                  opciones={tamanos.map((t) => ({
                    id: t.id,
                    etiqueta: t.nombre,
                    detalle: t.precioAdicional > 0 ? `+ ${formatearPrecio(t.precioAdicional)}` : undefined,
                  }))}
                  seleccionados={tamanoIds}
                  alCambiar={setTamanoIds}
                  vacio={enlaceOpciones}
                />
                <ChecklistOpciones
                  titulo="Extras que ofrece"
                  opciones={extras.map((e) => ({
                    id: e.id,
                    etiqueta: e.disponible ? e.nombre : `${e.nombre} (pausado)`,
                    detalle: `+ ${formatearPrecio(e.precio)}`,
                  }))}
                  seleccionados={extraIds}
                  alCambiar={setExtraIds}
                  vacio={enlaceOpciones}
                />
                <ChecklistOpciones
                  titulo="Ingredientes que se pueden sacar"
                  opciones={ingredientes.map((i) => ({ id: i.id, etiqueta: i.nombre }))}
                  seleccionados={ingredienteIds}
                  alCambiar={setIngredienteIds}
                  vacio={enlaceOpciones}
                />
              </>
            )}

            {errorGuardado && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
                {errorGuardado}
              </p>
            )}
          </div>

          <div className="flex gap-3 border-t border-stone-200 p-4">
            <button
              type="button"
              onClick={alCerrar}
              className="min-h-12 rounded-xl border border-stone-300 px-5 font-semibold text-tinta active:bg-stone-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="min-h-12 flex-1 rounded-xl bg-marca font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
            >
              {guardando ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

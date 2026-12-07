import { useState, type FormEvent } from 'react'
import { useCargar } from '../hooks/useCargar'
import { useDialogo } from '../hooks/useDialogo'
import { obtenerCarta } from '../servicios/carta'
import { obtenerZonasEnvio } from '../servicios/local'
import { armarItemsDto, crearPedido } from '../servicios/pedidos'
import type { ItemCarrito } from '../tipos/carrito'
import type { Producto } from '../tipos/carta'
import type { MedioPago, PedidoCreado, TipoEntrega } from '../tipos/pedido'
import { formatearPrecio } from '../utilidades/formato'
import { totalItem } from '../utilidades/precios'
import CampoTexto from './CampoTexto'
import OpcionRadio from './OpcionRadio'
import PanelPersonalizacion from './PanelPersonalizacion'
import SeccionCategoria from './SeccionCategoria'

interface Props {
  alCreado: (pedido: PedidoCreado) => void
  alCerrar: () => void
}

// Pantalla para que la caja cargue a mano un pedido (el que llega por teléfono o se pide en el mostrador).
// Usa el mismo panel de personalización que el cliente, pero arma su propio pedido: no toca el carrito de la web.
export default function NuevoPedidoCaja({ alCreado, alCerrar }: Props) {
  const carta = useCargar(obtenerCarta)
  const zonas = useCargar(obtenerZonasEnvio)

  const [items, setItems] = useState<ItemCarrito[]>([])
  const [productoElegido, setProductoElegido] = useState<Producto | null>(null)
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [tipoEntrega, setTipoEntrega] = useState<TipoEntrega>('RETIRO')
  const [zonaId, setZonaId] = useState<number | null>(null)
  const [direccion, setDireccion] = useState('')
  const [medioPago, setMedioPago] = useState<MedioPago>('EFECTIVO')
  const [intentoEnvio, setIntentoEnvio] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)

  // Con el panel de personalización abierto, Escape cierra solo el panel (él tiene su propio manejo)
  useDialogo(() => {
    if (!productoElegido) alCerrar()
  })

  const esDelivery = tipoEntrega === 'DELIVERY'
  const zona = zonas.datos?.find((z) => z.id === zonaId)
  const subtotal = items.reduce((suma, item) => suma + totalItem(item), 0)
  const costoEnvio = esDelivery ? (zona?.costo ?? 0) : 0

  const errores = {
    items: items.length === 0 ? 'Agregá al menos un producto.' : undefined,
    nombre: nombre.trim().length < 2 ? 'Ingresá el nombre del cliente.' : undefined,
    telefono: /^\d{8,15}$/.test(telefono.replace(/\D/g, '')) ? undefined : 'Ingresá un teléfono válido.',
    zona: esDelivery && zonaId === null ? 'Elegí la zona de envío.' : undefined,
    direccion: esDelivery && direccion.trim().length < 5 ? 'Ingresá la dirección.' : undefined,
  }
  const hayErrores = Object.values(errores).some(Boolean)
  const ver = (campo: keyof typeof errores) => (intentoEnvio ? errores[campo] : undefined)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setIntentoEnvio(true)
    if (hayErrores) return
    setEnviando(true)
    setErrorEnvio(null)
    try {
      const creado = await crearPedido(
        {
          clienteNombre: nombre.trim(),
          clienteTelefono: telefono.trim(),
          tipoEntrega,
          zonaEnvioId: esDelivery ? (zonaId ?? undefined) : undefined,
          direccion: esDelivery ? direccion.trim() : undefined,
          medioPago,
          items: armarItemsDto(items),
        },
        'CAJA',
      )
      alCreado(creado)
    } catch (error) {
      setErrorEnvio(error instanceof Error ? error.message : 'No pudimos cargar el pedido. Probá de nuevo.')
      setEnviando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-stone-50">
      <header className="sticky top-0 z-10 bg-marca shadow-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <h2 className="text-lg font-bold text-white">Nuevo pedido</h2>
          <button type="button" onClick={alCerrar} className="min-h-11 rounded-full px-4 text-sm font-semibold text-white underline">
            Cancelar
          </button>
        </div>
      </header>

      <form onSubmit={enviar} noValidate>
        <main className="mx-auto grid max-w-4xl gap-8 px-4 py-6 pb-40 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <h3 className="text-lg font-bold text-tinta">1. Productos</h3>
            {carta.cargando && <p className="text-stone-600">Cargando la carta...</p>}
            {carta.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">No pudimos cargar la carta.</p>}
            {carta.datos?.map((categoria) => (
              <SeccionCategoria key={categoria.id} categoria={categoria} alSeleccionar={setProductoElegido} />
            ))}
          </div>

          <div className="flex flex-col gap-6">
            <section aria-labelledby="caja-items">
              <h3 id="caja-items" className="mb-2 text-lg font-bold text-tinta">
                2. Pedido
              </h3>
              {items.length === 0 ? (
                <p className="text-sm text-stone-500">Todavía no agregaste productos. Tocá uno de la carta.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {items.map((item) => (
                    <li key={item.idLocal} className="flex items-start justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3">
                      <div className="min-w-0 text-sm">
                        <p className="font-semibold text-tinta">
                          {item.cantidad} x {item.producto.nombre}
                          {item.tamano && ` (${item.tamano.nombre})`}
                        </p>
                        {item.extras.length > 0 && <p className="text-stone-600">+ {item.extras.map((e) => e.nombre).join(', ')}</p>}
                        {item.sinIngredientes.length > 0 && (
                          <p className="text-stone-600">Sin {item.sinIngredientes.map((i) => i.nombre.toLowerCase()).join(', ')}</p>
                        )}
                        {item.nota && <p className="text-stone-600">Nota: {item.nota}</p>}
                      </div>
                      <div className="flex shrink-0 flex-col items-end">
                        <p className="font-semibold text-tinta">{formatearPrecio(totalItem(item))}</p>
                        <button
                          type="button"
                          onClick={() => setItems((actuales) => actuales.filter((otro) => otro.idLocal !== item.idLocal))}
                          className="min-h-11 px-1 text-sm font-semibold text-marca underline"
                        >
                          Quitar
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {ver('items') && <p className="mt-1 text-sm text-red-700">{ver('items')}</p>}
            </section>

            <section className="flex flex-col gap-4">
              <h3 className="text-lg font-bold text-tinta">3. Cliente y entrega</h3>
              <CampoTexto id="caja-nombre" etiqueta="Nombre" valor={nombre} alCambiar={setNombre} error={ver('nombre')} />
              <CampoTexto id="caja-telefono" etiqueta="Teléfono" tipo="tel" valor={telefono} alCambiar={setTelefono} error={ver('telefono')} />
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-semibold text-tinta">Entrega</legend>
                <OpcionRadio nombre="caja-entrega" titulo="Retiro en el local" marcado={!esDelivery} alElegir={() => setTipoEntrega('RETIRO')} />
                <OpcionRadio nombre="caja-entrega" titulo="Delivery" marcado={esDelivery} alElegir={() => setTipoEntrega('DELIVERY')} />
              </fieldset>
              {esDelivery && (
                <>
                  <fieldset className="flex flex-col gap-2">
                    <legend className="mb-1 text-sm font-semibold text-tinta">Zona de envío</legend>
                    {zonas.datos?.map((opcion) => (
                      <OpcionRadio
                        key={opcion.id}
                        nombre="caja-zona"
                        titulo={opcion.nombre}
                        detalle={formatearPrecio(opcion.costo)}
                        marcado={zonaId === opcion.id}
                        alElegir={() => setZonaId(opcion.id)}
                      />
                    ))}
                    {ver('zona') && <p className="text-sm text-red-700">{ver('zona')}</p>}
                  </fieldset>
                  <CampoTexto id="caja-direccion" etiqueta="Dirección" valor={direccion} alCambiar={setDireccion} error={ver('direccion')} />
                </>
              )}
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-semibold text-tinta">Forma de pago</legend>
                <OpcionRadio nombre="caja-pago" titulo="Efectivo" marcado={medioPago === 'EFECTIVO'} alElegir={() => setMedioPago('EFECTIVO')} />
                <OpcionRadio nombre="caja-pago" titulo="Transferencia" marcado={medioPago === 'TRANSFERENCIA'} alElegir={() => setMedioPago('TRANSFERENCIA')} />
              </fieldset>
            </section>
          </div>
        </main>

        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-stone-200 bg-white p-4">
          <div className="mx-auto max-w-4xl">
            <dl className="space-y-1 text-tinta">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatearPrecio(subtotal)}</dd>
              </div>
              {esDelivery && (
                <div className="flex justify-between">
                  <dt>Envío</dt>
                  <dd>{zona ? formatearPrecio(costoEnvio) : 'Elegí una zona'}</dd>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold">
                <dt>Total</dt>
                <dd>{formatearPrecio(subtotal + costoEnvio)}</dd>
              </div>
            </dl>
            {errorEnvio && (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {errorEnvio}
              </p>
            )}
            <button
              type="submit"
              disabled={enviando}
              className="mt-3 flex min-h-12 w-full items-center justify-center rounded-xl bg-marca font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
            >
              {enviando ? 'Cargando...' : 'Cargar pedido'}
            </button>
          </div>
        </div>
      </form>

      {productoElegido && (
        <PanelPersonalizacion
          producto={productoElegido}
          alCerrar={() => setProductoElegido(null)}
          alAgregar={(item) => {
            setItems((actuales) => [...actuales, item])
            setProductoElegido(null)
          }}
        />
      )}
    </div>
  )
}

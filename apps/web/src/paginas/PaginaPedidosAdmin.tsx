import { useState } from 'react'
import AvisosAdmin from '../componentes/AvisosAdmin'
import CampoTexto from '../componentes/CampoTexto'
import DetallePedido from '../componentes/DetallePedido'
import FilaPedido from '../componentes/FilaPedido'
import { usePedidosListado } from '../hooks/usePedidosListado'
import { hoyComercial } from '../servicios/local'
import type { EstadoPedido } from '../tipos/pedido'
import { ESTADOS, NOMBRES_ESTADO } from '../utilidades/etiquetas'
import { sumarDias } from '../utilidades/fechas'
import { formatearPrecio } from '../utilidades/formato'

const atajo = 'min-h-11 rounded-full border border-stone-300 bg-white px-4 text-sm font-semibold text-tinta active:bg-stone-100'

export default function PaginaPedidosAdmin() {
  const [hoy] = useState(hoyComercial)
  const [desde, setDesde] = useState(hoy)
  const [hasta, setHasta] = useState(hoy)
  const [estado, setEstado] = useState<EstadoPedido | 'TODOS'>('TODOS')
  const [busqueda, setBusqueda] = useState('')
  const [abiertoId, setAbiertoId] = useState<number | null>(null)

  const { pedidos, carga, recargar } = usePedidosListado({ desde, hasta, estado })

  // La búsqueda se resuelve en el front, sobre la lista ya filtrada por fecha y estado
  const texto = busqueda.trim().toLowerCase().replace('#', '')
  const visibles = texto
    ? pedidos.filter((pedido) => String(pedido.numero) === texto || pedido.clienteNombre.toLowerCase().includes(texto))
    : pedidos
  const abierto = pedidos.find((pedido) => pedido.id === abiertoId)

  // Una venta es un pedido ENTREGADO (misma regla que los informes)
  const vendido = visibles.filter((pedido) => pedido.estado === 'ENTREGADO').reduce((suma, pedido) => suma + pedido.total, 0)

  function elegirRango(nuevoDesde: string, nuevoHasta: string) {
    setDesde(nuevoDesde)
    setHasta(nuevoHasta)
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-5 px-4 py-6">
      <div>
        <h2 className="text-xl font-bold text-tinta">Pedidos</h2>
        <p className="mt-1 text-sm text-stone-600">Se actualiza sola cuando entra o cambia un pedido. Tocá uno para ver el detalle.</p>
      </div>

      <section aria-label="Filtros" className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={atajo} onClick={() => elegirRango(hoy, hoy)}>
            Hoy
          </button>
          <button type="button" className={atajo} onClick={() => elegirRango(sumarDias(hoy, -1), sumarDias(hoy, -1))}>
            Ayer
          </button>
          <button type="button" className={atajo} onClick={() => elegirRango(sumarDias(hoy, -6), hoy)}>
            Últimos 7 días
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          <CampoTexto id="filtro-desde" etiqueta="Desde" tipo="date" valor={desde} alCambiar={setDesde} />
          <CampoTexto id="filtro-hasta" etiqueta="Hasta" tipo="date" valor={hasta} alCambiar={setHasta} />
          <div>
            <label htmlFor="filtro-estado" className="mb-1 block text-sm font-semibold text-tinta">
              Estado
            </label>
            <select
              id="filtro-estado"
              value={estado}
              onChange={(evento) => setEstado(evento.target.value as EstadoPedido | 'TODOS')}
              className="min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-tinta"
            >
              <option value="TODOS">Todos</option>
              {ESTADOS.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {NOMBRES_ESTADO[opcion]}
                </option>
              ))}
            </select>
          </div>
          <CampoTexto id="filtro-busqueda" etiqueta="Buscar por número o nombre" valor={busqueda} alCambiar={setBusqueda} />
        </div>
      </section>

      <AvisosAdmin carga={carga} errorAccion={null} que="los pedidos" />

      {carga === 'listo' && (
        <>
          <p className="text-sm text-stone-700">
            {visibles.length} {visibles.length === 1 ? 'pedido' : 'pedidos'} - Vendido (entregados): <strong>{formatearPrecio(vendido)}</strong>
          </p>
          {visibles.length === 0 ? (
            <p className="text-stone-500">No hay pedidos con esos filtros.</p>
          ) : (
            <ul className="grid gap-2 md:grid-cols-2">
              {visibles.map((pedido) => (
                <FilaPedido key={pedido.id} pedido={pedido} mostrarFecha={desde !== hasta} alAbrir={() => setAbiertoId(pedido.id)} />
              ))}
            </ul>
          )}
        </>
      )}

      {abierto && <DetallePedido pedido={abierto} alCerrar={() => setAbiertoId(null)} alCambiar={recargar} />}
    </main>
  )
}

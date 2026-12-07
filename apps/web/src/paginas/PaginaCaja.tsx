import { useState } from 'react'
import AvisosAdmin from '../componentes/AvisosAdmin'
import BotonSalir from '../componentes/BotonSalir'
import DetallePedido from '../componentes/DetallePedido'
import EnlaceCuenta from '../componentes/EnlaceCuenta'
import FilaPedido from '../componentes/FilaPedido'
import NuevoPedidoCaja from '../componentes/NuevoPedidoCaja'
import VolverAlPanel from '../componentes/VolverAlPanel'
import { usePedidosListado } from '../hooks/usePedidosListado'
import { hoyComercial } from '../servicios/local'
import { confirmarPago } from '../servicios/pedidosPersonal'
import type { PedidoCreado } from '../tipos/pedido'
import { NOMBRES_MEDIO_PAGO } from '../utilidades/etiquetas'
import { formatearPrecio } from '../utilidades/formato'

export default function PaginaCaja() {
  const [hoy] = useState(hoyComercial)
  const { pedidos, carga, recargar } = usePedidosListado({ desde: hoy, hasta: hoy, estado: 'TODOS' })

  const [cargandoPedido, setCargandoPedido] = useState(false)
  const [creado, setCreado] = useState<PedidoCreado | null>(null)
  const [abiertoId, setAbiertoId] = useState<number | null>(null)
  const [confirmando, setConfirmando] = useState<number | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)

  const abierto = pedidos.find((pedido) => pedido.id === abiertoId)
  const pendientes = pedidos.filter((pedido) => pedido.estadoPago === 'PENDIENTE' && pedido.estado !== 'CANCELADO')

  async function confirmar(id: number) {
    setConfirmando(id)
    setErrorAccion(null)
    try {
      await confirmarPago(id)
      recargar()
    } catch (error) {
      setErrorAccion(error instanceof Error ? error.message : 'No pudimos confirmar el pago.')
    } finally {
      setConfirmando(null)
    }
  }

  // El cliente de un pedido por teléfono sigue su pedido con este enlace
  const enlace = creado ? `${window.location.origin}/seguimiento/${creado.tokenSeguimiento}` : ''
  async function copiarEnlace() {
    try {
      await navigator.clipboard.writeText(enlace)
      setCopiado(true)
    } catch {
      // Sin permiso para copiar: el enlace queda a la vista para copiarlo a mano
    }
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="bg-marca shadow-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <h1 className="text-xl font-bold text-white">Caja</h1>
          <div className="flex flex-wrap items-center">
            <VolverAlPanel />
            <EnlaceCuenta />
            <BotonSalir claro />
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
        <button
          type="button"
          onClick={() => {
            setCreado(null)
            setCopiado(false)
            setCargandoPedido(true)
          }}
          className="min-h-14 rounded-xl bg-marca text-lg font-bold text-white active:bg-marca-oscuro"
        >
          Cargar un pedido
        </button>

        {creado && (
          <section role="status" className="rounded-xl bg-green-50 p-4 text-green-900">
            <p className="font-bold">Pedido #{creado.numero} cargado. Total: {formatearPrecio(creado.total)}.</p>
            <p className="mt-1 break-all text-sm">Enlace de seguimiento para el cliente: {enlace}</p>
            <button type="button" onClick={copiarEnlace} className="mt-1 min-h-11 text-sm font-semibold underline">
              {copiado ? 'Enlace copiado' : 'Copiar enlace'}
            </button>
          </section>
        )}

        <AvisosAdmin carga={carga} errorAccion={errorAccion} que="los pedidos de hoy" />

        {carga === 'listo' && (
          <>
            <section aria-labelledby="caja-pendientes">
              <h2 id="caja-pendientes" className="mb-2 text-lg font-bold text-tinta">
                Pagos por confirmar ({pendientes.length})
              </h2>
              {pendientes.length === 0 ? (
                <p className="text-sm text-stone-500">No hay pagos pendientes.</p>
              ) : (
                <ul className="grid gap-2 md:grid-cols-2">
                  {pendientes.map((pedido) => (
                    <li key={pedido.id} className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3">
                      <button type="button" onClick={() => setAbiertoId(pedido.id)} className="min-w-0 flex-1 text-left">
                        <span className="block font-bold text-tinta">
                          #{pedido.numero} {pedido.clienteNombre}
                        </span>
                        <span className="block text-sm text-stone-600">
                          {NOMBRES_MEDIO_PAGO[pedido.medioPago]} - {formatearPrecio(pedido.total)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmar(pedido.id)}
                        disabled={confirmando !== null}
                        className="min-h-11 shrink-0 rounded-xl bg-marca px-4 text-sm font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50"
                      >
                        {confirmando === pedido.id ? 'Confirmando...' : 'Confirmar pago'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="caja-hoy">
              <h2 id="caja-hoy" className="mb-2 text-lg font-bold text-tinta">
                Pedidos de hoy ({pedidos.length})
              </h2>
              {pedidos.length === 0 ? (
                <p className="text-sm text-stone-500">Todavía no hay pedidos hoy.</p>
              ) : (
                <ul className="grid gap-2 md:grid-cols-2">
                  {pedidos.map((pedido) => (
                    <FilaPedido key={pedido.id} pedido={pedido} mostrarFecha={false} alAbrir={() => setAbiertoId(pedido.id)} />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>

      {cargandoPedido && (
        <NuevoPedidoCaja
          alCreado={(pedido) => {
            setCreado(pedido)
            setCargandoPedido(false)
            recargar()
          }}
          alCerrar={() => setCargandoPedido(false)}
        />
      )}
      {abierto && <DetallePedido pedido={abierto} alCerrar={() => setAbiertoId(null)} alCambiar={recargar} />}
    </div>
  )
}

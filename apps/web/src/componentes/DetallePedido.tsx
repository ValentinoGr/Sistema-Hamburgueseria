import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexto/authContexto'
import { useDialogo } from '../hooks/useDialogo'
import { cambiarEstadoPedido, cancelarPedido, confirmarPago } from '../servicios/pedidosPersonal'
import type { MotivoCancelacion, PedidoPersonal } from '../tipos/pedido'
import { siguienteEstado, textoAvanzar } from '../utilidades/estados'
import {
  estaEnCurso,
  MOTIVOS,
  NOMBRES_ENTREGA,
  NOMBRES_ESTADO,
  NOMBRES_ESTADO_PAGO,
  NOMBRES_MEDIO_PAGO,
  NOMBRES_MOTIVO,
} from '../utilidades/etiquetas'
import { formatearFechaHora, formatearHora } from '../utilidades/fechas'
import { formatearPrecio } from '../utilidades/formato'
import InsigniaEstado from './InsigniaEstado'

interface Props {
  pedido: PedidoPersonal
  alCerrar: () => void
  alCambiar: () => void // avisa que el pedido cambió, para que la lista se actualice
}

const botonPrimario =
  'min-h-12 rounded-xl bg-marca px-5 font-semibold text-white enabled:active:bg-marca-oscuro disabled:opacity-50'
const botonSecundario = 'min-h-12 rounded-xl border border-stone-300 px-5 font-semibold text-tinta enabled:active:bg-stone-100 disabled:opacity-50'

// El pedido completo, con las acciones del personal: avanzar de estado, confirmar el pago y cancelar.
// Lo usan el listado de pedidos del admin y la caja.
export default function DetallePedido({ pedido, alCerrar, alCambiar }: Props) {
  const { usuario } = useAuth()
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cancelando, setCancelando] = useState(false)
  const [motivo, setMotivo] = useState<MotivoCancelacion>('CLIENTE_DESISTIO')
  const [detalle, setDetalle] = useState('')

  useDialogo(alCerrar)

  const enCurso = estaEnCurso(pedido.estado)
  const siguiente = siguienteEstado(pedido.estado, pedido.tipoEntrega)
  const puedeConfirmarPago = pedido.estadoPago === 'PENDIENTE' && pedido.estado !== 'CANCELADO'

  // Ejecuta una acción y, si sale bien, avisa para refrescar la lista
  async function ejecutar(accion: () => Promise<unknown>) {
    setOcupado(true)
    setError(null)
    try {
      await accion()
      alCambiar()
      setCancelando(false)
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No pudimos guardar el cambio. Probá de nuevo.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50 sm:items-center" onClick={alCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detalle-pedido-titulo"
        onClick={(evento) => evento.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-2xl bg-white sm:rounded-2xl"
      >
        <div className="flex items-start gap-3 border-b border-stone-200 p-4">
          <div className="min-w-0 flex-1">
            <h2 id="detalle-pedido-titulo" className="text-xl font-bold text-tinta">
              Pedido #{pedido.numero}
            </h2>
            <p className="text-sm text-stone-600">
              {formatearFechaHora(pedido.creadoEn)} - {pedido.origen === 'CAJA' ? 'Cargado en caja' : 'Desde la web'}
            </p>
          </div>
          <InsigniaEstado estado={pedido.estado} />
          <button
            type="button"
            aria-label="Cerrar"
            onClick={alCerrar}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-2xl text-stone-500 active:bg-stone-100"
          >
            x
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
          <section>
            <p className="font-semibold text-tinta">{pedido.clienteNombre}</p>
            <p className="text-sm text-stone-600">Tel. {pedido.clienteTelefono}</p>
            <p className="mt-1 text-sm text-tinta">
              {NOMBRES_ENTREGA[pedido.tipoEntrega]}
              {pedido.zona && ` - ${pedido.zona.nombre}`}
              {pedido.direccion && `: ${pedido.direccion}`}
            </p>
          </section>

          <section>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-stone-500">Productos</h3>
            <ul className="flex flex-col gap-3">
              {pedido.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <div>
                    <p className="font-semibold text-tinta">
                      {item.cantidad} x {item.nombreProducto}
                      {item.tamanoNombre && ` (${item.tamanoNombre})`}
                    </p>
                    {item.extras.length > 0 && (
                      <p className="text-sm text-stone-600">+ {item.extras.map((extra) => extra.nombre).join(', ')}</p>
                    )}
                    {item.sinIngredientes.length > 0 && (
                      <p className="text-sm text-stone-600">Sin {item.sinIngredientes.join(', ').toLowerCase()}</p>
                    )}
                    {item.nota && <p className="text-sm text-stone-600">Nota: {item.nota}</p>}
                  </div>
                  <p className="text-tinta">{formatearPrecio(item.precioTotal)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-stone-200 pt-3 text-tinta">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatearPrecio(pedido.subtotal)}</dd>
              </div>
              {pedido.tipoEntrega === 'DELIVERY' && (
                <div className="flex justify-between">
                  <dt>Envío</dt>
                  <dd>{formatearPrecio(pedido.costoEnvio)}</dd>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold">
                <dt>Total</dt>
                <dd>{formatearPrecio(pedido.total)}</dd>
              </div>
            </dl>
          </section>

          <section>
            <h3 className="mb-1 text-sm font-bold uppercase tracking-wide text-stone-500">Pago</h3>
            <p className="text-tinta">
              {NOMBRES_MEDIO_PAGO[pedido.medioPago]} - {NOMBRES_ESTADO_PAGO[pedido.estadoPago]}
              {pedido.pagoConfirmadoEn && ` (${formatearFechaHora(pedido.pagoConfirmadoEn)})`}
            </p>
          </section>

          {pedido.estado === 'CANCELADO' && (
            <section className="rounded-lg bg-red-50 p-3 text-red-800">
              <p className="font-semibold">
                Cancelado{pedido.motivoCancelacion && `: ${NOMBRES_MOTIVO[pedido.motivoCancelacion]}`}
              </p>
              {pedido.detalleCancelacion && <p className="text-sm">{pedido.detalleCancelacion}</p>}
              {pedido.canceladoPor && <p className="text-sm">Por {pedido.canceladoPor}</p>}
            </section>
          )}

          <section>
            <h3 className="mb-1 text-sm font-bold uppercase tracking-wide text-stone-500">Historial</h3>
            <ol className="text-sm text-stone-700">
              {pedido.historial.map((cambio) => (
                <li key={cambio.en + cambio.estado}>
                  {formatearHora(cambio.en)} - {NOMBRES_ESTADO[cambio.estado]}
                </li>
              ))}
            </ol>
            <Link
              to={`/seguimiento/${pedido.tokenSeguimiento}`}
              target="_blank"
              className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-marca underline"
            >
              Abrir la pantalla de seguimiento del cliente
            </Link>
          </section>

          {cancelando && (
            <section className="flex flex-col gap-3 rounded-lg border border-red-200 p-3">
              <h3 className="font-bold text-tinta">Cancelar el pedido</h3>
              <div>
                <label htmlFor="cancelar-motivo" className="mb-1 block text-sm font-semibold text-tinta">
                  Motivo
                </label>
                <select
                  id="cancelar-motivo"
                  value={motivo}
                  onChange={(evento) => setMotivo(evento.target.value as MotivoCancelacion)}
                  className="min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-tinta"
                >
                  {MOTIVOS.map((opcion) => (
                    <option key={opcion} value={opcion}>
                      {NOMBRES_MOTIVO[opcion]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cancelar-detalle" className="mb-1 block text-sm font-semibold text-tinta">
                  Detalle (opcional)
                </label>
                <textarea
                  id="cancelar-detalle"
                  value={detalle}
                  onChange={(evento) => setDetalle(evento.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-stone-300 bg-white p-3 text-tinta"
                />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setCancelando(false)} disabled={ocupado} className={botonSecundario}>
                  Volver
                </button>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => ejecutar(() => cancelarPedido(pedido.id, motivo, detalle, usuario?.nombre ?? 'Personal'))}
                  className="min-h-12 flex-1 rounded-xl bg-red-700 font-semibold text-white enabled:active:bg-red-800 disabled:opacity-50"
                >
                  {ocupado ? 'Cancelando...' : 'Confirmar cancelación'}
                </button>
              </div>
            </section>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-stone-200 p-4">
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {puedeConfirmarPago && (
              <button type="button" disabled={ocupado} onClick={() => ejecutar(() => confirmarPago(pedido.id))} className={botonPrimario}>
                Confirmar pago
              </button>
            )}
            {siguiente && (
              <button
                type="button"
                disabled={ocupado}
                onClick={() => ejecutar(() => cambiarEstadoPedido(pedido.id, siguiente))}
                className={puedeConfirmarPago ? botonSecundario : botonPrimario}
              >
                {textoAvanzar(pedido.estado, pedido.tipoEntrega)}
              </button>
            )}
            {enCurso && !cancelando && (
              <button type="button" disabled={ocupado} onClick={() => setCancelando(true)} className={`${botonSecundario} text-red-800`}>
                Cancelar pedido
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

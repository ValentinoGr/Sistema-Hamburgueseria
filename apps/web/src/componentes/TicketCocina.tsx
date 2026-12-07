import type { PedidoPersonal } from '../tipos/pedido'
import { textoAvanzar, textoEstado } from '../utilidades/estados'
import { minutosTranscurridos } from '../utilidades/tiempo'

interface Props {
  pedido: PedidoPersonal
  ahora: number // hora actual en milisegundos, para calcular los minutos
  minutosAlerta: number // a partir de cuántos minutos el ticket se marca en rojo
  procesando: boolean // true mientras se está guardando el cambio de estado
  alAvanzar: () => void
}

export default function TicketCocina({ pedido, ahora, minutosAlerta, procesando, alAvanzar }: Props) {
  const { numero, estado, tipoEntrega, clienteNombre, items } = pedido
  const minutos = minutosTranscurridos(pedido.creadoEn, ahora)

  // La alerta es sobre el tiempo de cocina, así que solo aplica mientras el pedido está sin preparar o preparándose.
  // Un pedido que ya está listo esperando que lo retiren no es un retraso de la cocina.
  const enCocina = estado === 'NUEVO' || estado === 'EN_PREPARACION'
  const demorado = enCocina && minutos >= minutosAlerta

  return (
    <article
      aria-label={`Pedido ${numero}`}
      className={`rounded-xl border-2 bg-white p-4 shadow-sm ${demorado ? 'border-red-600 bg-red-50' : 'border-stone-200'}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-3xl font-extrabold text-tinta">#{numero}</p>
          <p className="truncate text-lg font-semibold text-tinta">{clienteNombre}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span
            className={`rounded-full px-3 py-1 text-sm font-bold ${demorado ? 'bg-red-600 text-white' : 'bg-stone-200 text-tinta'}`}
          >
            {minutos < 1 ? 'Recién' : `${minutos} min`}
            {/* El color solo no alcanza para avisar: también va escrito */}
            {demorado && ' - demorado'}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-sm font-bold ${
              tipoEntrega === 'DELIVERY' ? 'bg-marca text-white' : 'border-2 border-marca text-marca'
            }`}
          >
            {tipoEntrega === 'DELIVERY' ? 'Delivery' : 'Retiro'}
          </span>
        </div>
      </header>

      {/* La tercera columna mezcla "Listo" y "En camino": acá se aclara cuál es */}
      {(estado === 'LISTO' || estado === 'EN_CAMINO') && (
        <p className="mt-2 text-sm font-semibold text-stone-600">{textoEstado(estado, tipoEntrega)}</p>
      )}

      <ul className="mt-4 flex flex-col gap-3">
        {items.map((item, indice) => (
          // El índice sirve como key porque la lista de ítems de un pedido no cambia
          <li key={indice} className="border-t border-stone-200 pt-3 first:border-t-0 first:pt-0">
            <p className="text-lg font-bold text-tinta">
              {item.cantidad} x {item.nombreProducto}
              {item.tamanoNombre && ` (${item.tamanoNombre})`}
            </p>
            {item.extras.length > 0 && (
              <p className="font-semibold text-tinta">+ {item.extras.map((extra) => extra.nombre).join(', ')}</p>
            )}
            {item.sinIngredientes.length > 0 && (
              <p className="mt-1 inline-block rounded bg-tinta px-2 py-0.5 text-sm font-bold text-white">
                SIN {item.sinIngredientes.join(', ').toUpperCase()}
              </p>
            )}
            {item.nota && (
              <p className="mt-1 rounded bg-acento/40 px-2 py-1 font-semibold text-tinta">Nota: {item.nota}</p>
            )}
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={alAvanzar}
        disabled={procesando}
        className="mt-4 flex min-h-14 w-full items-center justify-center rounded-xl bg-marca text-lg font-bold text-white enabled:active:bg-marca-oscuro disabled:opacity-60"
      >
        {procesando ? 'Actualizando...' : textoAvanzar(estado, tipoEntrega)}
      </button>
    </article>
  )
}

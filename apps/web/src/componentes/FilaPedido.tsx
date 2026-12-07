import type { PedidoPersonal } from '../tipos/pedido'
import { NOMBRES_ENTREGA, NOMBRES_MEDIO_PAGO } from '../utilidades/etiquetas'
import { formatearFecha, formatearHora } from '../utilidades/fechas'
import { formatearPrecio } from '../utilidades/formato'
import InsigniaEstado from './InsigniaEstado'

interface Props {
  pedido: PedidoPersonal
  mostrarFecha: boolean // true si la lista abarca varios días
  alAbrir: () => void
}

// Un pedido en una lista: lo justo para reconocerlo. Al tocarlo se abre el detalle.
export default function FilaPedido({ pedido, mostrarFecha, alAbrir }: Props) {
  const pagoPendiente = pedido.estadoPago === 'PENDIENTE' && pedido.estado !== 'CANCELADO'
  return (
    <li>
      <button
        type="button"
        onClick={alAbrir}
        className="flex w-full flex-col gap-1 rounded-xl border border-stone-200 bg-white p-3 text-left active:bg-stone-100"
      >
        <span className="flex items-center justify-between gap-2">
          <span className="text-lg font-bold text-tinta">
            #{pedido.numero} <span className="font-semibold">{pedido.clienteNombre}</span>
          </span>
          <InsigniaEstado estado={pedido.estado} />
        </span>
        <span className="flex items-center justify-between gap-2 text-sm text-stone-600">
          <span>
            {mostrarFecha && `${formatearFecha(pedido.fecha)} `}
            {formatearHora(pedido.creadoEn)} - {NOMBRES_ENTREGA[pedido.tipoEntrega]} - {NOMBRES_MEDIO_PAGO[pedido.medioPago]}
            {pedido.origen === 'CAJA' && ' - Cargado en caja'}
          </span>
          <span className="font-bold text-tinta">{formatearPrecio(pedido.total)}</span>
        </span>
        {pagoPendiente && <span className="text-sm font-semibold text-red-800">Pago pendiente</span>}
      </button>
    </li>
  )
}

import type { EstadoPedido } from '../tipos/pedido'
import { NOMBRES_ESTADO } from '../utilidades/etiquetas'

const COLORES: Record<EstadoPedido, string> = {
  NUEVO: 'bg-acento text-tinta',
  EN_PREPARACION: 'bg-marca text-white',
  LISTO: 'bg-green-700 text-white',
  EN_CAMINO: 'bg-sky-800 text-white',
  ENTREGADO: 'bg-stone-200 text-tinta',
  CANCELADO: 'bg-red-100 text-red-800',
}

// La "etiqueta" de color con el estado de un pedido
export default function InsigniaEstado({ estado }: { estado: EstadoPedido }) {
  return (
    <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-bold ${COLORES[estado]}`}>
      {NOMBRES_ESTADO[estado]}
    </span>
  )
}

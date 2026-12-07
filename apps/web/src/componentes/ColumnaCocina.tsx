import type { PedidoPersonal } from '../tipos/pedido'
import TicketCocina from './TicketCocina'

interface Props {
  titulo: string
  pedidos: PedidoPersonal[]
  ahora: number
  minutosAlerta: number
  procesando: number[] // ids de los pedidos que se están actualizando
  alAvanzar: (pedido: PedidoPersonal) => void
}

export default function ColumnaCocina({ titulo, pedidos, ahora, minutosAlerta, procesando, alAvanzar }: Props) {
  // Los más viejos arriba: el primero que entró es el primero que hay que sacar.
  // filter ya devuelve una lista nueva, por eso se puede ordenar sin tocar la original.
  const ordenados = [...pedidos].sort((a, b) => Date.parse(a.creadoEn) - Date.parse(b.creadoEn))

  return (
    <section aria-label={titulo} className="rounded-2xl bg-stone-200/60 p-3">
      <h2 className="mb-3 flex items-center justify-between px-1 text-lg font-bold text-tinta">
        {titulo}
        <span className="rounded-full bg-white px-3 py-0.5 text-base">{pedidos.length}</span>
      </h2>

      {ordenados.length === 0 ? (
        <p className="py-8 text-center text-stone-500">Sin pedidos</p>
      ) : (
        <div className="flex flex-col gap-3">
          {ordenados.map((pedido) => (
            <TicketCocina
              key={pedido.id}
              pedido={pedido}
              ahora={ahora}
              minutosAlerta={minutosAlerta}
              procesando={procesando.includes(pedido.id)}
              alAvanzar={() => alAvanzar(pedido)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

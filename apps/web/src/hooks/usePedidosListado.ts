import { useEffect, useState } from 'react'
import { listarPedidos, suscribirseAPedidos, type FiltrosPedidos } from '../servicios/pedidosPersonal'
import type { PedidoPersonal } from '../tipos/pedido'

type Carga = 'cargando' | 'listo' | 'error'

// Una lista de pedidos según los filtros, que se actualiza sola cuando llega o cambia algún pedido.
// `recargar` sirve para refrescarla enseguida después de una acción propia (cancelar, confirmar un pago).
export function usePedidosListado({ desde, hasta, estado }: FiltrosPedidos) {
  const [pedidos, setPedidos] = useState<PedidoPersonal[]>([])
  const [carga, setCarga] = useState<Carga>('cargando')
  const [version, setVersion] = useState(0) // al subir este número, el efecto de abajo vuelve a pedir la lista

  useEffect(() => {
    let vigente = true
    const cargar = () =>
      listarPedidos({ desde, hasta, estado })
        .then((lista) => {
          if (!vigente) return
          setPedidos(lista)
          setCarga('listo')
        })
        .catch(() => {
          if (vigente) setCarga('error')
        })
    void cargar()
    const dejarDeEscuchar = suscribirseAPedidos({ alNuevo: cargar, alCambiar: cargar })
    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [desde, hasta, estado, version])

  return { pedidos, carga, recargar: () => setVersion((actual) => actual + 1) }
}

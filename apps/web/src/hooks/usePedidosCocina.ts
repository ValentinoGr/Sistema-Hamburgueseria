import { useCallback, useEffect, useState } from 'react'
import { cambiarEstadoPedido, obtenerPedidosActivos, suscribirseAPedidos } from '../servicios/pedidosPersonal'
import type { PedidoPersonal } from '../tipos/pedido'
import { siguienteEstado } from '../utilidades/estados'
import { reproducirAviso } from '../utilidades/sonido'

type EstadoCarga = 'cargando' | 'listo' | 'error'

// Agrega un pedido a la lista, o reemplaza el que ya estaba (mismo id).
// Si el pedido ya terminó (entregado o cancelado), lo saca del tablero.
// Es una función "pura": no modifica la lista original, devuelve una nueva.
function aplicarPedido(lista: PedidoPersonal[], pedido: PedidoPersonal): PedidoPersonal[] {
  const sinElPedido = lista.filter((existente) => existente.id !== pedido.id)
  const terminado = pedido.estado === 'ENTREGADO' || pedido.estado === 'CANCELADO'
  return terminado ? sinElPedido : [...sinElPedido, pedido]
}

// Toda la lógica de la pantalla de cocina: carga inicial, pedidos que llegan en vivo y avanzar de estado.
export function usePedidosCocina() {
  const [pedidos, setPedidos] = useState<PedidoPersonal[]>([])
  const [carga, setCarga] = useState<EstadoCarga>('cargando')
  const [procesando, setProcesando] = useState<number[]>([]) // ids de pedidos que se están actualizando
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true

    obtenerPedidosActivos()
      .then((cargados) => {
        if (!vigente) return
        // Se "mezclan" con lo que ya hubiera llegado por el canal en vivo mientras tanto
        setPedidos((actuales) => cargados.reduce(aplicarPedido, actuales))
        setCarga('listo')
      })
      .catch(() => {
        if (vigente) setCarga('error')
      })

    const dejarDeEscuchar = suscribirseAPedidos({
      alNuevo: (pedido) => {
        setPedidos((actuales) => aplicarPedido(actuales, pedido))
        reproducirAviso()
      },
      alCambiar: (pedido) => setPedidos((actuales) => aplicarPedido(actuales, pedido)),
    })

    return () => {
      vigente = false
      dejarDeEscuchar()
    }
  }, [])

  // Pasa el pedido al estado siguiente (el botón de cada ticket)
  const avanzar = useCallback(async (pedido: PedidoPersonal) => {
    const siguiente = siguienteEstado(pedido.estado, pedido.tipoEntrega)
    if (!siguiente) return

    setErrorAccion(null)
    setProcesando((actuales) => [...actuales, pedido.id])
    try {
      const actualizado = await cambiarEstadoPedido(pedido.id, siguiente)
      setPedidos((actuales) => aplicarPedido(actuales, actualizado))
    } catch {
      setErrorAccion(`No se pudo actualizar el pedido #${pedido.numero}. Probá de nuevo.`)
    } finally {
      setProcesando((actuales) => actuales.filter((id) => id !== pedido.id))
    }
  }, [])

  return { pedidos, carga, procesando, errorAccion, avanzar }
}

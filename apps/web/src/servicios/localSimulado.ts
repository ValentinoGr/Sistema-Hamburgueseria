import type { LocalAdmin } from '../tipos/admin'
import { guardarAlmacen, leerAlmacen } from './almacen'

// TEMPORAL: la configuración del local y sus zonas de envío, guardadas en el navegador. Las comparten el checkout,
// la cocina, el seguimiento y el panel de admin. Se borra cuando exista la API real.

const CLAVE = 'burgerpinta:local-v1'

// Punto de partida. Atiende todos los días de 11:00 a 02:00 (el turno cruza la medianoche): fuera de esa franja
// el local figura cerrado. Se cambia desde Admin > Local.
function semilla(): LocalAdmin {
  return {
    configuracion: {
      nombreLocal: 'Burger Pinta',
      telefono: '1155555555',
      aliasTransferencia: 'burger.pinta.demo',
      cbu: null,
      minutosAlerta: 20,
      horaCorteDia: '06:00',
      pedidosPausados: false,
      horarios: [0, 1, 2, 3, 4, 5, 6].map((diaSemana) => ({ diaSemana, abre: '11:00', cierra: '02:00' })),
    },
    zonas: [
      { id: 1, nombre: 'Centro', costo: 1500, activa: true },
      { id: 2, nombre: 'Barrio Norte', costo: 2000, activa: true },
      { id: 3, nombre: 'Zona Sur', costo: 2500, activa: true },
    ],
  }
}

export function leerLocal(): LocalAdmin {
  return leerAlmacen(CLAVE, semilla, (datos) => Boolean(datos.configuracion) && Array.isArray(datos.zonas))
}

export function guardarLocal(local: LocalAdmin) {
  guardarAlmacen(CLAVE, local)
}

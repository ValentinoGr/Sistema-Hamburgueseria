import type { EstadoLocal, ZonaEnvio } from '../tipos/pedido'
import { diaComercial } from '../utilidades/fechas'
import { estaAbierto } from '../utilidades/horarios'
import { esperar } from '../utilidades/tiempo'
import { leerLocal } from './localSimulado'

// TEMPORAL: simulan la API pública del local. Cuando exista, cada función hace un fetch y el resto de la app no cambia.
// Son async (devuelven una Promise) igual que lo será el fetch real: el código que las usa ya queda preparado.

// Lo que lee el checkout: solo las zonas activas (el admin puede desactivar alguna)
export async function obtenerZonasEnvio(): Promise<ZonaEnvio[]> {
  await esperar(300)
  return leerLocal()
    .zonas.filter((zona) => zona.activa)
    .map(({ id, nombre, costo }) => ({ id, nombre, costo })) // luego: fetch('/api/zonas-envio')
}

// Igual que el back real: `abierto` sale de los horarios, y se puede pedir solo si está abierto y no pausado
export function calcularEstadoLocal(): EstadoLocal {
  const { configuracion } = leerLocal()
  const abierto = estaAbierto(configuracion.horarios)
  return {
    abierto,
    pedidosPausados: configuracion.pedidosPausados,
    aceptaPedidos: abierto && !configuracion.pedidosPausados,
    nombreLocal: configuracion.nombreLocal,
    telefono: configuracion.telefono,
    aliasTransferencia: configuracion.aliasTransferencia,
    cbu: configuracion.cbu,
    minutosAlerta: configuracion.minutosAlerta,
    horarios: configuracion.horarios,
  }
}

export async function obtenerEstadoLocal(): Promise<EstadoLocal> {
  await esperar(300)
  return calcularEstadoLocal() // luego: fetch('/api/local/estado')
}

// El día comercial de hoy ("YYYY-MM-DD"), según la hora de corte configurada. Es el día en que caen los pedidos de ahora.
// TEMPORAL: el back real lo calcula con la hora de Argentina.
export function hoyComercial(): string {
  return diaComercial(new Date(), leerLocal().configuracion.horaCorteDia)
}

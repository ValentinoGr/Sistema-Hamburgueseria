import { aMinutos } from './horarios'

// Las fechas del sistema son textos "YYYY-MM-DD" (el día comercial, como `Pedido.fecha` del back).
// TEMPORAL: acá se usa la hora del dispositivo. El back real calcula todo en America/Argentina/Buenos_Aires.

function dos(numero: number): string {
  return String(numero).padStart(2, '0')
}

const NOMBRES_DIA_CORTO = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']

// Un Date -> "2026-12-07" (en hora local, no en UTC)
export function fechaLocal(momento: Date): string {
  return `${momento.getFullYear()}-${dos(momento.getMonth() + 1)}-${dos(momento.getDate())}`
}

// Un "YYYY-MM-DD" -> un Date a medianoche, en hora local
function aDate(fecha: string): Date {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

// Día comercial de un momento: con corte a las 06:00, un pedido de las 00:30 cuenta para el día anterior.
export function diaComercial(momento: Date, horaCorte: string): string {
  return fechaLocal(new Date(momento.getTime() - aMinutos(horaCorte) * 60000))
}

export function sumarDias(fecha: string, dias: number): string {
  const resultado = aDate(fecha)
  resultado.setDate(resultado.getDate() + dias)
  return fechaLocal(resultado)
}

// Cantidad de días de un rango, contando el primero y el último
export function diasDelRango(desde: string, hasta: string): number {
  return Math.round((aDate(hasta).getTime() - aDate(desde).getTime()) / 86400000) + 1
}

// "2026-12-07" -> "lun 7/12"
export function formatearFecha(fecha: string): string {
  const dia = aDate(fecha)
  return `${NOMBRES_DIA_CORTO[dia.getDay()]} ${dia.getDate()}/${dia.getMonth() + 1}`
}

// Una fecha ISO -> "21:35" (hora local)
export function formatearHora(iso: string): string {
  const momento = new Date(iso)
  return `${dos(momento.getHours())}:${dos(momento.getMinutes())}`
}

export function formatearFechaHora(iso: string): string {
  return `${formatearFecha(fechaLocal(new Date(iso)))} ${formatearHora(iso)}`
}

import type { HorarioAtencion } from '../tipos/pedido'

// Los días en el orden en que se leen en Argentina (lunes primero). `numero` es el diaSemana del back: 0 = domingo.
export const DIAS_SEMANA = [
  { numero: 1, nombre: 'Lunes' },
  { numero: 2, nombre: 'Martes' },
  { numero: 3, nombre: 'Miércoles' },
  { numero: 4, nombre: 'Jueves' },
  { numero: 5, nombre: 'Viernes' },
  { numero: 6, nombre: 'Sábado' },
  { numero: 0, nombre: 'Domingo' },
]

// "HH:mm" con horas de 00 a 23. Es el formato que usa el back y el que devuelve <input type="time">.
export function horaValida(texto: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(texto)
}

// "20:30" -> 1230 (minutos desde la medianoche), para poder comparar horas con < y >
export function aMinutos(hora: string): number {
  const [horas, minutos] = hora.split(':').map(Number)
  return horas * 60 + minutos
}

// ¿Un turno cruza la medianoche? Por ejemplo 20:00 a 00:30: cierra "antes" de lo que abre, ya en el día siguiente.
export function cruzaMedianoche(horario: HorarioAtencion): boolean {
  return aMinutos(horario.cierra) <= aMinutos(horario.abre)
}

// ¿El local está dentro de su horario en este momento? Es lo que calcula el back real (con hora de Argentina).
// TEMPORAL: acá se usa la hora del dispositivo.
export function estaAbierto(horarios: HorarioAtencion[], ahora: Date = new Date()): boolean {
  const dia = ahora.getDay()
  const diaAnterior = (dia + 6) % 7
  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes()

  return horarios.some((horario) => {
    const abre = aMinutos(horario.abre)
    const cierra = aMinutos(horario.cierra)
    if (cruzaMedianoche(horario)) {
      // El turno empieza hoy y sigue mañana: de noche cuenta el día en que abrió, de madrugada el día anterior
      return (horario.diaSemana === dia && minutosAhora >= abre) || (horario.diaSemana === diaAnterior && minutosAhora < cierra)
    }
    return horario.diaSemana === dia && minutosAhora >= abre && minutosAhora < cierra
  })
}

// Ayudas para las fechas de día comercial ("YYYY-MM-DD").
// Postgres guarda Pedido.fecha como DATE (sin hora); Prisma la entrega como Date a las 00:00 UTC.

export const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

// "2026-12-05" -> Date 2026-12-05T00:00:00Z (para guardar o filtrar en Prisma)
export function aFechaDb(fecha: string): Date {
  return new Date(`${fecha}T00:00:00Z`);
}

// Date de la base -> "2026-12-05"
export function deFechaDb(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

// ¿Es una fecha real? ("2026-02-30" no lo es)
export function esFechaValida(fecha: string): boolean {
  if (!FORMATO_FECHA.test(fecha)) {
    return false;
  }
  const fechaDb = aFechaDb(fecha);
  return !Number.isNaN(fechaDb.getTime()) && deFechaDb(fechaDb) === fecha;
}

// sumarDias("2026-12-01", -1) -> "2026-11-30"
export function sumarDias(fecha: string, dias: number): string {
  const resultado = aFechaDb(fecha);
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return deFechaDb(resultado);
}

// Cantidad de días entre dos fechas, contando las dos puntas: ("2026-12-01", "2026-12-07") -> 7
export function diasDelPeriodo(desde: string, hasta: string): number {
  const milisegundosPorDia = 24 * 60 * 60 * 1000;
  return Math.round((aFechaDb(hasta).getTime() - aFechaDb(desde).getTime()) / milisegundosPorDia) + 1;
}

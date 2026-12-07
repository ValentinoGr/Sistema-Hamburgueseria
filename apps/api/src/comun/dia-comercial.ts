// Calcula el día comercial (Pedido.fecha) en hora de Argentina con la hora de corte (horaCorteDia).
const ZONA_HORARIA= 'America/Argentina/Buenos_Aires';

export function diaComercial(horaCorte: string, ahora: Date = new Date()): string {
    const partes = new Intl.DateTimeFormat('en-CA',{
        timeZone: ZONA_HORARIA,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour:'2-digit',
        minute: '2-digit',
        hourCycle: 'h23',

    }).formatToParts(ahora);

    const valor = (tipo: Intl.DateTimeFormatPartTypes)=>
        Number(partes.find((parte)=>parte.type === tipo)?.value);

    const minutosAhora = valor('hour') * 60 + valor('minute');
    const[horasCorte,minutosCorte] = horaCorte.split(':').map(Number);
    const minutosDeCorte = horasCorte * 60 + minutosCorte;

    const fecha = new Date(Date.UTC(valor('year'), valor('month') - 1, valor('day')));

    if(minutosAhora < minutosDeCorte){
        fecha.setUTCDate(fecha.getUTCDate()-1);
    }
    return fecha.toISOString().slice(0,10);
}
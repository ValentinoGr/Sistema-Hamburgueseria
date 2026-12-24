export interface HorarioAtencion {
  diaSemana: number; // 0 = domingo ... 6 = sábado
  abre: string; // "HH:mm"
  cierra: string; // "HH:mm". Puede ser menor que "abre": el turno cruza la medianoche
}

// GET /api/local/estado (público)
export interface EstadoLocal {
  abierto: boolean; // dentro del horario de atención (hora de Argentina)
  pedidosPausados: boolean; // el dueño pausó los pedidos a mano
  aceptaPedidos: boolean; // abierto && !pedidosPausados: es el que habilita el checkout
  nombreLocal: string;
  telefono: string | null;
  aliasTransferencia: string | null;
  cbu: string | null;
  minutosAlerta: number; // la cocina marca un ticket en rojo a partir de estos minutos
  horarios: HorarioAtencion[];
}

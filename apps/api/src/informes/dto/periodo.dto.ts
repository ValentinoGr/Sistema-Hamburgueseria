// Query del período: ?desde=YYYY-MM-DD&hasta=YYYY-MM-DD, o de un día: ?fecha=YYYY-MM-DD.
// Si no vienen, se usa el día comercial de hoy.
import { IsOptional } from 'class-validator';
import { EsFecha } from '../../comun/validadores.js';

export class PeriodoDto {
  @IsOptional()
  @EsFecha({ message: 'desde tiene que tener el formato YYYY-MM-DD' })
  desde?: string;

  @IsOptional()
  @EsFecha({ message: 'hasta tiene que tener el formato YYYY-MM-DD' })
  hasta?: string;
}

export class FechaDto {
  @IsOptional()
  @EsFecha()
  fecha?: string;
}

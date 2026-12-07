// Un horario de atención: { diaSemana, abre, cierra }.
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, Max, Min, ValidateNested } from 'class-validator';
import { EsHora } from '../../comun/validadores.js';

export class HorarioDto {
  @IsInt({ message: 'El día tiene que ser un número de 0 (domingo) a 6 (sábado)' })
  @Min(0, { message: 'El día tiene que ser un número de 0 (domingo) a 6 (sábado)' })
  @Max(6, { message: 'El día tiene que ser un número de 0 (domingo) a 6 (sábado)' })
  diaSemana: number;

  @EsHora()
  abre: string;

  @EsHora()
  cierra: string;
}

// Body de PUT /api/local/horarios: reemplaza TODOS los horarios por esta lista
export class ReemplazarHorariosDto {
  @IsArray({ message: 'Los horarios tienen que ser una lista' })
  @ArrayMaxSize(50, { message: 'Demasiados horarios' })
  @ValidateNested({ each: true })
  @Type(() => HorarioDto)
  horarios: HorarioDto[];
}

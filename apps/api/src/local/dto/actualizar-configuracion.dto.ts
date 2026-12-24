// Body para editar ConfiguracionLocal. Todos los campos son opcionales: se cambia solo lo que viene.
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { EsHora, recortar } from '../../comun/validadores.js';
import { HorarioDto } from './horario.dto.js';

export class ActualizarConfiguracionDto {
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'El nombre del local tiene que ser texto' })
  @IsNotEmpty({ message: 'El nombre del local no puede quedar vacío' })
  @MaxLength(80, { message: 'El nombre del local puede tener hasta 80 caracteres' })
  nombreLocal?: string;

  // null borra el dato; undefined (no mandarlo) lo deja como está
  @ValidateIf((_, valor) => valor !== null && valor !== undefined)
  @Transform(recortar)
  @IsString({ message: 'El teléfono tiene que ser texto' })
  @MaxLength(30, { message: 'El teléfono puede tener hasta 30 caracteres' })
  telefono?: string | null;

  @ValidateIf((_, valor) => valor !== null && valor !== undefined)
  @Transform(recortar)
  @IsString({ message: 'El alias tiene que ser texto' })
  @MaxLength(40, { message: 'El alias puede tener hasta 40 caracteres' })
  aliasTransferencia?: string | null;

  @ValidateIf((_, valor) => valor !== null && valor !== undefined)
  @Transform(recortar)
  @Matches(/^\d{22}$/, { message: 'El CBU tiene que tener 22 números' })
  cbu?: string | null;

  @IsOptional()
  @IsInt({ message: 'Los minutos de alerta tienen que ser un número entero' })
  @Min(1, { message: 'Los minutos de alerta tienen que ser al menos 1' })
  @Max(240, { message: 'Los minutos de alerta pueden ser hasta 240' })
  minutosAlerta?: number;

  @IsOptional()
  @EsHora({ message: 'La hora de corte tiene que tener el formato HH:mm' })
  horaCorteDia?: string;

  @IsOptional()
  @IsBoolean({ message: 'pedidosPausados tiene que ser true o false' })
  pedidosPausados?: boolean;

  // Si vienen, reemplazan a TODOS los horarios anteriores
  @IsOptional()
  @IsArray({ message: 'Los horarios tienen que ser una lista' })
  @ArrayMaxSize(50, { message: 'Demasiados horarios' })
  @ValidateNested({ each: true })
  @Type(() => HorarioDto)
  horarios?: HorarioDto[];
}
